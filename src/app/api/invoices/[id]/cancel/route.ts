import { getActiveCompany } from "@/modules/companies/get-active-company";
import { cancelInvoice } from "@/modules/invoicing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("invoices.cancel");
    const { id } = await params;
    const body = await request.json();
    const invoice = await cancelInvoice(company.id, id, body.reason);
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.INVOICE_CANCEL,
      entityType: "Invoice",
      entityId: id,
      metadata: { number: invoice.number, reason: invoice.cancellationReason },
    });
    return Response.json({ invoice });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo cancelar la factura." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
