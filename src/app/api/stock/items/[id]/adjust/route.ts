import { adjustStockToTarget } from "@/modules/stock/actions";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function POST(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    const { company, session } = await getActiveCompany("inventory.adjust");
    const { id } = await context.params;
    const body = await request.json();

    if (
      body.targetStock === undefined ||
      body.targetStock === ""
    ) {
      return Response.json(
        { error: "La cantidad es obligatoria." },
        { status: 400 }
      );
    }

    const targetStock = Number(body.targetStock);

    if (!Number.isFinite(targetStock)) {
      return Response.json(
        { error: "La cantidad es inválida." },
        { status: 400 }
      );
    }

    if (targetStock < 0) {
      return Response.json(
        { error: "El stock físico no puede ser negativo." },
        { status: 400 }
      );
    }

    const result = await adjustStockToTarget(
      company.id,
      id,
      targetStock,
      typeof body.note === "string"
        ? body.note
        : undefined
    );

    if (result.difference !== 0) {
      await recordAuditLogSafe({
        companyId: company.id,
        userId: session.user.id,
        action: AUDIT_ACTIONS.STOCK_ADJUSTMENT,
        entityType: "CatalogItem",
        entityId: id,
        before: { stock: result.previousStock },
        after: { stock: result.currentStock },
        metadata: {
          difference: result.difference,
          movementId: result.movementId,
          note: typeof body.note === "string" ? body.note : null,
        },
      });
    }

    return Response.json(result);
  } catch (error) {
    console.error("Error adjusting stock:", error);

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo ajustar el stock.";

    return Response.json(
      { error: message },
      {
        status:
          message === "Stock item not found"
            ? 404
            : 500,
      }
    );
  }
}
