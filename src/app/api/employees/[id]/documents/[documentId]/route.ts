import { getActiveCompany } from "@/modules/companies/get-active-company";
import { deleteEmployeeDocument } from "@/modules/employees/service";

type Context = { params: Promise<{ id: string; documentId: string }> };

export async function DELETE(_request: Request, context: Context) {
  try {
    const { company } = await getActiveCompany("employees.update");
    const { id, documentId } = await context.params;
    await deleteEmployeeDocument(company.id, id, documentId);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar el documento." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
