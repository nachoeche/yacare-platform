import { getActiveCompany } from "@/modules/companies/get-active-company";
import { processImport } from "@/modules/imports/server";
import type { ResourceImportRow } from "@/modules/resources/import-types";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("resources.import");
    const body = await request.json();
    return Response.json(await processImport("RESOURCES", company.id, body.rows as ResourceImportRow[]));
  } catch (error) {
    console.error("Error importing resources:", error);
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron importar los recursos." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
