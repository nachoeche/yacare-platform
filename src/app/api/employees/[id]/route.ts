import { getActiveCompany } from "@/modules/companies/get-active-company";
import { deleteEmployee, updateEmployee } from "@/modules/employees/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  try {
    const { company, session } = await getActiveCompany("employees.update");
    const { id } = await context.params;
    const employee = await updateEmployee(company.id, id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EMPLOYEE_CHANGE, entityType: "Employee", entityId: employee.id, metadata: { change: "UPDATE", name: employee.name, status: employee.status } });
    return Response.json(employee);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el empleado." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const { company, session } = await getActiveCompany("employees.delete");
    const { id } = await context.params;
    const employee = await deleteEmployee(company.id, id);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EMPLOYEE_CHANGE, entityType: "Employee", entityId: id, metadata: { change: "DELETE", name: employee.name } });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar el empleado." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
