import { importCatalogItems } from "@/modules/catalog/actions";
import type { CatalogImportRow } from "@/modules/catalog/import-types";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export async function POST(request: Request) {
  try {
    const { company } =
      await getActiveCompany("catalog.import");

    const body = await request.json();

    const rows =
      body.rows as CatalogImportRow[] | undefined;

    if (
      !Array.isArray(rows) ||
      rows.length === 0
    ) {
      return Response.json(
        {
          error:
            "No hay filas para importar.",
        },
        { status: 400 }
      );
    }

    /*
     * Volvemos a validar del lado del servidor.
     * Nunca confiamos solamente en el frontend.
     */
    for (const row of rows) {
      if (!row.name?.trim()) {
        return Response.json(
          {
            error: `La fila ${row.rowNumber} no tiene nombre.`,
          },
          { status: 400 }
        );
      }

      if (
        row.type !== "PRODUCT" &&
        row.type !== "SERVICE"
      ) {
        return Response.json(
          {
            error: `La fila ${row.rowNumber} tiene un tipo inválido.`,
          },
          { status: 400 }
        );
      }

      if (
        row.type === "PRODUCT" &&
        !["CONSUMABLE", "RETURNABLE", "NON_STOCK"].includes(row.operationalType)
      ) {
        return Response.json(
          {
            error: `La fila ${row.rowNumber} tiene un comportamiento operativo inválido.`,
          },
          { status: 400 }
        );
      }

      if (
        row.type === "SERVICE" &&
        row.operationalType
      ) {
        return Response.json(
          {
            error: `La fila ${row.rowNumber} no puede definir comportamiento operativo para un servicio.`,
          },
          { status: 400 }
        );
      }

      if (
        row.cost !== null &&
        row.cost < 0
      ) {
        return Response.json(
          {
            error: `La fila ${row.rowNumber} tiene un costo inválido.`,
          },
          { status: 400 }
        );
      }

      if (
        row.price !== null &&
        row.price < 0
      ) {
        return Response.json(
          {
            error: `La fila ${row.rowNumber} tiene un precio inválido.`,
          },
          { status: 400 }
        );
      }

      if (
        row.initialStock !== null &&
        row.initialStock < 0
      ) {
        return Response.json(
          {
            error: `La fila ${row.rowNumber} tiene un stock inicial inválido.`,
          },
          { status: 400 }
        );
      }
    }

    const validRows = rows.map((row) => ({
      name: row.name,
      type: row.type as "PRODUCT" | "SERVICE",
      operationalType:
        row.type === "PRODUCT"
          ? row.operationalType as "CONSUMABLE" | "RETURNABLE" | "NON_STOCK"
          : null,
      category: row.category,
      sku: row.sku,
      unit: row.unit,
      cost: row.cost,
      price: row.price,
      trackStock: row.trackStock,
      initialStock: row.initialStock,
      isActive: row.isActive,
      description: row.description,
    }));

    const result =
      await importCatalogItems(
        company.id,
        validRows
      );

    return Response.json(result);
  } catch (error) {
    console.error(
      "Error importing catalog:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo importar el catálogo.",
      },
      { status: 500 }
    );
  }
}