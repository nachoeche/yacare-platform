import { getActiveCompany } from "@/modules/companies/get-active-company";
import { issueInvoice } from "@/modules/invoicing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("invoices.issue");
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const invoice = await issueInvoice(company.id, id, body.issueDate);
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.INVOICE_ISSUE,
      entityType: "Invoice",
      entityId: id,
      metadata: { number: invoice.number, totalAmount: Number(invoice.totalAmount), currency: invoice.currency },
    });
    return Response.json({ invoice });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo emitir la factura." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
