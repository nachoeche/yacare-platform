import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getImportPermission, processImport, resolveEnabledImportType } from "@/modules/imports/server";

export async function POST(request: Request, context: { params: Promise<{ type: string }> }) {
  try {
    const { type: rawType } = await context.params;
    const type = resolveEnabledImportType(rawType);
    const { company } = await getActiveCompany(getImportPermission(type));
    const body = await request.json();
    return Response.json(await processImport(type, company.id, body.rows));
  } catch (error) {
    console.error("Error processing import:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo procesar la importación." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
