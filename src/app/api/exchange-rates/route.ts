import { getActiveCompany } from "@/modules/companies/get-active-company";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { listExchangeRates, upsertExchangeRate } from "@/modules/currencies/service";

export async function GET() {
  try { const { company } = await getActiveCompany("currencies.read"); return Response.json({ exchangeRates: await listExchangeRates(company.id) }); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener las cotizaciones." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 }); }
}
export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("currencies.manage"); const body = await request.json(); const rate = await upsertExchangeRate(company.id, body);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EXCHANGE_RATE_CHANGE, entityType: "ExchangeRate", entityId: rate.id, metadata: { currency: rate.currency.code, rate: Number(rate.rate), rateDate: rate.rateDate.toISOString().slice(0, 10), source: rate.source } });
    return Response.json({ exchangeRate: rate });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "No se pudo guardar la cotización." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 }); }
}
