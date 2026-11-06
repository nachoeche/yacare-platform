import {
  ArrowLeft,
  Download,
  Edit3,
} from "lucide-react";

import Link from "next/link";
import { notFound } from "next/navigation";

import { QuoteCommercialView } from "@/components/quotes/quote-commercial-view";

import { getActiveCompany } from "@/modules/companies/get-active-company";
import { calculateQuoteTotals } from "@/modules/quotes/calculations";
import { getQuoteById } from "@/modules/quotes/queries";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function QuoteCommercialPage({
  params,
}: Props) {
  const { id } = await params;

  const { company } =
    await getActiveCompany("quotes.read");

  const quote =
    await getQuoteById(
      company.id,
      id
    );

  if (!quote) {
    notFound();
  }

  const totals =
    await calculateQuoteTotals(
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
        : Number(
            quote.finalPrice
          ),

    validUntil:
      quote.validUntil?.toISOString() ??
      null,

    internalNotes:
      quote.internalNotes,

    commercialNotes:
      quote.commercialNotes,

    createdAt:
      quote.createdAt.toISOString(),

    updatedAt:
      quote.updatedAt.toISOString(),

    client: quote.client,

    groups: quote.groups.map(
      (group) => ({
        id: group.id,

        sourcePackId:
          group.sourcePackId,

        parentGroupId:
          group.parentGroupId,

        name: group.name,
        description:
          group.description,

        quantity: Number(
          group.quantity
        ),

        position:
          group.position,
      })
    ),

    items: quote.items.map(
      (item) => ({
        id: item.id,

        groupId:
          item.groupId,

        sourceCatalogItemId:
          item.sourceCatalogItemId,

        sourceResourceId:
          item.sourceResourceId,

        type: item.type,

        name: item.name,

        description:
          item.description,

        unit: item.unit,

        quantity: Number(
          item.quantity
        ),

        unitCost: Number(
          item.unitCost
        ),

        unitPrice: Number(
          item.unitPrice
        ),

        position:
          item.position,
      })
    ),

    totals,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={`/dashboard/quotes/${quote.id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 transition hover:text-emerald-800"
        >
          <ArrowLeft size={16} />
          Volver al presupuesto
        </Link>

        <div className="flex flex-col gap-2 sm:flex-row">
            <Link
                href={`/api/quotes/${quote.id}/pdf`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900"
            >
                <Download size={16} />
                Descargar PDF
            </Link>

            <Link
                href={`/dashboard/quotes/${quote.id}`}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
            >
                <Edit3 size={16} />
                Seguir editando
            </Link>
        </div>
      </div>

      <QuoteCommercialView
        companyName={
          company.name
        }
        quote={
          serializedQuote
        }
      />
    </div>
  );
}