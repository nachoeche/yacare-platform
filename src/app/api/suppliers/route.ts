import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createSupplier, listSuppliers } from "@/modules/suppliers/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("suppliers.read");
    return Response.json({ suppliers: await listSuppliers(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener los proveedores." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("suppliers.create");
    const supplier = await createSupplier(company.id, await request.json());
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.SUPPLIER_CHANGE,
      entityType: "Supplier",
      entityId: supplier.id,
      metadata: { change: "CREATE", legalName: supplier.legalName, status: supplier.status, classification: supplier.classification },
    });
    return Response.json({ supplier }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear el proveedor." }, { status: 400 });
  }
}
