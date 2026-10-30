import { CurrenciesClient } from "@/components/currencies/currencies-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listCurrencies, listExchangeRates } from "@/modules/currencies/service";

export default async function CurrenciesPage() {
  const { company } = await getActiveCompany("currencies.read");
  const [currencies, exchangeRates] = await Promise.all([listCurrencies(company.id), listExchangeRates(company.id)]);
  return <CurrenciesClient initialCurrencies={JSON.parse(JSON.stringify(currencies))} initialRates={JSON.parse(JSON.stringify(exchangeRates))} />;
}
