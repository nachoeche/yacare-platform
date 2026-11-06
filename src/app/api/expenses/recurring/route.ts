import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createRecurringExpense, listRecurringExpenses } from "@/modules/expenses/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("expenses.read");
    return Response.json({ recurring: await listRecurringExpenses(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener los gastos recurrentes." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("expenses.create");
    const recurring = await createRecurringExpense(company.id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EXPENSE_CHANGE, entityType: "RecurringExpense", entityId: recurring.id, metadata: { change: "CREATE_RECURRING", name: recurring.name } });
    return Response.json({ recurring }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear el gasto recurrente." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
