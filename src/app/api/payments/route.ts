import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createPayment, listPayments } from "@/modules/payments/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("payments.read");
    return Response.json({ payments: await listPayments(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener los cobros." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("payments.create");
    const payment = await createPayment(company.id, await request.json());
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.PAYMENT_REGISTER,
      entityType: "Payment",
      entityId: payment.id,
      metadata: {
        type: payment.type,
        amount: Number(payment.amount),
        currency: payment.currency,
        clientId: payment.clientId,
        quoteId: payment.quoteId,
        operationId: payment.operationId,
        invoiceId: payment.invoiceId,
      },
    });
    return Response.json({ payment }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo registrar el cobro." }, { status: 400 });
  }
}
