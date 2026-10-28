"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";

import Link from "next/link";

import {
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  CalendarDays,
  ClipboardCheck,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UserRound,
} from "lucide-react";

type OperationType =
  | "EVENT"
  | "SALE"
  | "ORDER"
  | "RENTAL"
  | "SERVICE"
  | "INTERNAL"
  | "OTHER";

type OperationStatus =
  | "DRAFT"
  | "PLANNED"
  | "IN_PREPARATION"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

type OperationOrigin =
  | "MANUAL"
  | "QUOTE";

type ClientOption = {
  id: string;
  name: string;
};

type QuoteOption = {
  id: string;
  title: string;

  client: {
    id: string;
    name: string;
  };
};

type OperationListItem = {
  id: string;

  name: string;

  type: OperationType;

  status: OperationStatus;

  origin: OperationOrigin;

  startsAt:
    | Date
    | string
    | null;

  endsAt:
    | Date
    | string
    | null;

  deliveryAt:
    | Date
    | string
    | null;

  pickupAt:
    | Date
    | string
    | null;

  responsibleName:
    | string
    | null;

  location:
    | string
    | null;

  createdAt:
    | Date
    | string;

  confirmedAt:
    | Date
    | string
    | null;

  client: {
    id: string;
    name: string;
  } | null;

  quote: {
    id: string;
    title: string;
    status: string;
  } | null;

  _count: {
    groups: number;
    items: number;
  };
};

type Props = {
  operations:
    OperationListItem[];

  clients:
    ClientOption[];

  acceptedQuotes:
    QuoteOption[];
};

type CreateMode =
  | "MANUAL"
  | "QUOTE";

const operationTypeOptions: {
  value: OperationType;
  label: string;
}[] = [
  {
    value: "EVENT",
    label: "Evento",
  },
  {
    value: "SALE",
    label: "Venta",
  },
  {
    value: "ORDER",
    label: "Pedido",
  },
  {
    value: "RENTAL",
    label: "Alquiler",
  },
  {
    value: "SERVICE",
    label: "Servicio",
  },
  {
    value: "INTERNAL",
    label: "Interna",
  },
  {
    value: "OTHER",
    label: "Otra",
  },
];

const statusLabels:
  Record<
    OperationStatus,
    string
  > = {
  DRAFT: "Borrador",
  PLANNED: "Planificada",
  IN_PREPARATION:
    "En preparación",
  IN_PROGRESS: "En curso",
  COMPLETED: "Completada",
  CANCELLED: "Cancelada",
};

const typeLabels:
  Record<
    OperationType,
    string
  > = {
  EVENT: "Evento",
  SALE: "Venta",
  ORDER: "Pedido",
  RENTAL: "Alquiler",
  SERVICE: "Servicio",
  INTERNAL: "Interna",
  OTHER: "Otra",
};

export function OperationsClient({
  operations,
  clients,
  acceptedQuotes,
}: Props) {
  const router = useRouter();

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<"ALL" | OperationStatus>("ALL");

  const [typeFilter, setTypeFilter] =
    useState<"ALL" | OperationType>("ALL");

  const [
    createOpen,
    setCreateOpen,
  ] = useState(false);


  const [deleteTarget, setDeleteTarget] = useState<OperationListItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [mode, setMode] =
    useState<CreateMode>(
      "MANUAL"
    );

  const [
    pending,
    setPending,
  ] = useState(false);

  const { handleBackdropMouseDown: handleCreateBackdropMouseDown } =
    useModalDismiss({
      open: createOpen,
      onClose: () => setCreateOpen(false),
      disabled: pending,
    });

  const [
    error,
    setError,
  ] = useState<
    string | null
  >(null);

  const [
    name,
    setName,
  ] = useState("");

  const [
    clientId,
    setClientId,
  ] = useState("");

  const [
    quoteId,
    setQuoteId,
  ] = useState("");

  const [
    type,
    setType,
  ] =
    useState<OperationType>(
      "EVENT"
    );

  const [
    description,
    setDescription,
  ] = useState("");

  const [
    startsAt,
    setStartsAt,
  ] = useState("");

  const [
    endsAt,
    setEndsAt,
  ] = useState("");

  const [deliveryAt, setDeliveryAt] = useState("");
  const [pickupAt, setPickupAt] = useState("");
  const [responsibleName, setResponsibleName] = useState("");

  const [
    location,
    setLocation,
  ] = useState("");

  const [
    internalNotes,
    setInternalNotes,
  ] = useState("");

  const filtered =
    useMemo(() => {
      const term =
        search
          .trim()
          .toLowerCase();

      return operations.filter(
        (operation) => {
          const matchesSearch =
            !term ||
            [
              operation.name,
              operation.client
                ?.name,
              operation.location,
              operation.responsibleName,
              operation.quote
                ?.title,
              typeLabels[
                operation.type
              ],
              statusLabels[
                operation.status
              ],
            ]
              .filter(Boolean)
              .some((value) =>
                String(value)
                  .toLowerCase()
                  .includes(term)
              );

          const matchesStatus =
            statusFilter === "ALL" ||
            operation.status === statusFilter;

          const matchesType =
            typeFilter === "ALL" ||
            operation.type === typeFilter;

          return (
            matchesSearch &&
            matchesStatus &&
            matchesType
          );
        }
      );
    }, [
      search,
      statusFilter,
      typeFilter,
      operations,
    ]);


  async function handleDeleteOperation() {
    if (!deleteTarget) return;

    setDeletingId(deleteTarget.id);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/operations/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "No se pudo eliminar la operación.");
      }

      setDeleteTarget(null);
      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "No se pudo eliminar la operación.");
    } finally {
      setDeletingId(null);
    }
  }

  function resetForm() {
    setMode("MANUAL");

    setName("");
    setClientId("");
    setQuoteId("");

    setType("EVENT");

    setDescription("");

    setStartsAt("");
    setEndsAt("");
    setDeliveryAt("");
    setPickupAt("");
    setResponsibleName("");

    setLocation("");
    setInternalNotes("");

    setError(null);
  }

  function handleCloseModal() {
    if (pending) {
      return;
    }

    resetForm();
    setCreateOpen(false);
  }

  async function handleCreate() {
    setError(null);

    if (
      mode === "MANUAL" &&
      !name.trim()
    ) {
      setError(
        "Ingresá un nombre para la operación."
      );

      return;
    }

    if (
      mode === "QUOTE" &&
      !quoteId
    ) {
      setError(
        "Seleccioná un presupuesto."
      );

      return;
    }

    setPending(true);

    try {
      const payload =
        mode === "MANUAL"
          ? {
              mode:
                "MANUAL",

              name:
                name.trim(),

              clientId:
                clientId ||
                null,

              description:
                description ||
                null,

              type,

              startsAt:
                startsAt ||
                null,

              endsAt:
                endsAt ||
                null,

              deliveryAt:
                deliveryAt ||
                null,

              pickupAt:
                pickupAt ||
                null,

              responsibleName:
                responsibleName.trim() ||
                null,

              location:
                location ||
                null,

              internalNotes:
                internalNotes ||
                null,
            }
          : {
              mode:
                "QUOTE",

              quoteId,

              name:
                name.trim() ||
                undefined,

              type,

              startsAt:
                startsAt ||
                null,

              endsAt:
                endsAt ||
                null,

              deliveryAt:
                deliveryAt ||
                null,

              pickupAt:
                pickupAt ||
                null,

              responsibleName:
                responsibleName.trim() ||
                null,

              location:
                location ||
                null,

              internalNotes:
                internalNotes ||
                null,
            };

      const response =
        await fetch(
          "/api/operations",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify(
                payload
              ),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo crear la operación."
        );
      }

      router.push(
        `/dashboard/operations/${data.id}`
      );

      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">
            Operaciones
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Gestioná la ejecución real
            de ventas, eventos,
            pedidos, servicios y
            trabajos internos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setCreateOpen(true);
          }}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900"
        >
          <Plus className="h-4 w-4" />

          Nueva operación
        </button>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Buscar por operación, cliente, ubicación, presupuesto..."
              className="h-10 w-full rounded-xl border border-neutral-300 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as "ALL" | OperationStatus
                  )
                }
                className="h-10 rounded-xl border border-neutral-300 bg-white pl-9 pr-9 text-sm text-slate-700 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="ALL">Todos los estados</option>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(
                  event.target.value as "ALL" | OperationType
                )
              }
              className="h-10 rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="ALL">Todos los tipos</option>
              {operationTypeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center">
          <ClipboardCheck className="mx-auto h-9 w-9 text-slate-400" />

          <h2 className="mt-4 text-base font-semibold text-slate-900">
            {operations.length === 0
              ? "Todavía no hay operaciones"
              : "No encontramos operaciones con esos criterios"}
          </h2>

          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {operations.length === 0
              ? "Creá una operación manualmente o a partir de un presupuesto aceptado para empezar a planificar la ejecución."
              : "Probá con otra búsqueda o limpiá los filtros para volver a ver todas las operaciones."}
          </p>

          {operations.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setCreateOpen(true);
              }}
              className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900"
            >
              <Plus className="h-4 w-4" />
              Nueva operación
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setTypeFilter("ALL");
              }}
              className="mt-5 h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map(
            (operation) => (
              <div
                key={operation.id}
                role="link"
                tabIndex={0}
                onClick={() =>
                  router.push(`/dashboard/operations/${operation.id}`)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    router.push(`/dashboard/operations/${operation.id}`);
                  }
                }}
                className="group cursor-pointer rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-emerald-600/10"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-semibold text-slate-950">
                        {
                          operation.name
                        }
                      </h2>

                      <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {
                          typeLabels[
                            operation
                              .type
                          ]
                        }
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <OperationStatusBadge status={operation.status} />

                      <span className="text-sm text-slate-500">
                        {operation.origin === "QUOTE"
                          ? "Desde presupuesto"
                          : "Manual"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {operation.status === "DRAFT" && operation.confirmedAt === null ? (
                      <button
                        type="button"
                        title="Eliminar borrador"
                        onClick={(event) => {
                          event.stopPropagation();
                          setDeleteError(null);
                          setDeleteTarget(operation);
                        }}
                        onKeyDown={(event) => event.stopPropagation()}
                        disabled={deletingId === operation.id}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 size={17} />
                      </button>
                    ) : null}

                    <span className="text-sm font-medium text-emerald-800 opacity-0 transition group-hover:opacity-100">
                      Abrir
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <UserRound className="h-4 w-4 text-slate-400" />

                    <span>
                      {operation
                        .client
                        ?.name ??
                        "Sin cliente"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-slate-400" />

                    <span>
                      {formatDate(
                        operation.startsAt
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-slate-400" />

                    <span className="truncate">
                      {operation.location ??
                        "Sin ubicación"}
                    </span>
                  </div>

                  <div className="text-slate-500">
                    {formatCount(operation._count.items, "ítem", "ítems")} ·{" "}
                    {formatCount(operation._count.groups, "grupo", "grupos")}
                  </div>
                </div>

                {operation.quote ? (
                  <Link
                    href={`/dashboard/quotes/${operation.quote.id}`}
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                    className="mt-4 block rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-900 transition hover:bg-emerald-100"
                    title="Abrir presupuesto de origen"
                  >
                    Presupuesto: {operation.quote.title}
                  </Link>
                ) : null}
              </div>
            )
          )}
        </div>
      )}

      <DeleteConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar operación"
        description={deleteTarget ? `Esta acción eliminará definitivamente el borrador “${deleteTarget.name}”. No se puede deshacer.` : ""}
        pending={deletingId !== null}
        error={deleteError}
        onClose={() => { if (!deletingId) { setDeleteTarget(null); setDeleteError(null); } }}
        onConfirm={handleDeleteOperation}
      />

      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={handleCreateBackdropMouseDown}>
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="border-b border-neutral-200 px-6 py-5">
              <h2 className="text-lg font-semibold text-slate-950">
                Nueva operación
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Creala manualmente o
                a partir de un
                presupuesto aceptado.
              </p>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-neutral-100 p-1">
                <button
                  type="button"
                  onClick={() =>
                    setMode(
                      "MANUAL"
                    )
                  }
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                    mode ===
                    "MANUAL"
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-500"
                  }`}
                >
                  Manual
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setMode(
                      "QUOTE"
                    )
                  }
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                    mode ===
                    "QUOTE"
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-500"
                  }`}
                >
                  Desde presupuesto
                </button>
              </div>

              {mode ===
              "QUOTE" ? (
                <Field
                  label="Presupuesto"
                  required
                >
                  <select
                    value={
                      quoteId
                    }
                    onChange={(
                      event
                    ) => {
                      const value =
                        event
                          .target
                          .value;

                      setQuoteId(
                        value
                      );

                      const quote =
                        acceptedQuotes.find(
                          (
                            item
                          ) =>
                            item.id ===
                            value
                        );

                      if (
                        quote
                      ) {
                        setClientId(
                          quote
                            .client
                            .id
                        );

                        if (
                          !name.trim()
                        ) {
                          setName(
                            quote.title
                          );
                        }
                      }
                    }}
                    className={inputClass}
                  >
                    <option value="">
                      Seleccionar presupuesto
                    </option>

                    {acceptedQuotes.map(
                      (
                        quote
                      ) => (
                        <option
                          key={
                            quote.id
                          }
                          value={
                            quote.id
                          }
                        >
                          {
                            quote.title
                          }{" "}
                          —{" "}
                          {
                            quote
                              .client
                              .name
                          }
                        </option>
                      )
                    )}
                  </select>

                  {acceptedQuotes.length ===
                  0 ? (
                    <p className="mt-2 text-xs text-amber-700">
                      No hay
                      presupuestos
                      aceptados
                      disponibles.
                    </p>
                  ) : null}
                </Field>
              ) : null}

              <Field
                label={
                  mode ===
                  "QUOTE"
                    ? "Nombre de la operación"
                    : "Nombre"
                }
                required={
                  mode ===
                  "MANUAL"
                }
              >
                <input
                  value={name}
                  onChange={(
                    event
                  ) =>
                    setName(
                      event
                        .target
                        .value
                    )
                  }
                  placeholder={
                    mode ===
                    "QUOTE"
                      ? "Si lo dejás vacío se usará el título del presupuesto"
                      : "Ej: Venta mostrador, Evento Empresa ABC..."
                  }
                  className={inputClass}
                />
              </Field>

              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label="Tipo"
                  required
                >
                  <select
                    value={type}
                    onChange={(
                      event
                    ) =>
                      setType(
                        event
                          .target
                          .value as OperationType
                      )
                    }
                    className={inputClass}
                  >
                    {operationTypeOptions.map(
                      (
                        option
                      ) => (
                        <option
                          key={
                            option.value
                          }
                          value={
                            option.value
                          }
                        >
                          {
                            option.label
                          }
                        </option>
                      )
                    )}
                  </select>
                </Field>

                {mode ===
                "MANUAL" ? (
                  <Field label="Cliente">
                    <select
                      value={
                        clientId
                      }
                      onChange={(
                        event
                      ) =>
                        setClientId(
                          event
                            .target
                            .value
                        )
                      }
                      className={inputClass}
                    >
                      <option value="">
                        Sin cliente
                      </option>

                      {clients.map(
                        (
                          client
                        ) => (
                          <option
                            key={
                              client.id
                            }
                            value={
                              client.id
                            }
                          >
                            {
                              client.name
                            }
                          </option>
                        )
                      )}
                    </select>
                  </Field>
                ) : null}
              </div>

              {mode ===
              "MANUAL" ? (
                <Field label="Descripción">
                  <textarea
                    value={
                      description
                    }
                    onChange={(
                      event
                    ) =>
                      setDescription(
                        event
                          .target
                          .value
                      )
                    }
                    rows={3}
                    className={textareaClass}
                  />
                </Field>
              ) : null}

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Inicio">
                  <input
                    type="datetime-local"
                    value={
                      startsAt
                    }
                    onChange={(
                      event
                    ) =>
                      setStartsAt(
                        event
                          .target
                          .value
                      )
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Fin">
                  <input
                    type="datetime-local"
                    value={
                      endsAt
                    }
                    onChange={(
                      event
                    ) =>
                      setEndsAt(
                        event
                          .target
                          .value
                      )
                    }
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Entrega planificada">
                  <input
                    type="datetime-local"
                    value={deliveryAt}
                    onChange={(event) => setDeliveryAt(event.target.value)}
                    className={inputClass}
                  />
                </Field>

                <Field label="Retiro planificado">
                  <input
                    type="datetime-local"
                    value={pickupAt}
                    onChange={(event) => setPickupAt(event.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Responsable">
                <input
                  value={responsibleName}
                  onChange={(event) => setResponsibleName(event.target.value)}
                  placeholder="Responsable operativo"
                  className={inputClass}
                />
              </Field>

              <Field label="Ubicación">
                <input
                  value={
                    location
                  }
                  onChange={(
                    event
                  ) =>
                    setLocation(
                      event
                        .target
                        .value
                    )
                  }
                  placeholder="Dirección, salón, sucursal..."
                  className={inputClass}
                />
              </Field>

              <Field label="Notas internas">
                <textarea
                  value={
                    internalNotes
                  }
                  onChange={(
                    event
                  ) =>
                    setInternalNotes(
                      event
                        .target
                        .value
                    )
                  }
                  rows={3}
                  className={textareaClass}
                />
              </Field>

              {error ? (
                <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 justify-end gap-3 border-t border-neutral-200 bg-white px-6 py-4">
              <button
                type="button"
                disabled={pending}
                onClick={
                  handleCloseModal
                }
                className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={
                  pending ||
                  (mode ===
                    "QUOTE" &&
                    acceptedQuotes.length ===
                      0)
                }
                onClick={
                  handleCreate
                }
                className="h-10 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending
                  ? "Creando..."
                  : "Crear operación"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function OperationStatusBadge({
  status,
}: {
  status: OperationStatus;
}) {
  const classes: Record<OperationStatus, string> = {
    DRAFT: "bg-neutral-100 text-slate-700",
    PLANNED: "bg-sky-50 text-sky-700",
    IN_PREPARATION: "bg-amber-50 text-amber-800",
    IN_PROGRESS: "bg-indigo-50 text-indigo-700",
    COMPLETED: "bg-emerald-50 text-emerald-700",
    CANCELLED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${classes[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

function formatCount(
  value: number,
  singular: string,
  plural: string
) {
  return `${value} ${value === 1 ? singular : plural}`;
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children:
    React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}

        {required ? (
          <span className="text-red-500">
            {" "}
            *
          </span>
        ) : null}
      </span>

      {children}
    </label>
  );
}

function formatDate(
  value:
    | Date
    | string
    | null
) {
  if (!value) {
    return "Sin fecha";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "Sin fecha";
  }

  return new Intl.DateTimeFormat(
    "es-AR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  ).format(date);
}

const inputClass =
  "h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100";

const textareaClass =
  "w-full resize-none rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100";