import {
  CalendarDays,
  Check,
  Package,
} from "lucide-react";

import type {
  QuoteDetailView,
  QuoteGroupView,
  QuoteItemView,
} from "./types";

type Props = {
  companyName: string;
  quote: QuoteDetailView;
};

export function QuoteCommercialView({
  companyName,
  quote,
}: Props) {
  const rootGroups = quote.groups.filter(
    (group) => group.parentGroupId === null
  );

  const individualItems = quote.items.filter(
    (item) =>
      item.groupId === null &&
      item.type !== "RESOURCE"
  );

  function getChildGroups(
    parentGroupId: string
  ) {
    return quote.groups.filter(
      (group) =>
        group.parentGroupId === parentGroupId
    );
  }

  function getCommercialGroupItems(
    groupId: string
  ) {
    return quote.items.filter(
      (item) =>
        item.groupId === groupId &&
        item.type !== "RESOURCE"
    );
  }

  function renderItem(
    item: QuoteItemView
  ) {
    return (
      <div
        key={item.id}
        className="flex items-start justify-between gap-4 py-2"
      >
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <Check size={12} />
          </div>

          <div>
            <p className="text-sm font-medium text-slate-800">
              {item.name}
            </p>

            {item.description && (
              <p className="mt-1 text-xs leading-5 text-neutral-500">
                {item.description}
              </p>
            )}
          </div>
        </div>

        <span className="shrink-0 text-xs font-medium text-neutral-500">
          {formatQuantity(
            item.quantity,
            item.unit
          )}
        </span>
      </div>
    );
  }

  function renderGroup(
    group: QuoteGroupView,
    level = 0
  ) {
    const items =
      getCommercialGroupItems(group.id);

    const children =
      getChildGroups(group.id);

    if (level > 0) {
      return (
        <div
          key={group.id}
          className="mt-4 border-l-2 border-emerald-100 pl-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-800">
                {group.name}
              </h4>

              {group.description && (
                <p className="mt-1 text-xs leading-5 text-neutral-500">
                  {group.description}
                </p>
              )}
            </div>

            {group.quantity !== 1 && (
              <span className="shrink-0 rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600">
                x {formatNumber(group.quantity)}
              </span>
            )}
          </div>

          {items.length > 0 && (
            <div className="mt-3 divide-y divide-neutral-100">
              {items.map(renderItem)}
            </div>
          )}

          {children.map((child) =>
            renderGroup(
              child,
              level + 1
            )
          )}
        </div>
      );
    }

    return (
      <section
        key={group.id}
        className="rounded-2xl border border-neutral-200 bg-white p-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800">
              <Package size={17} />
            </div>

            <div>
              <h3 className="font-semibold text-slate-900">
                {group.name}
              </h3>

              {group.description && (
                <p className="mt-1 text-sm leading-6 text-neutral-500">
                  {group.description}
                </p>
              )}
            </div>
          </div>

          {group.quantity !== 1 && (
            <span className="shrink-0 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600">
              x {formatNumber(group.quantity)}
            </span>
          )}
        </div>

        {items.length > 0 && (
          <div className="mt-4 divide-y divide-neutral-100 border-t border-neutral-100 pt-2">
            {items.map(renderItem)}
          </div>
        )}

        {children.length > 0 && (
          <div className="mt-3">
            {children.map((child) =>
              renderGroup(
                child,
                level + 1
              )
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
        <header className="border-b border-neutral-200 px-6 py-8 sm:px-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-800">
                {companyName}
              </p>

              <p className="mt-2 text-sm text-neutral-400">
                Propuesta comercial
              </p>
            </div>

            {quote.validUntil && (
              <div className="flex items-center gap-2 text-sm text-neutral-500">
                <CalendarDays
                  size={16}
                  className="text-emerald-700"
                />

                Válida hasta{" "}
                <strong className="font-medium text-slate-700">
                  {formatDate(
                    quote.validUntil
                  )}
                </strong>
              </div>
            )}
          </div>

          <div className="mt-10">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              {quote.title}
            </h1>

            {quote.description && (
              <p className="mt-4 max-w-2xl text-base leading-7 text-neutral-500">
                {quote.description}
              </p>
            )}
          </div>
        </header>

        <div className="space-y-8 px-6 py-8 sm:px-10">
          <section>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">
              Preparado para
            </p>

            <h2 className="mt-2 text-xl font-semibold text-slate-900">
              {quote.client.name}
            </h2>

            {quote.client.legalName && (
              <p className="mt-1 text-sm text-neutral-500">
                {quote.client.legalName}
              </p>
            )}
          </section>

          {(rootGroups.length > 0 ||
            individualItems.length > 0) && (
            <section>
              <div className="mb-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">
                  Propuesta
                </p>

                <h2 className="mt-1 text-xl font-semibold text-slate-900">
                  Contenido incluido
                </h2>
              </div>

              <div className="space-y-4">
                {rootGroups.map((group) =>
                  renderGroup(group)
                )}

                {individualItems.length > 0 && (
                  <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                    <h3 className="font-semibold text-slate-900">
                      Adicionales
                    </h3>

                    <div className="mt-3 divide-y divide-neutral-100">
                      {individualItems.map(
                        renderItem
                      )}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {quote.commercialNotes && (
            <section className="rounded-2xl bg-neutral-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">
                Observaciones
              </p>

              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-neutral-600">
                {quote.commercialNotes}
              </p>
            </section>
          )}

          <section className="rounded-2xl bg-[#063b30] p-6 text-white">
            <p className="text-sm text-emerald-100">
              Total de la propuesta
            </p>

            <p className="mt-2 text-3xl font-semibold tracking-tight">
              {formatCurrency(
                quote.totals.finalPrice,
                quote.currency
              )}
            </p>

            <p className="mt-3 text-xs leading-5 text-emerald-100/80">
              Importe correspondiente a la propuesta comercial presentada.
            </p>
          </section>
        </div>

        <footer className="border-t border-neutral-200 px-6 py-5 text-center sm:px-10">
          <p className="text-xs text-neutral-400">
            Propuesta generada con Yacaré
          </p>
        </footer>
      </div>
    </div>
  );
}

function formatCurrency(
  value: number,
  currency: string
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }
  ).format(value);
}

function formatQuantity(
  quantity: number,
  unit: string | null
) {
  const formatted =
    formatNumber(quantity);

  return unit
    ? `${formatted} ${unit}`
    : `x ${formatted}`;
}

function formatNumber(
  value: number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits: 3,
    }
  ).format(value);
}

function formatDate(
  value: string
) {
  return new Intl.DateTimeFormat(
    "es-AR",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }
  ).format(new Date(value));
}