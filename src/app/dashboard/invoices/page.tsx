import { timeServerStep } from "@/lib/performance";
import { InvoicesClient } from "@/components/invoices/invoices-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { invoiceOptions, listInvoices } from "@/modules/invoicing/service";
import { ServerListSearch } from "@/components/ui/server-list-search";
import { listSearch, listOption, queryString, type ListFilterInput } from "@/lib/list-filters";
import { parsePage } from "@/lib/server-pagination";
import { ServerPagination } from "@/components/ui/server-pagination";
import { prisma } from "@/lib/prisma";

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<ListFilterInput> }) {
  const filters = await searchParams;
  const page = parsePage(filters);
  const q = listSearch(filters);
  const statusInput = listOption(filters, "status");
  const status = (["DRAFT", "ISSUED", "PARTIALLY_PAID", "PAID", "CANCELLED"].includes(statusInput) ? statusInput : "");

  const { company } = await getActiveCompany("invoices.read");
  const [invoices, options, total] = await Promise.all([
    timeServerStep("invoices.page", "list", () => listInvoices(company.id, page, q, status)),
    timeServerStep("invoices.page", "options", () => invoiceOptions(company.id)),
    prisma.invoice.count({ where: { companyId: company.id, ...(q ? { OR: [{ number: { contains: q, mode: "insensitive" as const } }, { clientNameSnapshot: { contains: q, mode: "insensitive" as const } }, { quoteTitleSnapshot: { contains: q, mode: "insensitive" as const } }, { operationNameSnapshot: { contains: q, mode: "insensitive" as const } }] } : {}), ...(status ? { status: status as import("@/generated/prisma/client").InvoiceStatus } : {}) } }),
  ]);

  return (
    <>
    <ServerListSearch path="/dashboard/invoices" filters={filters} choices={{status: ["DRAFT","ISSUED","PARTIALLY_PAID","PAID","CANCELLED"].map(value=>({value,label:value}))}} />
    <InvoicesClient key={`${page}:${queryString(filters)}`}
      currentPage={page}
      initialInvoices={JSON.parse(JSON.stringify(invoices))}
      clients={JSON.parse(JSON.stringify(options.clients))}
      quotes={JSON.parse(JSON.stringify(options.quotes))}
      operations={JSON.parse(JSON.stringify(options.operations))}
      currencies={JSON.parse(JSON.stringify(options.currencies))}
    />
    <ServerPagination path="/dashboard/invoices" page={page} total={total} query={queryString(filters)} />
    </>
  );
}
