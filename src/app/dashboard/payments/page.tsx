import { PaymentsClient } from "@/components/payments/payments-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listGuarantees, listPayments, paymentOptions } from "@/modules/payments/service";

export default async function PaymentsPage() {
  const { company } = await getActiveCompany("payments.read");
  const [payments, guarantees, options] = await Promise.all([
    listPayments(company.id),
    listGuarantees(company.id),
    paymentOptions(company.id),
  ]);

  return (
    <PaymentsClient
      initialPayments={JSON.parse(JSON.stringify(payments))}
      initialGuarantees={JSON.parse(JSON.stringify(guarantees))}
      clients={JSON.parse(JSON.stringify(options.clients))}
      quotes={JSON.parse(JSON.stringify(options.quotes))}
      operations={JSON.parse(JSON.stringify(options.operations))}
    />
  );
}
