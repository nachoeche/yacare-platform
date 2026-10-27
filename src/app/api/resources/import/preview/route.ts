import { prisma } from "@/lib/prisma";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import type {
  ResourceImportPreviewResult,
  ResourceImportRow,
} from "@/modules/resources/import-types";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("resources.import");
    const body = await request.json();
    const rows = body.rows as ResourceImportRow[] | undefined;

    if (!Array.isArray(rows)) {
      return Response.json({ error: "No se recibieron filas para analizar." }, { status: 400 });
    }

    const existing = await prisma.resource.findMany({
      where: { companyId: company.id },
      select: { name: true },
    });

    const existingNames = new Set(
      existing.map((resource) => resource.name.trim().toLocaleLowerCase("es-AR"))
    );

    const result: ResourceImportPreviewResult = {
      rows: rows.map((row) => ({
        rowNumber: row.rowNumber,
        action: existingNames.has(row.name.trim().toLocaleLowerCase("es-AR"))
          ? "UPDATE"
          : "CREATE",
      })),
    };

    return Response.json(result);
  } catch (error) {
    console.error("Error generating resource import preview:", error);
    return Response.json({ error: "No se pudo analizar la importación." }, { status: 500 });
  }
}
