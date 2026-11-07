import "server-only";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { getSecretStore } from "./store";
import { ensureProviderAccess } from "@/modules/integration-center/service";
import { recordAuditLog } from "@/modules/audit/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";

const MAX_BYTES = 65536;
type Scope = { companyId: string; userId: string; enabledModules: readonly string[]; provider: unknown };

/** Only identifiers and timestamps are returned. Never return secret values or refs. */
export async function saveIntegrationSecret(input: Scope & { value: unknown }) {
  const provider = ensureProviderAccess(input.provider, input.enabledModules);
  if (typeof input.value !== "string" || input.value.trim().length === 0 || Buffer.byteLength(input.value, "utf8") > MAX_BYTES) throw new Error("La credencial debe contener entre 1 y 65536 bytes.");
  const scope = { companyId: input.companyId, provider: provider.id };
  const store = getSecretStore();
  const newRef = await store.put(scope, input.value);
  let previousRef: string | null = null;
  let operation: "created" | "rotated" = "created";
  try {
    await prisma.$transaction(async (tx) => {
      const integration = await tx.integration.upsert({
        where: { companyId_provider: scope },
        create: { ...scope, status: "DISABLED", config: {} },
        update: {},
        select: { id: true, secretRef: true, metadata: true, status: true },
      });
      previousRef = integration.secretRef;
      operation = previousRef ? "rotated" : "created";
      const existingMeta = integration.metadata && typeof integration.metadata === "object" && !Array.isArray(integration.metadata) ? integration.metadata as Record<string, unknown> : {};
      const currentVault = existingMeta.secretVault && typeof existingMeta.secretVault === "object" && !Array.isArray(existingMeta.secretVault) ? existingMeta.secretVault as Record<string, unknown> : {};
      const now = new Date().toISOString();
      const result = await tx.integration.updateMany({
        where: { id: integration.id, companyId: input.companyId, secretRef: previousRef },
        data: { secretRef: newRef, status: integration.status === "DISABLED" ? "DISABLED" : "PENDING", lastError: null, metadata: { ...existingMeta, secretVault: { ...currentVault, updatedAt: now, rotatedAt: previousRef ? now : null, revokedAt: null, version: Number(currentVault.version ?? 0) + 1 } } as Prisma.InputJsonValue },
      });
      if (result.count !== 1) throw new Error("La credencial fue modificada simultáneamente. Reintentá.");
      // Audit inside transaction: failure aborts pointer update. No values or refs in audit.
      await recordAuditLog({ db: tx, companyId: input.companyId, userId: input.userId, action: previousRef ? AUDIT_ACTIONS.INTEGRATION_SECRET_ROTATE : AUDIT_ACTIONS.INTEGRATION_SECRET_CREATE, entityType: "Integration", entityId: integration.id, metadata: { provider: provider.id, operation } });
    });
  } catch (e) {
    try { await store.delete(newRef, scope); } catch { /* cleanup requires operator reconciliation */ }
    throw e;
  }
  if (previousRef) {
    try { await store.delete(previousRef, scope); } catch { /* orphaned encrypted file: reconcile offline */ }
  }
  return { provider: provider.id, hasCredentialReference: true, operation };
}

export async function revokeIntegrationSecret(input: Scope) {
  const provider = ensureProviderAccess(input.provider, input.enabledModules);
  const scope = { companyId: input.companyId, provider: provider.id };
  const integration = await prisma.integration.findUnique({ where: { companyId_provider: scope }, select: { id: true, secretRef: true } });
  if (!integration?.secretRef) return { provider: provider.id, hasCredentialReference: false };
  const store = getSecretStore();
  const previousRef = integration.secretRef;
  await prisma.$transaction(async (tx) => {
    const record = await tx.integration.findUnique({ where: { companyId_provider: scope }, select: { id: true, secretRef: true, metadata: true, status: true } });
    if (!record || record.secretRef !== previousRef) throw new Error("La credencial cambió. Actualizá la pantalla.");
    const existingMeta = record.metadata && typeof record.metadata === "object" && !Array.isArray(record.metadata) ? record.metadata as Record<string, unknown> : {};
    const currentVault = existingMeta.secretVault && typeof existingMeta.secretVault === "object" && !Array.isArray(existingMeta.secretVault) ? existingMeta.secretVault as Record<string, unknown> : {};
    const result = await tx.integration.updateMany({ where: { id: record.id, companyId: input.companyId, secretRef: previousRef }, data: { secretRef: null, status: record.status === "DISABLED" ? "DISABLED" : "PENDING", lastError: null, metadata: { ...existingMeta, secretVault: { ...currentVault, revokedAt: new Date().toISOString() } } as Prisma.InputJsonValue } });
    if (result.count !== 1) throw new Error("La credencial cambió. Actualizá la pantalla.");
    await recordAuditLog({ db: tx, companyId: input.companyId, userId: input.userId, action: AUDIT_ACTIONS.INTEGRATION_SECRET_REVOKE, entityType: "Integration", entityId: record.id, metadata: { provider: provider.id, operation: "revoked" } });
  });
  try { await store.delete(previousRef, scope); } catch { /* stale encrypted reference must be cleaned by operator */ }
  return { provider: provider.id, hasCredentialReference: false };
}

/** Connector-only: never invoke from an API route or client component. */
export async function getIntegrationSecretForConnector(input: { companyId: string; provider: string }): Promise<string | null> {
  const integration = await prisma.integration.findUnique({ where: { companyId_provider: input }, select: { secretRef: true } });
  return integration?.secretRef ? getSecretStore().get(integration.secretRef, input) : null;
}
