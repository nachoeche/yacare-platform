"use client";

import {
  ArrowLeft,
  Boxes,
  Copy,
  History,
  Edit3,
  Eye,
  Package,
  Plus,
  Search,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";

import Link from "next/link";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import { EditQuoteDialog } from "./edit-quote-dialog";
import { EditQuoteItemDialog } from "./edit-quote-item-dialog";
import { QuoteVersionHistoryDialog } from "./quote-version-history-dialog";

import type {
  QuoteBuilderOptions,
  QuoteDetailView,
  QuoteGroupView,
  QuoteItemView,
  QuoteStatusValue,
} from "./types";

type Props = {
  companyName: string;
  quote: QuoteDetailView;
  options: QuoteBuilderOptions;
};

type AddTab =
  | "PACKS"
  | "CATALOG"
  | "RESOURCES";

export function QuoteBuilderClient({
  companyName,
  quote,
  options,
}: Props) {
  const router = useRouter();

  const [activeTab, setActiveTab] =
    useState<AddTab>("PACKS");

  const [search, setSearch] =
    useState("");

  const [pendingKey, setPendingKey] =
    useState<string | null>(null);

  const [message, setMessage] =
    useState<{
      type: "success" | "error";
      text: string;
    } | null>(null);

    const [finalPrice, setFinalPrice] =
        useState(
            String(
            quote.finalPrice ??
                quote.totals.basePrice
            )
        );

        useEffect(() => {
        setFinalPrice(
            String(
            quote.finalPrice ??
                quote.totals.basePrice
            )
        );
        }, [
        quote.finalPrice,
        quote.totals.basePrice,
        ]);

  const [editQuoteOpen, setEditQuoteOpen] =
    useState(false);

  const [versionHistoryOpen, setVersionHistoryOpen] =
    useState(false);

  const isFrozen = Boolean(quote.frozenAt);

  const [selectedItem, setSelectedItem] =
    useState<QuoteItemView | null>(null);

  const rootGroups = useMemo(
    () =>
      quote.groups.filter(
        (group) =>
          group.parentGroupId === null
      ),
    [quote.groups]
  );

  const rootItems = useMemo(
    () =>
      quote.items.filter(
        (item) =>
          item.groupId === null
      ),
    [quote.items]
  );

  const filteredPacks =
    useMemo(() => {
      const normalized =
        search
          .trim()
          .toLowerCase();

      const packs =
        options.packs ?? [];

      if (!normalized) {
        return packs;
      }

      return packs.filter(
        (pack) =>
          pack.name
            .toLowerCase()
            .includes(normalized) ||
          pack.description
            ?.toLowerCase()
            .includes(normalized)
      );
    }, [
      options.packs,
      search,
    ]);

  const filteredCatalog =
    useMemo(() => {
      const normalized =
        search
          .trim()
          .toLowerCase();

      const catalogItems =
        options.catalogItems ?? [];

      if (!normalized) {
        return catalogItems;
      }

      return catalogItems.filter(
        (item) =>
          item.name
            .toLowerCase()
            .includes(normalized) ||
          item.description
            ?.toLowerCase()
            .includes(normalized)
      );
    }, [
      options.catalogItems,
      search,
    ]);

  const filteredResources =
    useMemo(() => {
      const normalized =
        search
          .trim()
          .toLowerCase();

      const resources =
        options.resources ?? [];

      if (!normalized) {
        return resources;
      }

      return resources.filter(
        (resource) =>
          resource.name
            .toLowerCase()
            .includes(normalized) ||
          resource.description
            ?.toLowerCase()
            .includes(normalized) ||
          resource.type
            ?.toLowerCase()
            .includes(normalized)
      );
    }, [
      options.resources,
      search,
    ]);

  async function runMutation(
    key: string,
    action: () => Promise<Response>,
    successMessage: string
  ) {
    setPendingKey(key);
    setMessage(null);

    try {
      const response =
        await action();

      const data =
        await response.json();

      if (!response.ok) {
        setMessage({
          type: "error",
          text:
            data.error ??
            "No se pudo realizar la operación.",
        });

        return;
      }

      setMessage({
        type: "success",
        text: successMessage,
      });

      router.refresh();
    } catch {
      setMessage({
        type: "error",
        text:
          "Ocurrió un error inesperado.",
      });
    } finally {
      setPendingKey(null);
    }
  }

  async function handleAddPack(
    packId: string
  ) {
    await runMutation(
      `add-pack-${packId}`,
      () =>
        fetch(
          `/api/quotes/${quote.id}/packs`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              packId,
              quantity: 1,
            }),
          }
        ),
      "Pack agregado al presupuesto."
    );
  }

  async function handleAddCatalogItem(
    catalogItemId: string
  ) {
    await runMutation(
      `add-catalog-${catalogItemId}`,
      () =>
        fetch(
          `/api/quotes/${quote.id}/items`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              catalogItemId,
              quantity: 1,
            }),
          }
        ),
      "Ítem agregado al presupuesto."
    );
  }

  async function handleAddResource(
    resourceId: string
  ) {
    await runMutation(
      `add-resource-${resourceId}`,
      () =>
        fetch(
          `/api/quotes/${quote.id}/items`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              resourceId,
              quantity: 1,
            }),
          }
        ),
      "Recurso agregado al presupuesto."
    );
  }

  async function handleDeleteItem(
    item: QuoteItemView
  ) {
    const confirmed =
      window.confirm(
        `¿Eliminar "${item.name}" del presupuesto?`
      );

    if (!confirmed) {
      return;
    }

    await runMutation(
      `delete-item-${item.id}`,
      () =>
        fetch(
          `/api/quotes/${quote.id}/items/${item.id}`,
          {
            method: "DELETE",
          }
        ),
      "Ítem eliminado."
    );
  }

  async function handleDeleteGroup(
    group: QuoteGroupView
  ) {
    const confirmed =
      window.confirm(
        `¿Eliminar "${group.name}" y todo su contenido del presupuesto?`
      );

    if (!confirmed) {
      return;
    }

    await runMutation(
      `delete-group-${group.id}`,
      () =>
        fetch(
          `/api/quotes/${quote.id}/groups/${group.id}`,
          {
            method: "DELETE",
          }
        ),
      "Pack eliminado del presupuesto."
    );
  }

  async function handleUpdateGroupQuantity(
    group: QuoteGroupView,
    quantity: number
  ) {
    if (
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      return;
    }

    if (
      quantity === group.quantity
    ) {
      return;
    }

    await runMutation(
      `group-${group.id}`,
      () =>
        fetch(
          `/api/quotes/${quote.id}/groups/${group.id}`,
          {
            method: "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              quantity,
              position:
                group.position,
            }),
          }
        ),
      "Cantidad actualizada."
    );
  }

  async function handleUpdateItemQuantity(
    item: QuoteItemView,
    quantity: number
  ) {
    if (
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      return;
    }

    if (
      quantity === item.quantity
    ) {
      return;
    }

    await runMutation(
      `item-${item.id}`,
      () =>
        fetch(
          `/api/quotes/${quote.id}/items/${item.id}`,
          {
            method: "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              name:
                item.name,

              description:
                item.description,

              unit:
                item.unit,

              quantity,

              unitCost:
                item.unitCost,

              unitPrice:
                item.unitPrice,
              pricingModeSnapshot: item.pricingModeSnapshot ?? "PER_UNIT",
              pricingMultiplierSnapshot: item.pricingMultiplierSnapshot ?? 1,

              position:
                item.position,
            }),
          }
        ),
      "Cantidad actualizada."
    );
  }

  async function handleDuplicateQuote() {
    setPendingKey("duplicate");
    setMessage(null);
    try {
      const response = await fetch(`/api/quotes/${quote.id}/duplicate`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo duplicar el presupuesto.");
      router.push(`/dashboard/quotes/${data.id}`);
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "No se pudo duplicar el presupuesto." });
    } finally {
      setPendingKey(null);
    }
  }

  async function handleStatusChange(
    status: QuoteStatusValue
  ) {
    await runMutation(
      "status",
      () =>
        fetch(
          `/api/quotes/${quote.id}`,
          {
            method: "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              status,
            }),
          }
        ),
      "Estado actualizado."
    );
  }

async function handleConfirmQuote() {
  const parsed =
    finalPrice.trim() === ""
      ? null
      : Number(finalPrice);

  if (
    parsed !== null &&
    (
      !Number.isFinite(parsed) ||
      parsed < 0
    )
  ) {
    setMessage({
      type: "error",
      text:
        "El precio final debe ser mayor o igual a cero.",
    });

    return;
  }

  setPendingKey("confirm-quote");
  setMessage(null);

  try {
    const response = await fetch(
      `/api/quotes/${quote.id}`,
      {
        method: "PUT",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          clientId:
            quote.client.id,

          title:
            quote.title,

          description:
            quote.description,

          validUntil:
            quote.validUntil,

          currency:
            quote.currency,

          finalPrice:
            parsed,

          internalNotes:
            quote.internalNotes,

          commercialNotes:
            quote.commercialNotes,
        }),
      }
    );

    const data =
      await response.json();

    if (!response.ok) {
      setMessage({
        type: "error",
        text:
          data.error ??
          "No se pudo confirmar el presupuesto.",
      });

      return;
    }

    router.push(
      `/dashboard/quotes/${quote.id}/commercial`
    );
  } catch {
    setMessage({
      type: "error",
      text:
        "Ocurrió un error inesperado al confirmar el presupuesto.",
    });
  } finally {
    setPendingKey(null);
  }
}

  function getChildGroups(
    parentGroupId: string
  ) {
    return quote.groups.filter(
      (group) =>
        group.parentGroupId ===
        parentGroupId
    );
  }

  function getGroupItems(
    groupId: string
  ) {
    return quote.items.filter(
      (item) =>
        item.groupId ===
        groupId
    );
  }

  function renderGroup(
    group: QuoteGroupView,
    level = 0
  ) {
    const childGroups =
      getChildGroups(group.id);

    const groupItems =
      getGroupItems(group.id);

    return (
      <div
        key={group.id}
        className={
          level === 0
            ? "rounded-2xl border border-neutral-200 bg-white"
            : "mt-3 rounded-xl border border-neutral-200 bg-neutral-50/60"
        }
      >
        <div className="flex flex-col gap-3 border-b border-neutral-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Boxes
                size={16}
                className="shrink-0 text-emerald-700"
              />

              <p className="truncate text-sm font-semibold text-slate-900">
                {group.name}
              </p>

              {level > 0 && (
                <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-neutral-500">
                  Subpack
                </span>
              )}
            </div>

            {group.description && (
              <p className="mt-1 text-xs text-neutral-500">
                {
                  group.description
                }
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-500">
              Cant.
            </span>

            <input
              key={`${group.id}-${group.quantity}`}
              type="number"
              min="1"
              step="1"
              defaultValue={
                group.quantity
              }
              disabled={
                pendingKey ===
                `group-${group.id}`
              }
              onBlur={(event) => {
                const quantity =
                  Number(
                    event.target
                      .value
                  );

                void handleUpdateGroupQuantity(
                  group,
                  quantity
                );
              }}
              className="h-9 w-20 rounded-lg border border-neutral-300 bg-white px-2 text-center text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100 disabled:bg-neutral-50 disabled:text-neutral-400"
            />

            <button
              type="button"
              title="Eliminar pack"
              disabled={
                pendingKey ===
                `delete-group-${group.id}`
              }
              onClick={() =>
                void handleDeleteGroup(
                  group
                )
              }
              className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        <div className="space-y-2 p-3">
          {groupItems.map(
            (item) =>
              renderItem(item)
          )}

          {childGroups.map(
            (childGroup) =>
              renderGroup(
                childGroup,
                level + 1
              )
          )}

          {groupItems.length ===
            0 &&
            childGroups.length ===
              0 && (
              <p className="px-2 py-3 text-sm text-neutral-400">
                Este grupo no tiene componentes.
              </p>
            )}
        </div>
      </div>
    );
  }

  function renderItem(
    item: QuoteItemView
  ) {
    return (
      <div
        key={item.id}
        className="flex flex-col gap-3 rounded-xl border border-neutral-100 bg-white px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ComponentIcon
              type={item.type}
            />

            <p className="truncate text-sm font-medium text-slate-800">
              {item.name}
            </p>

            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-500">
              {getItemTypeLabel(
                item.type
              )}
            </span>
          </div>

          <p className="mt-1 text-xs text-neutral-500">
            Venta{" "}
            {formatCurrency(
              item.unitPrice,
              quote.currency
            )}{" "}
            · Costo{" "}
            {formatCurrency(
              item.unitCost,
              quote.currency
            )}
            {item.unit
              ? ` · ${item.unit}`
              : ""}
            {item.pricingModeSnapshot === "PER_DAY" ? ` · ${item.pricingMultiplierSnapshot ?? 1} día(s)` : ""}
            {item.priceListNameSnapshot ? ` · ${item.priceListNameSnapshot}${item.pricePeriodNameSnapshot ? ` / ${item.pricePeriodNameSnapshot}` : ""}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-500">
            Cant.
          </span>

          <input
            key={`${item.id}-${item.quantity}`}
            type="number"
            min="0.001"
            step="1"
            defaultValue={
              item.quantity
            }
            disabled={
              pendingKey ===
              `item-${item.id}`
            }
            onBlur={(event) => {
              const quantity =
                Number(
                  event.target
                    .value
                );

              void handleUpdateItemQuantity(
                item,
                quantity
              );
            }}
            className="h-9 w-20 rounded-lg border border-neutral-300 bg-white px-2 text-center text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100 disabled:bg-neutral-50 disabled:text-neutral-400"
          />

          <button
            type="button"
            title="Editar ítem"
            onClick={() =>
              setSelectedItem(item)
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-slate-800"
          >
            <Edit3 size={16} />
          </button>

          <button
            type="button"
            title="Eliminar ítem"
            disabled={
              pendingKey ===
              `delete-item-${item.id}`
            }
            onClick={() =>
              void handleDeleteItem(
                item
              )
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/quotes"
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 transition hover:text-emerald-800"
        >
          <ArrowLeft size={16} />
          Volver a presupuestos
        </Link>
      </div>

      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">
            {companyName}
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            {quote.title}
          </h1>

          {quote.description && (
            <p className="mt-2 max-w-3xl text-sm leading-6 text-neutral-500">
              {quote.description}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-neutral-500">
            <span>
              Cliente:{" "}
              <strong className="font-medium text-slate-700">
                {
                  quote.client
                    .name
                }
              </strong>
            </span>

            {quote.validUntil && (
              <span>
                Válido hasta:{" "}
                <strong className="font-medium text-slate-700">
                  {formatDate(
                    quote.validUntil
                  )}
                </strong>
              </span>
            )}
          </div>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row xl:w-auto">
          <button
            type="button"
            onClick={() => setVersionHistoryOpen(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
          >
            <History size={16} />
            Versiones
          </button>
          <button
            type="button"
            disabled={pendingKey === "duplicate"}
            onClick={() => void handleDuplicateQuote()}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50 disabled:opacity-50"
          >
            <Copy size={16} />
            {pendingKey === "duplicate" ? "Duplicando..." : "Duplicar"}
          </button>
          <button
            type="button"
            disabled={isFrozen}
            onClick={() =>
              setEditQuoteOpen(true)
            }
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Edit3 size={16} />
            Editar datos
          </button>
          <Link
            href={`/dashboard/quotes/${quote.id}/commercial`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
            >
            <Eye size={16} />
            Vista comercial
          </Link>
          <div className="w-full sm:w-52">
            <select
              value={quote.status}
              disabled={
                pendingKey ===
                "status"
              }
              onChange={(event) =>
                void handleStatusChange(
                  event.target
                    .value as QuoteStatusValue
                )
              }
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm font-medium text-slate-700 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="DRAFT" disabled={isFrozen}>
                Borrador
              </option>

              <option value="SENT">
                Enviado
              </option>

              <option value="ACCEPTED">
                Aceptado
              </option>

              <option value="REJECTED">
                Rechazado
              </option>

              <option value="CANCELLED">
                Cancelado
              </option>
            </select>
          </div>
        </div>
      </div>

      {isFrozen && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Este presupuesto está congelado comercialmente. Precios, costos y composición ya no pueden modificarse. Duplicalo para crear una nueva propuesta editable.
        </div>
      )}

      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            message.type ===
            "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className={`space-y-4 ${isFrozen ? "pointer-events-none opacity-75" : ""}`}>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Composición
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Personalizá los componentes de esta propuesta sin modificar los maestros.
            </p>
          </div>

          {rootGroups.length ===
            0 &&
          rootItems.length ===
            0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
              <Package
                size={30}
                className="mx-auto text-neutral-300"
              />

              <p className="mt-4 font-medium text-slate-800">
                El presupuesto está vacío
              </p>

              <p className="mt-2 text-sm text-neutral-500">
                Agregá un Pack, producto, servicio o recurso desde el panel.
              </p>
            </div>
          ) : (
            <>
              {rootGroups.map(
                (group) =>
                  renderGroup(
                    group
                  )
              )}

              {rootItems.length >
                0 && (
                <div className="rounded-2xl border border-neutral-200 bg-white">
                  <div className="border-b border-neutral-100 px-4 py-4">
                    <p className="text-sm font-semibold text-slate-900">
                      Ítems individuales
                    </p>
                  </div>

                  <div className="space-y-2 p-3">
                    {rootItems.map(
                      (item) =>
                        renderItem(
                          item
                        )
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-5">
          {isFrozen ? (
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-sm text-neutral-600">
              La composición está congelada. Usá <strong>Duplicar</strong> para trabajar sobre una nueva propuesta.
            </div>
          ) : (
          <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="border-b border-neutral-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">
                Agregar contenido
              </h2>
            </div>

            <div className="border-b border-neutral-200 p-3">
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-100 p-1">
                <TabButton
                  active={
                    activeTab ===
                    "PACKS"
                  }
                  onClick={() =>
                    setActiveTab(
                      "PACKS"
                    )
                  }
                >
                  Packs
                </TabButton>

                <TabButton
                  active={
                    activeTab ===
                    "CATALOG"
                  }
                  onClick={() =>
                    setActiveTab(
                      "CATALOG"
                    )
                  }
                >
                  Catálogo
                </TabButton>

                <TabButton
                  active={
                    activeTab ===
                    "RESOURCES"
                  }
                  onClick={() =>
                    setActiveTab(
                      "RESOURCES"
                    )
                  }
                >
                  Recursos
                </TabButton>
              </div>

              <div className="relative mt-3">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target
                        .value
                    )
                  }
                  placeholder="Buscar..."
                  className="h-10 w-full rounded-xl border border-neutral-300 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div className="max-h-[430px] space-y-2 overflow-y-auto p-3">
              {activeTab ===
                "PACKS" &&
                filteredPacks.map(
                  (pack) => (
                    <OptionRow
                      key={pack.id}
                      title={
                        pack.name
                      }
                      description={
                        pack.description
                      }
                      pending={
                        pendingKey ===
                        `add-pack-${pack.id}`
                      }
                      onAdd={() =>
                        void handleAddPack(
                          pack.id
                        )
                      }
                    />
                  )
                )}

              {activeTab ===
                "CATALOG" &&
                filteredCatalog.map(
                  (item) => (
                    <OptionRow
                      key={item.id}
                      title={
                        item.name
                      }
                      description={`${getItemTypeLabel(
                        item.type
                      )} · Venta ${
                        item.price ===
                        null
                          ? "Sin precio"
                          : formatCurrency(
                              Number(
                                item.price
                              ),
                              quote.currency
                            )
                      } · Costo ${
                        item.cost ===
                        null
                          ? "Sin costo"
                          : formatCurrency(
                              Number(
                                item.cost
                              ),
                              quote.currency
                            )
                      }`}
                      pending={
                        pendingKey ===
                        `add-catalog-${item.id}`
                      }
                      onAdd={() =>
                        void handleAddCatalogItem(
                          item.id
                        )
                      }
                    />
                  )
                )}

              {activeTab ===
                "RESOURCES" &&
                filteredResources.map(
                  (resource) => (
                    <OptionRow
                      key={
                        resource.id
                      }
                      title={
                        resource.name
                      }
                      description={`${
                        resource.type ??
                        "Recurso"
                      } · Venta ${
                        resource.price ===
                        null
                          ? "Sin precio"
                          : formatCurrency(
                              Number(
                                resource.price
                              ),
                              quote.currency
                            )
                      } · Costo ${
                        resource.cost ===
                        null
                          ? "Sin costo"
                          : formatCurrency(
                              Number(
                                resource.cost
                              ),
                              quote.currency
                            )
                      }`}
                      pending={
                        pendingKey ===
                        `add-resource-${resource.id}`
                      }
                      onAdd={() =>
                        void handleAddResource(
                          resource.id
                        )
                      }
                    />
                  )
                )}
            </div>
          </div>
          )}

          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900">
              Resumen económico
            </h2>

            <div className="mt-5 space-y-3">
              <SummaryRow
                label="Costo estimado"
                value={formatCurrency(
                  quote.totals.cost,
                  quote.currency
                )}
              />

              <SummaryRow
                label="Precio base"
                value={formatCurrency(
                  quote.totals
                    .basePrice,
                  quote.currency
                )}
              />

              <div className="border-t border-neutral-200 pt-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Precio final
                </label>

                <div className="space-y-3">
                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={finalPrice}
                        disabled={isFrozen}
                        onChange={(event) =>
                            setFinalPrice(
                            event.target.value
                            )
                        }
                        className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
                    />

                    <p className="text-xs text-neutral-400">
                        Se completa inicialmente con el precio base. Podés modificarlo para definir el precio final de la propuesta.
                    </p>

                    <button
                        type="button"
                        disabled={
                        isFrozen ||
                        pendingKey ===
                        "confirm-quote"
                        }
                        onClick={() =>
                        void handleConfirmQuote()
                        }
                        className="h-11 w-full rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {pendingKey === "confirm-quote"
                        ? "Confirmando..."
                        : "Confirmar presupuesto"}
                    </button>
                    </div>
              </div>

              <div className="border-t border-neutral-200 pt-4">
                <SummaryRow
                  label="Precio final actual"
                  value={formatCurrency(
                    quote.totals
                      .finalPrice,
                    quote.currency
                  )}
                  strong
                />

                <SummaryRow
                  label="Ganancia estimada"
                  value={formatCurrency(
                    quote.totals
                      .profit,
                    quote.currency
                  )}
                />

                <SummaryRow
                  label="Margen"
                  value={`${formatNumber(
                    quote.totals
                      .marginPercentage
                  )}%`}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <Users
                size={17}
                className="text-emerald-700"
              />

              <h2 className="font-semibold text-slate-900">
                Cliente
              </h2>
            </div>

            <p className="mt-4 text-sm font-medium text-slate-800">
              {quote.client.name}
            </p>

            {quote.client
              .legalName && (
              <p className="mt-1 text-sm text-neutral-500">
                {
                  quote.client
                    .legalName
                }
              </p>
            )}

            {quote.client.email && (
              <p className="mt-3 text-xs text-neutral-500">
                {
                  quote.client
                    .email
                }
              </p>
            )}

            {quote.client.phone && (
              <p className="mt-1 text-xs text-neutral-500">
                {
                  quote.client
                    .phone
                }
              </p>
            )}

            {(quote.client.address ||
              quote.client.city) && (
              <p className="mt-1 text-xs text-neutral-500">
                {[
                  quote.client.address,
                  quote.client.city,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
          </div>
        </div>
      </div>

      <QuoteVersionHistoryDialog
        open={versionHistoryOpen}
        onClose={() => setVersionHistoryOpen(false)}
        quote={quote}
      />

      <EditQuoteDialog
        open={editQuoteOpen}
        quote={quote}
        options={options}
        onClose={() =>
          setEditQuoteOpen(false)
        }
      />

      <EditQuoteItemDialog
        open={
          selectedItem !== null
        }
        quote={quote}
        item={selectedItem}
        onClose={() =>
          setSelectedItem(null)
        }
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-2 py-2 text-xs font-medium transition ${
        active
          ? "bg-white text-slate-900 shadow-sm"
          : "text-neutral-500 hover:text-slate-800"
      }`}
    >
      {children}
    </button>
  );
}

function OptionRow({
  title,
  description,
  pending,
  onAdd,
}: {
  title: string;
  description?: string | null;
  pending: boolean;
  onAdd: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 p-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-800">
          {title}
        </p>

        {description && (
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-neutral-500">
            {description}
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={pending}
        onClick={onAdd}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-neutral-500">
        {label}
      </span>

      <span
        className={
          strong
            ? "font-semibold text-slate-900"
            : "font-medium text-slate-700"
        }
      >
        {value}
      </span>
    </div>
  );
}

function ComponentIcon({
  type,
}: {
  type:
    | "PRODUCT"
    | "SERVICE"
    | "RESOURCE";
}) {
  if (type === "RESOURCE") {
    return (
      <Wrench
        size={15}
        className="shrink-0 text-amber-600"
      />
    );
  }

  return (
    <Package
      size={15}
      className="shrink-0 text-emerald-700"
    />
  );
}

function getItemTypeLabel(
  type:
    | "PRODUCT"
    | "SERVICE"
    | "RESOURCE"
) {
  switch (type) {
    case "PRODUCT":
      return "Producto";

    case "SERVICE":
      return "Servicio";

    case "RESOURCE":
      return "Recurso";
  }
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

function formatNumber(
  value: number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits: 1,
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
      month: "2-digit",
      year: "numeric",
    }
  ).format(new Date(value));
}