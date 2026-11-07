import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { findProvider, visibleProviders, type ConfigField, type IntegrationProvider } from "./registry";

const forbidden = /(secret|password|passwd|token|api.?key|private.?key|authorization|cookie|client.?secret|credential|bearer)/i;
const MAX_CONFIG_BYTES = 4096;

function assertConfig(input: unknown, provider: IntegrationProvider): Record<string, string | number | boolean> {
  if (input === null || typeof input !== "object" || Array.isArray(input)) throw new Error("La configuración debe ser un objeto.");
  const raw = input as Record<string, unknown>;
  if (Buffer.byteLength(JSON.stringify(raw), "utf8") > MAX_CONFIG_BYTES) throw new Error("Configuración demasiado grande.");
  const validFields = new Map(provider.fields.map((f) => [f.key, f]));
  const output: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (forbidden.test(key)) throw new Error("No ingreses credenciales ni secretos en la configuración.");
    const field: ConfigField | undefined = validFields.get(key);
    if (!field) throw new Error(`Campo de configuración no permitido: ${key}.`);
    if (field.kind === "boolean") { if (typeof value !== "boolean") throw new Error(`${key} debe ser booleano.`); output[key] = value; continue; }
    if (field.kind === "number") { if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > 99999999) throw new Error(`${key} debe ser un entero válido.`); output[key] = value; continue; }
    if (field.kind === "select") { if (typeof value !== "string" || !field.options?.some((option) => option.value === value)) throw new Error(`${field.label} debe tener una opción válida.`); output[key] = value; continue; }
    if (typeof value !== "string" || value.length > (field.maxLength ?? 200)) throw new Error(`${key} supera el tamaño permitido.`);
    // Do not allow credential-bearing URLs or secret-like field values.
    if (/(?:bearer\s+|-----BEGIN|api[_-]?key=|access[_-]?token=|password=|client_secret=)/i.test(value)) throw new Error("La configuración no admite secretos.");
    if (field.kind === "url") {
      let url: URL;
      try { url = new URL(value); } catch { throw new Error(`${key} debe ser una URL válida.`); }
      if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) throw new Error(`${key} debe ser HTTPS sin credenciales ni parámetros.`);
    }
    output[key] = value.trim();
  }
  for (const field of provider.fields) if (field.required && !output[field.key]) throw new Error(`Falta ${field.label}.`);
  return output;
}

export function ensureProviderAccess(providerId: unknown, enabledModules: readonly string[]) {
  const provider = findProvider(providerId);
  if (!provider || !enabledModules.includes(provider.moduleKey)) throw new Error("Proveedor no disponible para esta empresa.");
  return provider;
}

function publicConfig(value: unknown, provider: IntegrationProvider): Record<string, string | number | boolean> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const object = value as Record<string, unknown>;
  const result: Record<string, string | number | boolean> = {};
  for (const field of provider.fields) {
    const entry = object[field.key];
    if (forbidden.test(field.key)) continue;
    if (field.kind === "boolean" && typeof entry === "boolean") result[field.key] = entry;
    if (field.kind === "number" && typeof entry === "number" && Number.isFinite(entry)) result[field.key] = entry;
    if (field.kind === "select" && typeof entry === "string" && field.options?.some((option) => option.value === entry)) result[field.key] = entry;
    if ((field.kind === "text" || field.kind === "url") && typeof entry === "string" && entry.length <= (field.maxLength ?? 200) && !/(?:bearer\s+|-----BEGIN|api[_-]?key=|access[_-]?token=|password=|client_secret=)/i.test(entry)) result[field.key] = entry;
  }
  return result;
}

function publicError(value: string | null | undefined): string | null {
  if (!value) return null;
  // Never expose diagnostic text that could accidentally embed tokens or credentials.
  if (/(token|secret|password|authorization|bearer|api.?key|credential|private.?key)/i.test(value)) return "Error del proveedor (detalles reservados).";
  return value.slice(0, 400);
}

export async function listIntegrations(companyId: string, enabledModules: readonly string[]) {
  const providers = visibleProviders(enabledModules);
  const records = await prisma.integration.findMany({
    where: { companyId, provider: { in: providers.map((p) => p.id) } },
    select: { id: true, provider: true, status: true, config: true, lastSyncAt: true, lastError: true, updatedAt: true, secretRef: true },
  });
  const byProvider = new Map(records.map((record) => [record.provider, record]));
  return providers.map((provider) => {
    const item = byProvider.get(provider.id);
    return {
      id: item?.id ?? null,
      provider: provider.id,
      name: provider.name,
      description: provider.description,
      fields: provider.fields,
      status: item?.status ?? "DISABLED",
      config: publicConfig(item?.config, provider),
      hasCredentialReference: Boolean(item?.secretRef),
      lastSyncAt: item?.lastSyncAt?.toISOString() ?? null,
      // Diagnostic text from a provider is not trusted; it must be scrubbed before persistence.
      lastError: publicError(item?.lastError),
      updatedAt: item?.updatedAt?.toISOString() ?? null,
    };
  });
}

export async function configureIntegration(input: {
  companyId: string;
  userId: string;
  enabledModules: readonly string[];
  provider: unknown;
  config: unknown;
  enabled: unknown;
}) {
  const provider = ensureProviderAccess(input.provider, input.enabledModules);
  if (typeof input.enabled !== "boolean") throw new Error("enabled debe ser booleano.");
  const config = assertConfig(input.config, provider);
  const existing = await prisma.integration.findUnique({ where: { companyId_provider: { companyId: input.companyId, provider: provider.id } }, select: { id: true, status: true, config: true } });
  // Users can only request PENDING or DISABLED. CONNECTED/ERROR are connector-owned states.
  const status = input.enabled ? "PENDING" : "DISABLED";
  const record = await prisma.integration.upsert({
    where: { companyId_provider: { companyId: input.companyId, provider: provider.id } },
    create: { companyId: input.companyId, provider: provider.id, status, config: config as Prisma.InputJsonValue },
    update: { config: config as Prisma.InputJsonValue, status, ...(status === "PENDING" ? { lastError: null } : {}) },
    select: { id: true },
  });
  await recordAuditLogSafe({
    companyId: input.companyId, userId: input.userId,
    action: AUDIT_ACTIONS.INTEGRATION_CHANGE, entityType: "Integration", entityId: record.id,
    before: { status: existing?.status ?? null, config: publicConfig(existing?.config, provider) },
    after: { status, config }, metadata: { provider: provider.id },
  });
  return { id: record.id, provider: provider.id, status };
}
