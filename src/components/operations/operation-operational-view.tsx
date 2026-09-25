"use client";

import Link from "next/link";

import {
  ArrowLeft,
  Download,
  Printer,
} from "lucide-react";

type Requirement = {
  type:
    | "PRODUCT"
    | "SERVICE"
    | "RESOURCE";

  sourceCatalogItemId:
    | string
    | null;

  sourceResourceId:
    | string
    | null;

  name: string;

  description:
    | string
    | null;

  unit:
    | string
    | null;

  quantity: number;

  estimatedCost: number;
};

type Requirements = {
  products:
    Requirement[];

  services:
    Requirement[];

  resources:
    Requirement[];

  estimatedCost:
    number;
};

type Props = {
  companyName:
    string;

  operation: {
    id: string;
    name: string;

    description:
      | string
      | null;

    type: string;
    status: string;
    origin: string;

    startsAt:
      | string
      | null;

    endsAt:
      | string
      | null;

    location:
      | string
      | null;

    internalNotes:
      | string
      | null;

    client: {
      id: string;
      name: string;
    } | null;

    quote: {
      id: string;
      title: string;
    } | null;
  };

  requirements:
    Requirements;
};

export function OperationOperationalView({
  companyName,
  operation,
  requirements,
}: Props) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 print:hidden md:flex-row md:items-center md:justify-between">
        <Link
          href={`/dashboard/operations/${operation.id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a la operación
        </Link>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              window.print()
            }
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-neutral-50"
          >
            <Printer className="h-4 w-4" />
            Imprimir
          </button>

          <a
            href={`/api/operations/${operation.id}/pdf`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900"
          >
            <Download className="h-4 w-4" />
            Descargar PDF
          </a>
        </div>
      </div>

      <article className="rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm print:border-0 print:shadow-none">
        <div className="border-b border-neutral-200 pb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
            {companyName}
          </p>

          <p className="mt-1 text-xs uppercase tracking-widest text-slate-400">
            Hoja de operación
          </p>

          <h1 className="mt-4 text-3xl font-semibold text-slate-950">
            {operation.name}
          </h1>

          {operation.description ? (
            <p className="mt-2 text-sm text-slate-600">
              {
                operation.description
              }
            </p>
          ) : null}
        </div>

        <div className="grid gap-5 border-b border-neutral-200 py-6 md:grid-cols-2">
          <Data
            label="Cliente"
            value={
              operation.client
                ?.name ??
              "Sin cliente"
            }
          />

          <Data
            label="Tipo"
            value={
              typeLabel(
                operation.type
              )
            }
          />

          <Data
            label="Estado"
            value={
              statusLabel(
                operation.status
              )
            }
          />

          <Data
            label="Origen"
            value={
              operation.origin ===
              "QUOTE"
                ? "Presupuesto"
                : "Manual"
            }
          />

          <Data
            label="Inicio"
            value={
              formatDate(
                operation.startsAt
              )
            }
          />

          <Data
            label="Fin"
            value={
              formatDate(
                operation.endsAt
              )
            }
          />

          <Data
            label="Ubicación"
            value={
              operation.location ??
              "Sin ubicación"
            }
          />

          {operation.quote ? (
            <Data
              label="Presupuesto"
              value={
                operation.quote
                  .title
              }
            />
          ) : null}
        </div>

        <div className="py-6">
          <h2 className="text-lg font-semibold text-slate-950">
            Necesidades consolidadas
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Recursos necesarios
            para ejecutar la
            operación.
          </p>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <RequirementBlock
              title="Productos"
              items={
                requirements.products
              }
            />

            <RequirementBlock
              title="Servicios"
              items={
                requirements.services
              }
            />

            <RequirementBlock
              title="Recursos"
              items={
                requirements.resources
              }
            />
          </div>
        </div>

        <div className="border-t border-neutral-200 py-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Costo estimado
          </p>

          <p className="mt-2 text-2xl font-semibold text-slate-950">
            {formatMoney(
              requirements.estimatedCost
            )}
          </p>
        </div>

        {operation.internalNotes ? (
          <div className="border-t border-neutral-200 pt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Notas internas
            </p>

            <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">
              {
                operation.internalNotes
              }
            </p>
          </div>
        ) : null}
      </article>
    </div>
  );
}

function RequirementBlock({
  title,
  items,
}: {
  title:
    string;

  items:
    Requirement[];
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-slate-900">
        {title}
      </h3>

      {items.length ===
      0 ? (
        <p className="mt-3 text-sm text-slate-400">
          Sin registros
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          {items.map(
            (item, index) => (
              <div
                key={`${item.name}-${index}`}
                className="flex justify-between gap-4 border-b border-neutral-100 pb-2 text-sm"
              >
                <span className="text-slate-700">
                  {
                    item.name
                  }
                </span>

                <span className="shrink-0 font-medium text-slate-950">
                  {formatQuantity(
                    item.quantity
                  )}

                  {item.unit
                    ? ` ${item.unit}`
                    : ""}
                </span>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

function Data({
  label,
  value,
}: {
  label:
    string;
  value:
    string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-medium text-slate-900">
        {value}
      </p>
    </div>
  );
}

function formatQuantity(
  value:
    number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits:
        3,
    }
  ).format(value);
}

function formatMoney(
  value:
    number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency: "ARS",
    }
  ).format(value);
}

function formatDate(
  value:
    string | null
) {
  if (!value) {
    return "Sin definir";
  }

  return new Intl.DateTimeFormat(
    "es-AR",
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(
    new Date(value)
  );
}

function typeLabel(
  type:
    string
) {
  return {
    EVENT: "Evento",
    SALE: "Venta",
    ORDER: "Pedido",
    RENTAL: "Alquiler",
    SERVICE: "Servicio",
    INTERNAL: "Interna",
    OTHER: "Otra",
  }[type] ?? type;
}

function statusLabel(
  status:
    string
) {
  return {
    DRAFT: "Borrador",
    PLANNED: "Planificada",
    IN_PREPARATION:
      "En preparación",
    IN_PROGRESS:
      "En curso",
    COMPLETED:
      "Completada",
    CANCELLED:
      "Cancelada",
  }[status] ?? status;
}