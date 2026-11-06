import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createPurchaseOrder, listPurchaseOrders } from "@/modules/purchasing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("purchasing.read");
    return Response.json({ orders: await listPurchaseOrders(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener las compras." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("purchasing.create");
    const order = await createPurchaseOrder(company.id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.PURCHASE_ORDER_CHANGE, entityType: "PurchaseOrder", entityId: order.id, metadata: { change: "CREATE", number: order.number, supplier: order.supplierNameSnapshot } });
    return Response.json({ order }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear la orden de compra." }, { status: 400 });
  }
}
