import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getOperationTableColumns, saveOperationTableColumns } from "@/modules/operations-table/preferences";

export const runtime = "nodejs";
export async function GET() {
  const { session } = await getActiveCompany("operations.read");
  return Response.json({ columns: await getOperationTableColumns(session.user.id) }, { headers: { "Cache-Control": "private, no-store" } });
}
export async function PATCH(request: Request) {
  const { session } = await getActiveCompany("operations.read");
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((k) => k !== "columns")) {
      return Response.json({ error: "Datos inválidos." }, { status: 400 });
    }
    const columns = await saveOperationTableColumns(session.user.id, (body as { columns?: unknown }).columns);
    return Response.json({ columns }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Configuración inválida." }, { status: 400 });
  }
}
