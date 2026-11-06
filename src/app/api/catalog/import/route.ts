import type { CatalogImportRow } from "@/modules/catalog/import-types";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { processImport } from "@/modules/imports/server";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("catalog.import");
    const body = await request.json();
    return Response.json(await processImport("CATALOG", company.id, body.rows as CatalogImportRow[]));
  } catch (error) {
    console.error("Error importing catalog:", error);
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo importar el catálogo." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
