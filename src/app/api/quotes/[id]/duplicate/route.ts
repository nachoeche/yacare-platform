import { getActiveCompany } from "@/modules/companies/get-active-company";
import { duplicateQuote } from "@/modules/quotes/versioning";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("quotes.create");
    const quote = await duplicateQuote(company.id, id);
    return Response.json({ id: quote.id }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo duplicar el presupuesto." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
