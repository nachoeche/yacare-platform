import { timeServerStep } from "@/lib/performance";
import { InvoicesClient } from "@/components/invoices/invoices-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { invoiceOptions, listInvoices } from "@/modules/invoicing/service";

export default async function InvoicesPage() {
  const { company } = await getActiveCompany("invoices.read");
  const [invoices, options] = await Promise.all([
    timeServerStep("invoices.page", "list", () => listInvoices(company.id)),
    timeServerStep("invoices.page", "options", () => invoiceOptions(company.id)),
  ]);

  return (
    <InvoicesClient
      initialInvoices={JSON.parse(JSON.stringify(invoices))}
      clients={JSON.parse(JSON.stringify(options.clients))}
      quotes={JSON.parse(JSON.stringify(options.quotes))}
      operations={JSON.parse(JSON.stringify(options.operations))}
      currencies={JSON.parse(JSON.stringify(options.currencies))}
    />
  );
}
