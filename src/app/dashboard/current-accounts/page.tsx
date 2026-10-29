import { CurrentAccountsClient } from "@/components/current-accounts/current-accounts-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { currentAccountOptions, listCurrentAccountEntries } from "@/modules/current-accounts/service";

export default async function CurrentAccountsPage() {
  const { company, tenant } = await getActiveCompany("current_accounts.read");
  const [entries, clients] = await Promise.all([
    listCurrentAccountEntries(company.id),
    currentAccountOptions(company.id),
  ]);
  return <CurrentAccountsClient initialEntries={JSON.parse(JSON.stringify(entries))} clients={JSON.parse(JSON.stringify(clients))} canAdjust={tenant.permissions.includes("current_accounts.adjust")} />;
}
