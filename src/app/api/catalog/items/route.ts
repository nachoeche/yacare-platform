import { createCatalogItem } from "@/modules/catalog/actions";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("catalog.create");

    const body = await request.json();

    if (!body.name?.trim()) {
      return Response.json(
        { error: "El nombre es obligatorio." },
        { status: 400 }
      );
    }

    if (!["PRODUCT", "SERVICE"].includes(body.type)) {
      return Response.json(
        { error: "El tipo es inválido." },
        { status: 400 }
      );
    }

    const operationalType =
      body.type === "PRODUCT"
        ? body.operationalType
        : undefined;

    if (
      body.type === "PRODUCT" &&
      !["CONSUMABLE", "RETURNABLE", "NON_STOCK"].includes(operationalType)
    ) {
      return Response.json(
        { error: "El comportamiento operativo es inválido." },
        { status: 400 }
      );
    }

    if (
      body.initialStock !== undefined &&
      body.initialStock !== "" &&
      Number(body.initialStock) < 0
    ) {
      return Response.json(
        { error: "El stock inicial no puede ser negativo." },
        { status: 400 }
      );
    }

    if (
      body.minStock !== undefined &&
      body.minStock !== "" &&
      Number(body.minStock) < 0
    ) {
      return Response.json(
        { error: "El stock mínimo no puede ser negativo." },
        { status: 400 }
      );
    }

    const item = await createCatalogItem({
      companyId: company.id,
      categoryId: body.categoryId,
      type: body.type,
      operationalType,
      name: body.name.trim(),
      description: body.description?.trim(),
      sku: body.sku?.trim(),
      unit: body.unit?.trim(),

      cost:
        body.cost !== undefined && body.cost !== ""
          ? Number(body.cost)
          : undefined,

      price:
        body.price !== undefined && body.price !== ""
          ? Number(body.price)
          : undefined,

      trackStock: Boolean(body.trackStock),

      initialStock:
        body.initialStock !== undefined &&
        body.initialStock !== ""
          ? Number(body.initialStock)
          : undefined,

      minStock:
        body.minStock !== undefined && body.minStock !== ""
          ? Number(body.minStock)
          : undefined,
    });

    return Response.json(item);
  } catch (error) {
    console.error("Error creating catalog item:", error);

    return Response.json(
      { error: "No se pudo crear el ítem." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}