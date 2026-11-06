import { getActiveCompany } from "@/modules/companies/get-active-company";
import { cancelExpense } from "@/modules/expenses/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("expenses.update");
    const { id } = await params;
    const body = await request.json();
    const expense = await cancelExpense(company.id, id, body.reason);
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EXPENSE_CHANGE, entityType: "Expense", entityId: id, metadata: { change: "CANCEL", reason: expense.cancellationReason } });
    return Response.json({ expense });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo anular el gasto." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
