import { getActiveCompany } from "@/modules/companies/get-active-company";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import {
  applyReturnableStockAction,
  getReturnableInventoryItem,
  RETURNABLE_STOCK_ACTIONS,
} from "@/modules/returnable-inventory/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("inventory.read");
    return Response.json(await getReturnableInventoryItem(company.id, id));
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo obtener el lifecycle retornable.";
    return Response.json({ error: message }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("inventory.adjust");
    const body = await request.json();

    if (!RETURNABLE_STOCK_ACTIONS.includes(body.action)) {
      return Response.json({ error: "La acción física es inválida." }, { status: 400 });
    }

    const quantity = Number(body.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return Response.json({ error: "La cantidad debe ser mayor a cero." }, { status: 400 });
    }

    const result = await applyReturnableStockAction({
      companyId: company.id,
      catalogItemId: id,
      action: body.action,
      quantity,
      sourceState:
        body.sourceState === "DAMAGED" ||
        body.sourceState === "IN_REPAIR" ||
        body.sourceState === "LOST" ||
        body.sourceState === "RETURNED"
          ? body.sourceState
          : undefined,
      operationId: typeof body.operationId === "string" ? body.operationId : null,
      note: typeof body.note === "string" ? body.note : undefined,
    });

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action:
        body.action === "RESTOCK"
          ? AUDIT_ACTIONS.RETURN_REGISTER
          : AUDIT_ACTIONS.STOCK_ADJUSTMENT,
      entityType: "CatalogItem",
      entityId: id,
      metadata: {
        lifecycleAction: body.action,
        quantity,
        sourceState: body.sourceState ?? null,
        operationId: body.operationId ?? null,
      },
    });

    return Response.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo registrar el movimiento físico.";
    return Response.json({ error: message }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
