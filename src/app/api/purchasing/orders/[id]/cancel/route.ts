import { getActiveCompany } from "@/modules/companies/get-active-company";
import { cancelPurchaseOrder } from "@/modules/purchasing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

type Context = { params: Promise<{ id: string }> };
export async function POST(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("purchasing.update");
    const order = await cancelPurchaseOrder(company.id, id);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.PURCHASE_ORDER_CHANGE, entityType: "PurchaseOrder", entityId: id, metadata: { change: "CANCEL", number: order.number } });
    return Response.json({ order });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo cancelar la orden." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
