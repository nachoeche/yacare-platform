import { getActiveCompany } from "@/modules/companies/get-active-company";
import { confirmGoodsReceipt } from "@/modules/purchasing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

type Context = { params: Promise<{ receiptId: string }> };
export async function POST(_request: Request, context: Context) {
  try {
    const { receiptId } = await context.params;
    const { company, session } = await getActiveCompany("purchasing.receive");
    const result = await confirmGoodsReceipt(company.id, receiptId);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.GOODS_RECEIPT_CONFIRM, entityType: "GoodsReceipt", entityId: receiptId, metadata: { number: result.receipt.number, purchaseOrderStatus: result.purchaseOrderStatus } });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo confirmar la recepción." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
