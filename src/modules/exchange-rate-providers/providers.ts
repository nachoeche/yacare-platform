import "server-only";

export type ExchangeRateQuote = { currency: string; date: string; rate: number };
export interface ExchangeRateProvider {
  id: "bcra" | "frankfurter";
  fetch(currency: string): Promise<ExchangeRateQuote>;
}

function validQuote(currency: string, date: string, rate: unknown): ExchangeRateQuote {
  const number = Number(rate);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(`${date}T00:00:00Z`))) throw new Error("Fecha de cotización inválida.");
  if (!Number.isFinite(number) || number <= 0 || number > 1_000_000_000) throw new Error("Cotización inválida del proveedor.");
  if (date > new Date().toISOString().slice(0, 10)) throw new Error("El proveedor devolvió una fecha futura.");
  return { currency, date, rate: number };
}

async function getJSON(url: string): Promise<unknown> {
  // Fixed hosts only: no user-controlled URL, redirect or credential forwarding.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-store", redirect: "error", headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Proveedor no disponible (HTTP ${response.status}).`);
    if (Number(response.headers.get("content-length") ?? 0) > 1_000_000) throw new Error("Respuesta demasiado grande.");
    const text = await response.text();
    if (text.length > 1_000_000) throw new Error("Respuesta demasiado grande.");
    return JSON.parse(text) as unknown;
  } finally { clearTimeout(timeout); }
}

const bcra: ExchangeRateProvider = {
  id: "bcra",
  async fetch(currency) {
    const to = new Date();
    const from = new Date(to.getTime() - 14 * 86400000);
    const params = new URLSearchParams({ fechaDesde: from.toISOString().slice(0,10), fechaHasta: to.toISOString().slice(0,10), limit: "50" });
    const data = await getJSON(`https://api.bcra.gob.ar/estadisticascambiarias/v1.0/Cotizaciones/${currency}?${params}`) as { results?: unknown };
    if (!Array.isArray(data?.results)) throw new Error("Respuesta BCRA inesperada.");
    const dates = data.results.filter((v): v is { fecha: string; detalle: { codigoMoneda: string; tipoCotizacion: number }[] } =>
      Boolean(v && typeof v === "object" && typeof (v as { fecha?: unknown }).fecha === "string" && Array.isArray((v as { detalle?: unknown }).detalle)));
    dates.sort((a, b) => b.fecha.localeCompare(a.fecha));
    for (const result of dates) {
      const detail = result.detalle.find((d) => d.codigoMoneda === currency);
      if (detail) return validQuote(currency, result.fecha, detail.tipoCotizacion);
    }
    throw new Error(`Sin cotización BCRA reciente para ${currency}.`);
  },
};

const frankfurter: ExchangeRateProvider = {
  id: "frankfurter",
  async fetch(currency) {
    const data = await getJSON(`https://api.frankfurter.dev/v2/rate/${currency.toLowerCase()}/ars`) as { date?: unknown; base?: unknown; quote?: unknown; rate?: unknown };
    if (data?.base !== currency || data?.quote !== "ARS" || typeof data.date !== "string") throw new Error("Respuesta Frankfurter inesperada.");
    return validQuote(currency, data.date, data.rate);
  },
};

export function getExchangeRateProvider(id: string): ExchangeRateProvider {
  if (id === "bcra") return bcra;
  if (id === "frankfurter") return frankfurter;
  throw new Error("Proveedor de cotizaciones no permitido.");
}
