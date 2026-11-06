import { getActiveCompany } from "@/modules/companies/get-active-company";
import { voidPayment } from "@/modules/payments/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("payments.void");
    const { id } = await params;
    const body = await request.json();
    const payment = await voidPayment(company.id, id, body.reason);
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.PAYMENT_VOID,
      entityType: "Payment",
      entityId: id,
      metadata: { reason: payment.voidReason, amount: Number(payment.amount), currency: payment.currency },
    });
    return Response.json({ payment });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo anular el cobro." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
