import { getActiveCompany } from "@/modules/companies/get-active-company";
import { calculateQuoteTotals } from "@/modules/quotes/calculations";
import {
  getQuoteBuilderOptions,
  getQuotes,
} from "@/modules/quotes/queries";

import { QuotesPageClient } from "@/components/quotes/quotes-page-client";

export default async function QuotesPage() {
  const { company } = await getActiveCompany("quotes.read");

  const [quotes, options] = await Promise.all([
    getQuotes(company.id),
    getQuoteBuilderOptions(company.id),
  ]);

  const quotesWithTotals = await Promise.all(
    quotes.map(async (quote) => {
      const totals = await calculateQuoteTotals(
        company.id,
        quote.id
      );

      return {
        id: quote.id,

        title: quote.title,
        description: quote.description,

        status: quote.status,

        currency: quote.currency,

        finalPrice:
          quote.finalPrice === null
            ? null
            : Number(quote.finalPrice),

        validUntil:
          quote.validUntil?.toISOString() ?? null,

        createdAt: quote.createdAt.toISOString(),
        updatedAt: quote.updatedAt.toISOString(),

        client: quote.client,

        _count: quote._count,

        totals,
      };
    })
  );

  const builderOptions = {
    clients: options.clients.map((client) => ({
      id: client.id,
      name: client.name,
      legalName: client.legalName,
      taxId: client.taxId,
      email: client.email,
    })),
    priceLists: options.priceLists,
    currencies: options.currencies,
  };

  return (
    <QuotesPageClient
      companyName={company.name}
      quotes={quotesWithTotals}
      builderOptions={builderOptions}
    />
  );
}