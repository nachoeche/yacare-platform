import { getActiveCompany } from "@/modules/companies/get-active-company";
import { deleteSupplier, updateSupplier } from "@/modules/suppliers/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("suppliers.update");
    const supplier = await updateSupplier(company.id, id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.SUPPLIER_CHANGE, entityType: "Supplier", entityId: id, metadata: { change: "UPDATE", legalName: supplier.legalName, status: supplier.status, classification: supplier.classification } });
    return Response.json({ supplier });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el proveedor." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("suppliers.delete");
    const supplier = await deleteSupplier(company.id, id);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.DELETE, entityType: "Supplier", entityId: id, metadata: { legalName: supplier.legalName } });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar el proveedor." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
