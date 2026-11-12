import { timeServerStep } from "@/lib/performance";
import { apiErrorResponse } from "@/lib/api-error";
import { listSearch, listOption } from "@/lib/list-filters";
import { parsePage } from "@/lib/server-pagination";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createInvoice, listInvoices } from "@/modules/invoicing/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET(request: Request) {
  try {
    const { company } = await timeServerStep("invoices.list", "authorization", () => getActiveCompany("invoices.read"));
    return Response.json({ invoices: await timeServerStep("invoices.list", "query", () => listInvoices(company.id, new URL(request.url).searchParams.has("page") ? parsePage({ page: new URL(request.url).searchParams.get("page") ?? undefined }) : undefined, listSearch({q: new URL(request.url).searchParams.get("q") ?? undefined}), ["DRAFT","ISSUED","PARTIALLY_PAID","PAID","CANCELLED"].includes(listOption({status:new URL(request.url).searchParams.get("status") ?? undefined},"status")) ? listOption({status:new URL(request.url).searchParams.get("status") ?? undefined},"status") : "")) });
  } catch (error) {
    return apiErrorResponse(error, "No se pudieron obtener las facturas.", 400);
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
    return apiErrorResponse(error, "No se pudo crear la factura.", 400);
  }
}
