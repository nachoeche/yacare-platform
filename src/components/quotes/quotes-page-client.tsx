"use client";

import {
  FileText,
  Plus,
  Search,
} from "lucide-react";

import Link from "next/link";
import { useMemo, useState } from "react";

import { CreateQuoteDialog } from "./create-quote-dialog";

import type {
  QuoteBuilderOptions,
  QuoteListItem,
  QuoteStatusValue,
} from "./types";

type Props = {
  companyName: string;
  quotes: QuoteListItem[];
  builderOptions: QuoteBuilderOptions;
};

export function QuotesPageClient({
  companyName,
  quotes,
  builderOptions,
}: Props) {
  const [search, setSearch] = useState("");
  const [createDialogOpen, setCreateDialogOpen] =
    useState(false);

  const filteredQuotes = useMemo(() => {
    const normalized = search
      .trim()
      .toLowerCase();

    if (!normalized) {
      return quotes;
    }

    return quotes.filter((quote) => {
      return [
        quote.title,
        quote.description,
        quote.client.name,
        quote.client.legalName,
        quote.client.email,
      ]
        .filter(Boolean)
        .some((value) =>
          value!
            .toLowerCase()
            .includes(normalized)
        );
    });
  }, [quotes, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">
            {companyName}
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Presupuestos
          </h1>

          <p className="mt-2 text-sm text-neutral-500">
            Armá y administrá propuestas comerciales para tus clientes.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setCreateDialogOpen(true)
          }
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900"
        >
          <Plus size={18} />
          Nuevo presupuesto
        </button>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="border-b border-neutral-200 p-4">
          <div className="relative max-w-md">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Buscar presupuesto o cliente..."
              className="h-10 w-full rounded-xl border border-neutral-300 pl-10 pr-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
        </div>

        {filteredQuotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
              <FileText size={22} />
            </div>

            <h2 className="mt-4 font-semibold text-slate-900">
              {quotes.length === 0
                ? "Todavía no hay presupuestos"
                : "No encontramos resultados"}
            </h2>

            <p className="mt-2 max-w-md text-sm leading-6 text-neutral-500">
              {quotes.length === 0
                ? "Creá tu primera propuesta comercial y empezá a combinar packs, productos, servicios y recursos."
                : "Probá con otro término de búsqueda."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/70 text-left text-xs font-medium uppercase tracking-wide text-neutral-500">
                  <th className="px-5 py-3">
                    Presupuesto
                  </th>

                  <th className="px-5 py-3">
                    Cliente
                  </th>

                  <th className="px-5 py-3">
                    Precio final
                  </th>

                  <th className="px-5 py-3">
                    Margen
                  </th>

                  <th className="px-5 py-3">
                    Estado
                  </th>

                  <th className="px-5 py-3">
                    Creado
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredQuotes.map(
                  (quote) => (
                    <tr
                      key={quote.id}
                      className="border-b border-neutral-100 transition last:border-0 hover:bg-neutral-50/60"
                    >
                      <td className="px-5 py-4">
                        <Link
                          href={`/dashboard/quotes/${quote.id}`}
                          className="font-medium text-slate-900 transition hover:text-emerald-800"
                        >
                          {quote.title}
                        </Link>

                        {quote.description && (
                          <p className="mt-1 max-w-sm truncate text-sm text-neutral-500">
                            {quote.description}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-700">
                          {quote.client.name}
                        </p>

                        {quote.client.legalName && (
                          <p className="mt-1 text-xs text-neutral-400">
                            {
                              quote.client
                                .legalName
                            }
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-900">
                        {formatCurrency(
                          quote.totals
                            .finalPrice
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm text-neutral-600">
                        {formatPercentage(
                          quote.totals
                            .marginPercentage
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <QuoteStatusBadge
                          status={
                            quote.status
                          }
                        />
                      </td>

                      <td className="px-5 py-4 text-sm text-neutral-500">
                        {formatDate(
                          quote.createdAt
                        )}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateQuoteDialog
        open={createDialogOpen}
        options={builderOptions}
        onClose={() =>
          setCreateDialogOpen(false)
        }
      />
    </div>
  );
}

function QuoteStatusBadge({
  status,
}: {
  status: QuoteStatusValue;
}) {
  const config: Record<
    QuoteStatusValue,
    {
      label: string;
      className: string;
    }
  > = {
    DRAFT: {
      label: "Borrador",
      className:
        "bg-neutral-100 text-neutral-600",
    },

    SENT: {
      label: "Enviado",
      className:
        "bg-blue-50 text-blue-700",
    },

    ACCEPTED: {
      label: "Aceptado",
      className:
        "bg-emerald-50 text-emerald-700",
    },

    REJECTED: {
      label: "Rechazado",
      className:
        "bg-red-50 text-red-700",
    },

    CANCELLED: {
      label: "Cancelado",
      className:
        "bg-neutral-100 text-neutral-500",
    },
  };

  const item =
    config[status];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${item.className}`}
    >
      {item.label}
    </span>
  );
}

function formatCurrency(
  value: number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 2,
    }
  ).format(value);
}

function formatPercentage(
  value: number
) {
  return `${new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits: 1,
    }
  ).format(value)}%`;
}

function formatDate(
  value: string
) {
  return new Intl.DateTimeFormat(
    "es-AR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  ).format(new Date(value));
}