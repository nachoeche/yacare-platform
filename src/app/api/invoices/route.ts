import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createInvoice, listInvoices } from "@/modules/invoicing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("invoices.read");
    return Response.json({ invoices: await listInvoices(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener las facturas." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("invoices.create");
    const invoice = await createInvoice(company.id, await request.json());
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.INVOICE_CHANGE,
      entityType: "Invoice",
      entityId: invoice.id,
      metadata: { change: "CREATE", number: invoice.number, totalAmount: Number(invoice.totalAmount), currency: invoice.currency },
    });
    return Response.json({ invoice }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear la factura." }, { status: 400 });
  }
}
