import { AccountsPayableClient } from "@/components/accounts-payable/accounts-payable-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listAccountsPayable } from "@/modules/accounts-payable/service";

export default async function AccountsPayablePage() {
  const { company } = await getActiveCompany("accounts_payable.read");
  const items = await listAccountsPayable(company.id);
  return <AccountsPayableClient initialItems={JSON.parse(JSON.stringify(items))} />;
}
