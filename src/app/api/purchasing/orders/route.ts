import { apiErrorResponse } from "@/lib/api-error";
import { listSearch, listOption } from "@/lib/list-filters";
import { parsePage } from "@/lib/server-pagination";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createPurchaseOrder, listPurchaseOrders } from "@/modules/purchasing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET(request: Request) {
  try {
    const { company } = await getActiveCompany("purchasing.read");
    return Response.json({ orders: await listPurchaseOrders(company.id, new URL(request.url).searchParams.has("page") ? parsePage({ page: new URL(request.url).searchParams.get("page") ?? undefined }) : undefined, listSearch({q: new URL(request.url).searchParams.get("q") ?? undefined})) });
  } catch (error) {
    return apiErrorResponse(error, "No se pudieron obtener las compras.", 400);
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("purchasing.create");
    const order = await createPurchaseOrder(company.id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.PURCHASE_ORDER_CHANGE, entityType: "PurchaseOrder", entityId: order.id, metadata: { change: "CREATE", number: order.number, supplier: order.supplierNameSnapshot } });
    return Response.json({ order }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error, "No se pudo crear la orden de compra.", 400);
  }
}
