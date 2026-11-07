import { ExchangeRateAutomation } from "@/components/currencies/exchange-rate-automation";
import { CurrenciesClient } from "@/components/currencies/currencies-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listCurrencies, listExchangeRates } from "@/modules/currencies/service";

export default async function CurrenciesPage() {
  const { company, tenant } = await getActiveCompany("currencies.read", "currencies");
  const [currencies, exchangeRates] = await Promise.all([listCurrencies(company.id), listExchangeRates(company.id)]);
  return <div className="space-y-6"><ExchangeRateAutomation canManage={tenant.permissions.includes("currencies.manage")} /><CurrenciesClient initialCurrencies={JSON.parse(JSON.stringify(currencies))} initialRates={JSON.parse(JSON.stringify(exchangeRates))} /></div>;
}
