import { getActiveCompany } from "@/modules/companies/get-active-company";
import { deleteInvoice, updateInvoice } from "@/modules/invoicing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("invoices.update");
    const { id } = await params;
    const invoice = await updateInvoice(company.id, id, await request.json());
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.INVOICE_CHANGE,
      entityType: "Invoice",
      entityId: id,
      metadata: { change: "UPDATE", number: invoice.number, totalAmount: Number(invoice.totalAmount), currency: invoice.currency },
    });
    return Response.json({ invoice });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar la factura." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("invoices.update");
    const { id } = await params;
    const invoice = await deleteInvoice(company.id, id);
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.INVOICE_CHANGE,
      entityType: "Invoice",
      entityId: id,
      metadata: { change: "DELETE_DRAFT", number: invoice.number },
    });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar la factura." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
