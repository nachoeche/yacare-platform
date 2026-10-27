import { updateStockManagementItem } from "@/modules/stock/actions";
import { getActiveCompany } from "@/modules/companies/get-active-company";

function parseOptionalNonNegativeNumber(
  value: unknown,
  fieldName: string
): number | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === "") {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${fieldName} debe ser un número mayor o igual a cero.`);
  }

  return parsed;
}

export async function PATCH(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    const { company } = await getActiveCompany("inventory.adjust");
    const { id } = await context.params;
    const body = await request.json();

    const cost = parseOptionalNonNegativeNumber(
      body.cost,
      "El costo"
    );
    const price = parseOptionalNonNegativeNumber(
      body.price,
      "El precio"
    );
    const minStock = parseOptionalNonNegativeNumber(
      body.minStock,
      "El stock mínimo"
    );

    if (
      cost === undefined &&
      price === undefined &&
      minStock === undefined
    ) {
      return Response.json(
        { error: "No hay campos para actualizar." },
        { status: 400 }
      );
    }

    const item = await updateStockManagementItem(
      company.id,
      id,
      {
        cost,
        price,
        minStock,
      }
    );

    return Response.json({
      id: item.id,
      cost: item.cost === null ? null : Number(item.cost),
      price: item.price === null ? null : Number(item.price),
      minStock:
        item.minStock === null ? null : Number(item.minStock),
    });
  } catch (error) {
    console.error("Error updating stock item:", error);

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo actualizar el producto.";

    const status =
      message === "Stock item not found"
        ? 404
        : message.includes("debe ser")
          ? 400
          : 500;

    return Response.json(
      { error: message },
      { status }
    );
  }
}
