import { getActiveCompany } from "@/modules/companies/get-active-company";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import {
  applyOperationReturnableAction,
  getOperationReturnableLifecycle,
  RETURNABLE_OPERATION_ACTIONS,
} from "@/modules/returnable-inventory/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("operations.read");
    return Response.json(
      await getOperationReturnableLifecycle(company.id, id)
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo obtener el inventario retornable.";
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

    if (!RETURNABLE_OPERATION_ACTIONS.includes(body.action)) {
      return Response.json({ error: "La acción física es inválida." }, { status: 400 });
    }

    if (typeof body.catalogItemId !== "string" || !body.catalogItemId) {
      return Response.json({ error: "El producto es obligatorio." }, { status: 400 });
    }

    const quantity = Number(body.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return Response.json({ error: "La cantidad debe ser mayor a cero." }, { status: 400 });
    }

    const result = await applyOperationReturnableAction({
      companyId: company.id,
      operationId: id,
      catalogItemId: body.catalogItemId,
      action: body.action,
      quantity,
      note: typeof body.note === "string" ? body.note : undefined,
    });

    const auditAction =
      body.action === "DELIVER"
        ? AUDIT_ACTIONS.DELIVERY_CONFIRM
        : body.action === "RETURN" || body.action === "DAMAGED_RETURN"
          ? AUDIT_ACTIONS.RETURN_REGISTER
          : AUDIT_ACTIONS.STOCK_ADJUSTMENT;

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: auditAction,
      entityType: "CatalogItem",
      entityId: body.catalogItemId,
      metadata: {
        operationId: id,
        lifecycleAction: body.action,
        quantity,
      },
    });

    return Response.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo registrar el movimiento físico.";
    return Response.json({ error: message }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
