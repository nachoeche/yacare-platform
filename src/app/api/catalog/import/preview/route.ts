import type { CatalogImportRow } from "@/modules/catalog/import-types";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { previewImport } from "@/modules/imports/server";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("catalog.import");
    const body = await request.json();
    return Response.json(await previewImport("CATALOG", company.id, body.rows as CatalogImportRow[]));
  } catch (error) {
    console.error("Error generating catalog import preview:", error);
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo analizar la importación." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
