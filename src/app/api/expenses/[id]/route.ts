import { getActiveCompany } from "@/modules/companies/get-active-company";
import { updateExpense } from "@/modules/expenses/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("expenses.update");
    const { id } = await params;
    const expense = await updateExpense(company.id, id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EXPENSE_CHANGE, entityType: "Expense", entityId: id, metadata: { change: "UPDATE", description: expense.description, status: expense.status } });
    return Response.json({ expense });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el gasto." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
