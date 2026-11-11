import { getActiveCompany } from "@/modules/companies/get-active-company";
import { calculateQuoteTotalsBatch } from "@/modules/quotes/calculations";
import {
  getQuoteListOptions,
  getQuotes,
} from "@/modules/quotes/queries";

import { QuotesPageClient } from "@/components/quotes/quotes-page-client";

export default async function QuotesPage() {
  const startedAt = performance.now();
  const { company } = await getActiveCompany("quotes.read");

  const [quotes, options] = await Promise.all([
    getQuotes(company.id),
    getQuoteListOptions(company.id),
  ]);

  const readDuration = performance.now() - startedAt;
  const totalsByQuote = await calculateQuoteTotalsBatch(company.id, quotes.map((quote) => quote.id));
  const quotesWithTotals = quotes.map((quote) => {
      const totals = totalsByQuote.get(quote.id);
      if (!totals) throw new Error("No se pudieron calcular los totales del presupuesto.");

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
    });

  if (process.env.YACARE_PERF_LOGS === "1") {
    console.info(`[PERF] quotes.list rows=${quotes.length} context+list=${readDuration.toFixed(0)}ms total=${(performance.now() - startedAt).toFixed(0)}ms`);
  }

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