import { getActiveCompany } from "@/modules/companies/get-active-company";
import { previewImport } from "@/modules/imports/server";
import type { ResourceImportRow } from "@/modules/resources/import-types";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("resources.import");
    const body = await request.json();
    return Response.json(await previewImport("RESOURCES", company.id, body.rows as ResourceImportRow[]));
  } catch (error) {
    console.error("Error generating resource import preview:", error);
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo analizar la importación." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
