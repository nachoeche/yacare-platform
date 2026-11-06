import { getActiveCompany } from "@/modules/companies/get-active-company";
import { addSupplierContact } from "@/modules/suppliers/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("suppliers.update");
    const contact = await addSupplierContact(company.id, id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.SUPPLIER_CHANGE, entityType: "Supplier", entityId: id, metadata: { change: "CONTACT_ADD", contactName: contact.name } });
    return Response.json({ contact }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo agregar el contacto." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
