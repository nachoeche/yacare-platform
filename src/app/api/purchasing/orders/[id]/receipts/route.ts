import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createGoodsReceipt } from "@/modules/purchasing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

type Context = { params: Promise<{ id: string }> };
export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("purchasing.create");
    const receipt = await createGoodsReceipt(company.id, id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.PURCHASE_ORDER_CHANGE, entityType: "GoodsReceipt", entityId: receipt.id, metadata: { change: "RECEIPT_DRAFT", number: receipt.number, purchaseOrderId: id } });
    return Response.json({ receipt }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear la recepción." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
