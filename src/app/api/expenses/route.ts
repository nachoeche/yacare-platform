import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createExpense, listExpenses } from "@/modules/expenses/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("expenses.read");
    return Response.json({ expenses: await listExpenses(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener los gastos." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("expenses.create");
    const expense = await createExpense(company.id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EXPENSE_CHANGE, entityType: "Expense", entityId: expense.id, metadata: { change: "CREATE", description: expense.description, status: expense.status } });
    return Response.json({ expense }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear el gasto." }, { status: 400 });
  }
}
