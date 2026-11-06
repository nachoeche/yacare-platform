import { adjustCatalogItemStock } from "@/modules/catalog/actions";
import { getActiveCompany } from "@/modules/companies/get-active-company";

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

    if (
      body.targetStock === undefined ||
      body.targetStock === "" ||
      Number.isNaN(Number(body.targetStock))
    ) {
      return Response.json(
        { error: "La cantidad es obligatoria." },
        { status: 400 }
      );
    }

    if (Number(body.targetStock) < 0) {
      return Response.json(
        { error: "El stock actual no puede ser negativo." },
        { status: 400 }
      );
    }

    const result = await adjustCatalogItemStock(
      company.id,
      id,
      Number(body.targetStock),
      body.note
    );

    return Response.json(result);
  } catch (error) {
    console.error(
      "Error adjusting catalog item stock:",
      error
    );

    return Response.json(
      { error: "No se pudo ajustar el stock." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}