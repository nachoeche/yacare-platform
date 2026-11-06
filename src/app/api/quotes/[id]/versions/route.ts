import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createQuoteVersion, listQuoteVersions } from "@/modules/quotes/versioning";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("quotes.read");
    const versions = await listQuoteVersions(company.id, id);
    return Response.json(versions);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo obtener el historial." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("quotes.update");
    const version = await createQuoteVersion(company.id, id, "MANUAL");
    return Response.json(version, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear la versión." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
