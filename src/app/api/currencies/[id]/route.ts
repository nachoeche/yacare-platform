import { getActiveCompany } from "@/modules/companies/get-active-company";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { setCurrencyActive } from "@/modules/currencies/service";

type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
  try {
    const { id } = await context.params; const { company, session } = await getActiveCompany("currencies.manage"); const body = await request.json(); const currency = await setCurrencyActive(company.id, id, body.isActive === true);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.CURRENCY_CHANGE, entityType: "Currency", entityId: currency.id, metadata: { event: "SET_ACTIVE", code: currency.code, isActive: currency.isActive } });
    return Response.json({ currency });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar la moneda." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 }); }
}
