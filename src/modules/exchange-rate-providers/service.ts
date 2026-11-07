import "server-only";
import { prisma } from "@/lib/prisma";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { ensureDefaultCurrencies } from "@/modules/currencies/service";
import { getExchangeRateProvider } from "./providers";

export type RateSettings = { source: "bcra" | "frankfurter"; automatic: boolean; frequency: "daily" | "every_6h"; currencies: string[] };

export function parseSettings(value: unknown): RateSettings {
  const config = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const source = String(config.source ?? "bcra").trim().toLowerCase();
  if (source !== "bcra" && source !== "frankfurter") throw new Error("Proveedor inválido. Elegí BCRA o Frankfurter.");
  const frequency = config.frequency ?? "daily";
  if (frequency !== "daily" && frequency !== "every_6h") throw new Error("Frecuencia inválida.");
  const raw = String(config.currencies ?? "USD");
  const currencies = [...new Set(raw.split(",").map((code) => code.trim().toUpperCase()).filter(Boolean))];
  if (!currencies.length || currencies.length > 12 || currencies.some((c) => !/^[A-Z]{3}$/.test(c) || c === "ARS")) throw new Error("Usá entre 1 y 12 códigos ISO distintos de ARS.");
  return { source, automatic: config.automatic === true, frequency, currencies };
}

function safeError(error: unknown): string {
  // Never persist external exception text: providers may echo authorization values.
  if (error instanceof Error && /Sin cotización|Cotización inválida|Respuesta .* inesperada|Proveedor no disponible/.test(error.message)) return error.message.slice(0, 160);
  return "No se pudo completar la consulta al proveedor de cotizaciones.";
}

export async function syncRates(companyId: string, mode: "manual" | "scheduled", actorId: string | null) {
  await ensureDefaultCurrencies(companyId);
  const integration = await prisma.integration.findUnique({ where: { companyId_provider: { companyId, provider: "exchange_rates" } } });
  if (!integration || integration.status === "DISABLED") throw new Error("Primero habilitá la integración de cotizaciones.");
  const settings = parseSettings(integration.config);
  if (mode === "scheduled" && !settings.automatic) return { skipped: true, reason: "Automatización desactivada" };
  const base = await prisma.currency.findFirst({ where: { companyId, isBase: true, isActive: true } });
  if (base?.code !== "ARS") throw new Error("La sincronización automática requiere ARS como moneda base.");
  const provider = getExchangeRateProvider(settings.source);
  const currencies = await prisma.currency.findMany({ where: { companyId, isActive: true, code: { in: settings.currencies } } });
  if (currencies.length !== settings.currencies.length) throw new Error("Configurá primero todas las monedas seleccionadas como activas.");
  let imported = 0, duplicated = 0, preserved = 0;
  try {
    for (const currency of currencies) {
      const quote = await provider.fetch(currency.code);
      const rateDate = new Date(`${quote.date}T00:00:00.000Z`);
      let result: "imported" | "preserved" | "duplicate";
      try {
        result = await prisma.$transaction(async (db) => {
          const previous = await db.exchangeRateImport.findUnique({ where: { companyId_currencyId_rateDate_provider: { companyId, currencyId: currency.id, rateDate, provider: provider.id } } });
          if (previous) return "duplicate" as const;
          // Existing manual/other-source rate wins. Never rewrite it.
          let rate = await db.exchangeRate.findUnique({ where: { currencyId_rateDate: { currencyId: currency.id, rateDate } } });
          let created = false;
          if (!rate) {
            rate = await db.exchangeRate.create({ data: { companyId, currencyId: currency.id, rateDate, rate: quote.rate, source: `AUTO:${provider.id}`, notes: "Importación automática" } });
            created = true;
          }
          await db.exchangeRateImport.create({ data: { companyId, currencyId: currency.id, rateDate, provider: provider.id, rate: quote.rate, exchangeRateId: rate.id, outcome: created ? "IMPORTED" : "PRESERVED" } });
          return created ? ("imported" as const) : ("preserved" as const);
        });
      } catch (error) {
        if (error && typeof error === "object" && "code" in error && error.code === "P2002") result = "duplicate";
        else throw error;
      }
      if (result === "imported") imported++;
      else if (result === "duplicate") duplicated++;
      else preserved++;
    }
    await prisma.integration.update({ where: { id: integration.id }, data: { status: "CONNECTED", lastSyncAt: new Date(), lastError: null } });
    await recordAuditLogSafe({ companyId, userId: actorId, action: AUDIT_ACTIONS.EXCHANGE_RATE_CHANGE, entityType: "Integration", entityId: integration.id, metadata: { provider: provider.id, mode, imported, duplicated, preserved } });
    return { imported, duplicated, preserved, provider: provider.id };
  } catch (error) {
    await prisma.integration.update({ where: { id: integration.id }, data: { status: "ERROR", lastError: safeError(error) } });
    await recordAuditLogSafe({ companyId, userId: actorId, action: AUDIT_ACTIONS.EXCHANGE_RATE_CHANGE, entityType: "Integration", entityId: integration.id, metadata: { provider: provider.id, mode } });
    throw new Error(safeError(error));
  }
}

export async function runScheduledRates() {
  const integrations = await prisma.integration.findMany({ where: { provider: "exchange_rates", status: { in: ["PENDING", "CONNECTED", "ERROR"] }, company: { modules: { some: { key: "currencies", enabled: true } } } }, select: { companyId: true, config: true, lastSyncAt: true } });
  const now = Date.now();
  const results: { companyId: string; outcome: "ok" | "skipped" | "error" }[] = [];
  for (const item of integrations) {
    let settings: RateSettings;
    try { settings = parseSettings(item.config); } catch { results.push({ companyId: item.companyId, outcome: "error" }); continue; }
    if (!settings.automatic || (item.lastSyncAt && now - item.lastSyncAt.getTime() < (settings.frequency === "daily" ? 86400000 : 21600000))) {
      results.push({ companyId: item.companyId, outcome: "skipped" }); continue;
    }
    try { await syncRates(item.companyId, "scheduled", null); results.push({ companyId: item.companyId, outcome: "ok" }); }
    catch { results.push({ companyId: item.companyId, outcome: "error" }); }
  }
  return { processed: results.length, succeeded: results.filter((x) => x.outcome === "ok").length, failed: results.filter((x) => x.outcome === "error").length };
}
