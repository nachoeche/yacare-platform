"use client";

import {
  FileText,
  Plus,
  Search,
  Trash2,
  X,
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
  quotes: initialQuotes,
  builderOptions,
}: Props) {
  const [quotes, setQuotes] =
    useState(initialQuotes);
  const [search, setSearch] = useState("");
  const [createDialogOpen, setCreateDialogOpen] =
    useState(false);
  const [quoteToDelete, setQuoteToDelete] =
    useState<QuoteListItem | null>(null);
  const [deleting, setDeleting] =
    useState(false);
  const [deleteError, setDeleteError] =
    useState<string | null>(null);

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

  async function handleDeleteQuote() {
    if (!quoteToDelete) return;

    setDeleting(true);
    setDeleteError(null);

    try {
      const response = await fetch(
        `/api/quotes/${quoteToDelete.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo eliminar el presupuesto."
        );
      }

      setQuotes((current) =>
        current.filter(
          (quote) =>
            quote.id !== quoteToDelete.id
        )
      );

      setQuoteToDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado."
      );
    } finally {
      setDeleting(false);
    }
  }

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
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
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

          <p className="text-sm text-neutral-500">
            {quotes.length}{" "}
            {quotes.length === 1
              ? "presupuesto"
              : "presupuestos"}
          </p>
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
                : "Probá con otro término de búsqueda o limpiá el filtro actual."}
            </p>

            {quotes.length === 0 ? (
              <button
                type="button"
                onClick={() =>
                  setCreateDialogOpen(true)
                }
                className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900"
              >
                <Plus size={16} />
                Nuevo presupuesto
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-5 h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
              >
                Limpiar búsqueda
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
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

                  <th className="px-5 py-3 text-right">
                    Acciones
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
                            {quote.client.legalName}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-900">
                        {formatCurrency(
                          quote.totals.finalPrice
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm">
                        <span
                          className={marginClassName(
                            quote.totals.marginPercentage
                          )}
                        >
                          {formatPercentage(
                            quote.totals.marginPercentage
                          )}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <QuoteStatusBadge
                          status={quote.status}
                        />
                      </td>

                      <td className="px-5 py-4 text-sm text-neutral-500">
                        {formatDate(
                          quote.createdAt
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        {quote.status === "DRAFT" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setQuoteToDelete(quote);
                            }}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                            title="Eliminar borrador"
                            aria-label={`Eliminar ${quote.title}`}
                          >
                            <Trash2 size={17} />
                          </button>
                        ) : (
                          <span
                            className="inline-flex h-9 w-9 items-center justify-center text-neutral-200"
                            title="Los presupuestos históricos no se eliminan"
                          >
                            —
                          </span>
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

      {quoteToDelete ? (
        <DeleteQuoteDialog
          quote={quoteToDelete}
          pending={deleting}
          error={deleteError}
          onClose={() => {
            if (deleting) return;
            setDeleteError(null);
            setQuoteToDelete(null);
          }}
          onConfirm={handleDeleteQuote}
        />
      ) : null}
    </div>
  );
}

function DeleteQuoteDialog({
  quote,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  quote: QuoteListItem;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-neutral-200 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              ¿Eliminar presupuesto?
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Esta acción no se puede deshacer.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-sm leading-6 text-slate-600">
            Vas a eliminar definitivamente el borrador{" "}
            <strong className="font-semibold text-slate-900">
              “{quote.title}”
            </strong>
            .
          </p>

          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            Solo los presupuestos en borrador y sin operaciones vinculadas pueden eliminarse.
          </div>

          {error ? (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={pending}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              <Trash2 size={16} />
              {pending
                ? "Eliminando..."
                : "Eliminar presupuesto"}
            </button>
          </div>
        </div>
      </div>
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

  const item = config[status];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${item.className}`}
    >
      {item.label}
    </span>
  );
}

function marginClassName(value: number) {
  if (value < 0) {
    return "font-medium text-red-600";
  }

  if (value > 0) {
    return "font-medium text-emerald-700";
  }

  return "text-neutral-500";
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
