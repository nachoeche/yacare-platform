import { getActiveCompany } from "@/modules/companies/get-active-company";
import { importResources } from "@/modules/resources/actions";
import type { ResourceImportRow } from "@/modules/resources/import-types";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("resources.import");
    const body = await request.json();
    const rows = body.rows as ResourceImportRow[] | undefined;

    if (!Array.isArray(rows) || rows.length === 0) {
      return Response.json({ error: "No hay filas para importar." }, { status: 400 });
    }

    for (const row of rows) {
      if (!row.name?.trim()) {
        return Response.json({ error: `La fila ${row.rowNumber} no tiene nombre.` }, { status: 400 });
      }

      for (const [label, value] of [
        ["costo", row.cost],
        ["precio", row.price],
        ["capacidad", row.capacity],
        ["cantidad total", row.totalQuantity],
      ] as const) {
        if (value !== null && (!Number.isFinite(value) || value < 0)) {
          return Response.json(
            { error: `La fila ${row.rowNumber} tiene ${label} inválido.` },
            { status: 400 }
          );
        }
      }

      if (row.releasePolicy !== "AUTO" && row.releasePolicy !== "MANUAL") {
        return Response.json(
          { error: `La fila ${row.rowNumber} tiene una política de liberación inválida.` },
          { status: 400 }
        );
      }
    }

    const result = await importResources(company.id, rows.map((row) => ({
      name: row.name,
      description: row.description,
      type: row.type,
      unit: row.unit,
      cost: row.cost,
      price: row.price,
      capacity: row.capacity,
      capacityUnit: row.capacityUnit,
      totalQuantity: row.totalQuantity,
      releasePolicy: row.releasePolicy as "AUTO" | "MANUAL",
      isActive: row.isActive,
    })));

    return Response.json(result);
  } catch (error) {
    console.error("Error importing resources:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudieron importar los recursos." },
      { status: 500 }
    );
  }
}
