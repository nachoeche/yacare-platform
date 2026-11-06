import { notFound } from "next/navigation";

import { QuoteBuilderClient } from "@/components/quotes/quote-builder-client";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import { calculateQuoteTotals } from "@/modules/quotes/calculations";

import {
  getQuoteBuilderOptions,
  getQuoteById,
} from "@/modules/quotes/queries";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function QuoteDetailPage({
  params,
}: Props) {
  const { id } = await params;

  const { company } = await getActiveCompany("quotes.read");

  const [quote, options] = await Promise.all([
    getQuoteById(company.id, id),
    getQuoteBuilderOptions(company.id),
  ]);

  if (!quote) {
    notFound();
  }

  const totals = await calculateQuoteTotals(
    company.id,
    quote.id
  );

  const serializedQuote = {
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

    priceListId: quote.priceListId,
    pricingDate: quote.pricingDate?.toISOString() ?? null,

    internalNotes: quote.internalNotes,
    commercialNotes: quote.commercialNotes,

    createdAt: quote.createdAt.toISOString(),
    updatedAt: quote.updatedAt.toISOString(),
    frozenAt: quote.frozenAt?.toISOString() ?? null,

    client: quote.client,

    groups: quote.groups.map((group) => ({
      id: group.id,

      sourcePackId: group.sourcePackId,
      parentGroupId: group.parentGroupId,

      name: group.name,
      description: group.description,

      quantity: Number(group.quantity),
      position: group.position,
    })),

    items: quote.items.map((item) => ({
      id: item.id,

      groupId: item.groupId,

      sourceCatalogItemId:
        item.sourceCatalogItemId,

      sourceResourceId:
        item.sourceResourceId,

      type: item.type,

      name: item.name,
      description: item.description,
      unit: item.unit,

      quantity: Number(item.quantity),

      unitCost: Number(item.unitCost),
      unitPrice: Number(item.unitPrice),
      pricingModeSnapshot: item.pricingModeSnapshot,
      pricingMultiplierSnapshot: Number(item.pricingMultiplierSnapshot),
      priceListNameSnapshot: item.priceListNameSnapshot,
      pricePeriodNameSnapshot: item.pricePeriodNameSnapshot,

      position: item.position,
    })),

    totals,
  };

  const serializedOptions = {
    clients: options.clients.map((client) => ({
      id: client.id,
      name: client.name,
      legalName: client.legalName,
      taxId: client.taxId,
      email: client.email,
    })),

    catalogItems: options.catalogItems.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      type: item.type,
      unit: item.unit,

      cost:
        item.cost === null
          ? null
          : item.cost.toString(),

      price:
        item.price === null
          ? null
          : item.price.toString(),
    })),

    resources: options.resources.map((resource) => ({
      id: resource.id,
      name: resource.name,
      description: resource.description,
      type: resource.type,
      unit: resource.unit,

      cost:
        resource.cost === null
          ? null
          : resource.cost.toString(),

      price:
        resource.price === null
          ? null
          : resource.price.toString(),
    })),

    packs: options.packs,
    priceLists: options.priceLists,
  };

  return (
    <QuoteBuilderClient
      companyName={company.name}
      quote={serializedQuote}
      options={serializedOptions}
    />
  );
}