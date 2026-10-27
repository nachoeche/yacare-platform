import type {
  CatalogImportPreviewResult,
  CatalogImportRow,
} from "@/modules/catalog/import-types";

import { prisma } from "@/lib/prisma";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export async function POST(request: Request) {
  try {
    const { company } =
      await getActiveCompany("catalog.import");

    const body = await request.json();

    const rows =
      body.rows as CatalogImportRow[] | undefined;

    if (!Array.isArray(rows)) {
      return Response.json(
        {
          error:
            "No se recibieron filas para analizar.",
        },
        { status: 400 }
      );
    }

    /*
     * Obtenemos únicamente SKU válidos del archivo.
     * Los ítems sin SKU siempre serán CREATE.
     */
    const skus = Array.from(
      new Set(
        rows
          .map((row) => row.sku?.trim())
          .filter(
            (sku): sku is string =>
              Boolean(sku)
          )
      )
    );

    const existingItems =
      skus.length > 0
        ? await prisma.catalogItem.findMany({
            where: {
              companyId: company.id,
              sku: {
                in: skus,
              },
            },
            select: {
              sku: true,
            },
          })
        : [];

    const existingSkuSet = new Set(
      existingItems
        .map((item) => item.sku)
        .filter(
          (sku): sku is string =>
            Boolean(sku)
        )
    );

    const result: CatalogImportPreviewResult = {
      rows: rows.map((row) => {
        const sku = row.sku?.trim();

        if (
          sku &&
          existingSkuSet.has(sku)
        ) {
          return {
            rowNumber: row.rowNumber,
            action: "UPDATE",
          };
        }

        return {
          rowNumber: row.rowNumber,
          action: "CREATE",
        };
      }),
    };

    return Response.json(result);
  } catch (error) {
    console.error(
      "Error generating catalog import preview:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo analizar la importación.",
      },
      { status: 500 }
    );
  }
}