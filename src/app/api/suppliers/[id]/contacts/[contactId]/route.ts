import { getActiveCompany } from "@/modules/companies/get-active-company";
import { deleteSupplierContact } from "@/modules/suppliers/service";

type Context = { params: Promise<{ id: string; contactId: string }> };

export async function DELETE(_request: Request, context: Context) {
  try {
    const { id, contactId } = await context.params;
    const { company } = await getActiveCompany("suppliers.update");
    await deleteSupplierContact(company.id, id, contactId);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar el contacto." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
