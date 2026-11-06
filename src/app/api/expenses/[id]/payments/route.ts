import { getActiveCompany } from "@/modules/companies/get-active-company";
import { registerExpensePayment } from "@/modules/expenses/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("expenses.pay");
    const { id } = await params;
    const payment = await registerExpensePayment(company.id, id, await request.json());
    await recordAuditLogSafe({ companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.EXPENSE_PAYMENT_REGISTER, entityType: "ExpensePayment", entityId: payment.id, metadata: { expenseId: id, amount: Number(payment.amount), method: payment.method } });
    return Response.json({ payment }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo registrar el pago." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
