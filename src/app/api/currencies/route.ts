import { getActiveCompany } from "@/modules/companies/get-active-company";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { createCurrency, listCurrencies } from "@/modules/currencies/service";

export async function GET() {
  try { const { company } = await getActiveCompany("currencies.read"); return Response.json({ currencies: await listCurrencies(company.id) }); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener las monedas." }, { status: 400 }); }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("currencies.manage"); const body = await request.json(); const currency = await createCurrency(company.id, body);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.CURRENCY_CHANGE, entityType: "Currency", entityId: currency.id, metadata: { event: "CREATE", code: currency.code, name: currency.name } });
    return Response.json({ currency }, { status: 201 });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear la moneda." }, { status: 400 }); }
}
