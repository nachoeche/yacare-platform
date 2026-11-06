import { registerStockMovement } from "@/modules/stock/actions";
import { getStockItemMovements } from "@/modules/stock/queries";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export async function GET(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    const { company } = await getActiveCompany("inventory.read");
    const { id } = await context.params;

    const url = new URL(request.url);
    const limitValue = Number(url.searchParams.get("limit") ?? 50);
    const limit = Number.isFinite(limitValue)
      ? limitValue
      : 50;

    const result = await getStockItemMovements(
      company.id,
      id,
      limit
    );

    return Response.json(result);
  } catch (error) {
    console.error("Error getting stock movements:", error);

    const message =
      error instanceof Error
        ? error.message
        : "No se pudieron obtener los movimientos.";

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

export async function POST(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    const { company } = await getActiveCompany("inventory.adjust");
    const { id } = await context.params;
    const body = await request.json();

    if (!["IN", "OUT", "ADJUSTMENT"].includes(body.type)) {
      return Response.json(
        { error: "El tipo de movimiento es inválido." },
        { status: 400 }
      );
    }

    if (
      body.quantity === undefined ||
      body.quantity === ""
    ) {
      return Response.json(
        { error: "La cantidad es obligatoria." },
        { status: 400 }
      );
    }

    const quantity = Number(body.quantity);

    if (!Number.isFinite(quantity) || quantity === 0) {
      return Response.json(
        { error: "La cantidad debe ser distinta de cero." },
        { status: 400 }
      );
    }

    const movement = await registerStockMovement(
      company.id,
      id,
      {
        type: body.type,
        quantity,
        note:
          typeof body.note === "string"
            ? body.note
            : undefined,
      }
    );

    return Response.json({
      id: movement.id,
      type: movement.type,
      quantity: Number(movement.quantity),
      note: movement.note,
      createdAt: movement.createdAt,
    });
  } catch (error) {
    console.error("Error creating stock movement:", error);

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo registrar el movimiento.";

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
