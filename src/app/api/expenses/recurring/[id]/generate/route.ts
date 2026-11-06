import { getActiveCompany } from "@/modules/companies/get-active-company";
import { generateRecurringExpense } from "@/modules/expenses/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("expenses.create");
    const { id } = await params;
    const expense = await generateRecurringExpense(company.id, id);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EXPENSE_CHANGE, entityType: "Expense", entityId: expense.id, metadata: { change: "GENERATE_RECURRING", recurringExpenseId: id, description: expense.description } });
    return Response.json({ expense }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo generar el próximo gasto." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
