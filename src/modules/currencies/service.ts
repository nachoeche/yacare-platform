import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type Db = Prisma.TransactionClient | typeof prisma;

function cleanCode(value: unknown) {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!/^[A-Z]{3}$/.test(code)) throw new Error("El código de moneda debe tener 3 letras.");
  return code;
}
function cleanText(value: unknown) { return typeof value === "string" && value.trim() ? value.trim() : null; }
function normalizeDate(value: Date | string | unknown, label = "La fecha") {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error(`${label} no es válida.`);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export async function ensureDefaultCurrencies(companyId: string, db: Db = prisma) {
  // Most reads run after onboarding: do not issue two UPSERTs on every page load.
  // If a legacy company is missing either default, retain idempotent provisioning.
  const existing = await db.currency.findMany({
    where: { companyId, code: { in: ["ARS", "USD"] } },
    select: { code: true },
  });
  const codes = new Set(existing.map((currency) => currency.code));
  if (!codes.has("ARS")) {
    await db.currency.upsert({
      where: { companyId_code: { companyId, code: "ARS" } },
      create: { companyId, code: "ARS", name: "Peso argentino", symbol: "$", decimals: 2, isBase: true, isActive: true },
      update: {},
    });
  }
  if (!codes.has("USD")) {
    await db.currency.upsert({
      where: { companyId_code: { companyId, code: "USD" } },
      create: { companyId, code: "USD", name: "Dólar estadounidense", symbol: "US$", decimals: 2, isBase: false, isActive: true },
      update: {},
    });
  }
}
export async function listCurrencies(companyId: string, ensureDefaults = true) {
  if (ensureDefaults) await ensureDefaultCurrencies(companyId);
  return prisma.currency.findMany({ where: { companyId }, include: { exchangeRates: { orderBy: { rateDate: "desc" }, take: 1 } }, orderBy: [{ isBase: "desc" }, { code: "asc" }] });
}
export async function listActiveCurrencies(companyId: string, db: Db = prisma) {
  await ensureDefaultCurrencies(companyId, db);
  return db.currency.findMany({ where: { companyId, isActive: true }, orderBy: [{ isBase: "desc" }, { code: "asc" }] });
}
export async function listExchangeRates(companyId: string, limit = 200, ensureDefaults = true) {
  if (ensureDefaults) await ensureDefaultCurrencies(companyId);
  return prisma.exchangeRate.findMany({ where: { companyId }, include: { currency: { select: { id: true, code: true, name: true, symbol: true, isBase: true } } }, orderBy: { rateDate: "desc" }, take: limit });
}
export async function createCurrency(companyId: string, input: Record<string, unknown>) {
  const code = cleanCode(input.code); const name = cleanText(input.name); if (!name) throw new Error("El nombre de la moneda es obligatorio.");
  const decimals = Number(input.decimals ?? 2); if (!Number.isInteger(decimals) || decimals < 0 || decimals > 6) throw new Error("Los decimales deben estar entre 0 y 6.");
  await ensureDefaultCurrencies(companyId);
  return prisma.currency.create({ data: { companyId, code, name, symbol: cleanText(input.symbol), decimals, isBase: false, isActive: true } });
}
export async function setCurrencyActive(companyId: string, currencyId: string, isActive: boolean) {
  const currency = await prisma.currency.findFirst({ where: { id: currencyId, companyId } }); if (!currency) throw new Error("La moneda no existe.");
  if (currency.isBase && !isActive) throw new Error("La moneda base no puede desactivarse.");
  return prisma.currency.update({ where: { id: currencyId }, data: { isActive } });
}
export async function upsertExchangeRate(companyId: string, input: Record<string, unknown>) {
  await ensureDefaultCurrencies(companyId); const currencyId = cleanText(input.currencyId); if (!currencyId) throw new Error("La moneda es obligatoria.");
  const currency = await prisma.currency.findFirst({ where: { id: currencyId, companyId, isActive: true } }); if (!currency) throw new Error("La moneda no existe o está inactiva.");
  if (currency.isBase) throw new Error("La moneda base utiliza cotización 1 y no requiere tasas manuales.");
  const rate = Number(input.rate); if (!Number.isFinite(rate) || rate <= 0) throw new Error("La cotización debe ser mayor a cero."); const rateDate = normalizeDate(input.rateDate, "La fecha de cotización");
  return prisma.exchangeRate.upsert({ where: { currencyId_rateDate: { currencyId, rateDate } }, create: { companyId, currencyId, rateDate, rate, source: cleanText(input.source), notes: cleanText(input.notes) }, update: { rate, source: cleanText(input.source), notes: cleanText(input.notes) }, include: { currency: true } });
}
export async function resolveExchangeRateSnapshot(companyId: string, currencyCodeValue: unknown, documentDateValue: Date | string | unknown, db: Db = prisma) {
  await ensureDefaultCurrencies(companyId, db); const currencyCode = cleanCode(currencyCodeValue ?? "ARS"); const documentDate = normalizeDate(documentDateValue, "La fecha del documento");
  const baseCurrency = await db.currency.findFirst({ where: { companyId, isBase: true, isActive: true }, orderBy: { createdAt: "asc" } });
  const currency = await db.currency.findFirst({ where: { companyId, code: currencyCode, isActive: true } });
  if (!baseCurrency) throw new Error("La empresa no posee una moneda base activa."); if (!currency) throw new Error(`La moneda ${currencyCode} no existe o está inactiva.`);
  if (currency.id === baseCurrency.id) return { currency: currency.code, baseCurrency: baseCurrency.code, rate: 1, rateDate: documentDate };
  const rate = await db.exchangeRate.findFirst({ where: { companyId, currencyId: currency.id, rateDate: { lte: documentDate } }, orderBy: { rateDate: "desc" } });
  if (!rate) throw new Error(`No hay cotización de ${currency.code} disponible para ${documentDate.toISOString().slice(0, 10)} ni una fecha anterior.`);
  return { currency: currency.code, baseCurrency: baseCurrency.code, rate: Number(rate.rate), rateDate: rate.rateDate };
}
