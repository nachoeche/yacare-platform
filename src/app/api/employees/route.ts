import { apiErrorResponse } from "@/lib/api-error";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createEmployee, listEmployees } from "@/modules/employees/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("employees.read");
    return Response.json(await listEmployees(company.id));
  } catch (error) {
    return apiErrorResponse(error, "No se pudieron obtener los empleados.", 500);
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("employees.create");
    const employee = await createEmployee(company.id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EMPLOYEE_CHANGE, entityType: "Employee", entityId: employee.id, metadata: { change: "CREATE", name: employee.name, status: employee.status } });
    return Response.json(employee, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo crear el empleado.";
    return Response.json({ error: message }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
