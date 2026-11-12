import { timeServerStep } from "@/lib/performance";
import { ExchangeRateAutomation } from "@/components/currencies/exchange-rate-automation";
import { CurrenciesClient } from "@/components/currencies/currencies-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { ensureDefaultCurrencies, listCurrencies, listExchangeRates } from "@/modules/currencies/service";

export default async function CurrenciesPage() {
  const { company, tenant } = await getActiveCompany("currencies.read", "currencies");
  await timeServerStep("currencies.page", "defaults", () => ensureDefaultCurrencies(company.id));
  const [currencies, exchangeRates] = await Promise.all([
    timeServerStep("currencies.page", "currencies", () => listCurrencies(company.id, false)),
    timeServerStep("currencies.page", "rates", () => listExchangeRates(company.id, 200, false)),
  ]);
  return <div className="space-y-6"><ExchangeRateAutomation canManage={tenant.permissions.includes("currencies.manage")} /><CurrenciesClient initialCurrencies={JSON.parse(JSON.stringify(currencies))} initialRates={JSON.parse(JSON.stringify(exchangeRates))} /></div>;
}
