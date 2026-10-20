"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import {
  FormEvent,
  useMemo,
  useState,
} from "react";

import {
  Boxes,
  Package,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";

import {
  useRouter,
} from "next/navigation";

import type {
  PackBuilderOptions,
} from "./types";

type Props = {
  open: boolean;
  options: PackBuilderOptions;
  onClose: () => void;
};

type SelectedCatalogItem = {
  catalogItemId: string;
  quantity: number;
};

type SelectedResource = {
  resourceId: string;
  quantity: number;
};

type SelectedChildPack = {
  childPackId: string;
  quantity: number;
};

type BuilderSection =
  | "catalog"
  | "resources"
  | "packs";

const inputClass =
  "h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

export function CreatePackDialog({
  open,
  options,
  onClose,
}: Props) {
  const router = useRouter();

  const [name, setName] =
    useState("");

  const [
    description,
    setDescription,
  ] = useState("");

  const [
    activeSection,
    setActiveSection,
  ] =
    useState<BuilderSection>(
      "catalog"
    );

  const [search, setSearch] =
    useState("");

  const [
    catalogItems,
    setCatalogItems,
  ] = useState<
    SelectedCatalogItem[]
  >([]);

  const [
    resources,
    setResources,
  ] = useState<
    SelectedResource[]
  >([]);

  const [
    childPacks,
    setChildPacks,
  ] = useState<
    SelectedChildPack[]
  >([]);

  const [error, setError] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const normalizedSearch =
    search
      .trim()
      .toLowerCase();

  const filteredCatalogItems =
    useMemo(() => {
      return options.catalogItems.filter(
        (item) =>
          !normalizedSearch ||
          item.name
            .toLowerCase()
            .includes(
              normalizedSearch
            )
      );
    }, [
      options.catalogItems,
      normalizedSearch,
    ]);

  const filteredResources =
    useMemo(() => {
      return options.resources.filter(
        (resource) =>
          !normalizedSearch ||
          [
            resource.name,
            resource.type,
          ].some((value) =>
            value
              ?.toLowerCase()
              .includes(
                normalizedSearch
              )
          )
      );
    }, [
      options.resources,
      normalizedSearch,
    ]);

  const filteredPacks =
    useMemo(() => {
      return options.packs.filter(
        (pack) =>
          !normalizedSearch ||
          [
            pack.name,
            pack.description,
          ].some((value) =>
            value
              ?.toLowerCase()
              .includes(
                normalizedSearch
              )
          )
      );
    }, [
      options.packs,
      normalizedSearch,
    ]);

  const catalogCost =
    catalogItems.reduce(
      (total, selected) => {
        const item =
          options.catalogItems.find(
            (option) =>
              option.id ===
              selected.catalogItemId
          );

        if (!item) {
          return total;
        }

        return (
          total +
          Number(
            item.cost ?? 0
          ) *
            selected.quantity
        );
      },
      0
    );

  const catalogPrice =
    catalogItems.reduce(
      (total, selected) => {
        const item =
          options.catalogItems.find(
            (option) =>
              option.id ===
              selected.catalogItemId
          );

        if (!item) {
          return total;
        }

        return (
          total +
          Number(
            item.price ?? 0
          ) *
            selected.quantity
        );
      },
      0
    );

  const resourcesCost =
    resources.reduce(
      (total, selected) => {
        const resource =
          options.resources.find(
            (option) =>
              option.id ===
              selected.resourceId
          );

        if (!resource) {
          return total;
        }

        return (
          total +
          Number(
            resource.cost ?? 0
          ) *
            selected.quantity
        );
      },
      0
    );

  const resourcesPrice =
    resources.reduce(
      (total, selected) => {
        const resource =
          options.resources.find(
            (option) =>
              option.id ===
              selected.resourceId
          );

        if (!resource) {
          return total;
        }

        return (
          total +
          Number(
            resource.price ?? 0
          ) *
            selected.quantity
        );
      },
      0
    );

  const childPacksCost =
    childPacks.reduce(
      (total, selected) => {
        const pack =
          options.packs.find(
            (option) =>
              option.id ===
              selected.childPackId
          );

        if (!pack) {
          return total;
        }

        return (
          total +
          pack.calculatedCost *
            selected.quantity
        );
      },
      0
    );

  const childPacksPrice =
    childPacks.reduce(
      (total, selected) => {
        const pack =
          options.packs.find(
            (option) =>
              option.id ===
              selected.childPackId
          );

        if (!pack) {
          return total;
        }

        return (
          total +
          pack.calculatedPrice *
            selected.quantity
        );
      },
      0
    );

  const totalCost =
    catalogCost +
    resourcesCost +
    childPacksCost;

  const totalPrice =
    catalogPrice +
    resourcesPrice +
    childPacksPrice;

  const totalProfit =
    totalPrice -
    totalCost;

  const marginPercentage =
    totalPrice > 0
      ? (totalProfit /
          totalPrice) *
        100
      : 0;

  const totalComponents =
    catalogItems.length +
    resources.length +
    childPacks.length;

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: handleClose,
    disabled: saving,
  });

  if (!open) {
    return null;
  }

  function resetForm() {
    setName("");
    setDescription("");
    setActiveSection(
      "catalog"
    );
    setSearch("");
    setCatalogItems([]);
    setResources([]);
    setChildPacks([]);
    setError("");
  }

  function handleClose() {
    if (saving) {
      return;
    }

    resetForm();
    onClose();
  }

  function addCatalogItem(
    catalogItemId: string
  ) {
    setCatalogItems(
      (current) => {
        const exists =
          current.some(
            (item) =>
              item.catalogItemId ===
              catalogItemId
          );

        if (exists) {
          return current;
        }

        return [
          ...current,
          {
            catalogItemId,
            quantity: 1,
          },
        ];
      }
    );
  }

  function addResource(
    resourceId: string
  ) {
    setResources(
      (current) => {
        const exists =
          current.some(
            (item) =>
              item.resourceId ===
              resourceId
          );

        if (exists) {
          return current;
        }

        return [
          ...current,
          {
            resourceId,
            quantity: 1,
          },
        ];
      }
    );
  }

  function addChildPack(
    childPackId: string
  ) {
    setChildPacks(
      (current) => {
        const exists =
          current.some(
            (item) =>
              item.childPackId ===
              childPackId
          );

        if (exists) {
          return current;
        }

        return [
          ...current,
          {
            childPackId,
            quantity: 1,
          },
        ];
      }
    );
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const normalizedName =
      name.trim();

    if (!normalizedName) {
      setError(
        "El nombre del pack es obligatorio."
      );
      return;
    }

    if (
      totalComponents === 0
    ) {
      setError(
        "Agregá al menos un producto, servicio, recurso o pack."
      );
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response =
        await fetch(
          "/api/packs",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                name:
                  normalizedName,

                description:
                  description.trim(),

                catalogItems,
                resources,
                childPacks,
              }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo crear el pack."
        );

        return;
      }

      resetForm();
      onClose();
      router.refresh();
    } catch {
      setError(
        "Ocurrió un error inesperado al crear el pack."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 md:p-5" onMouseDown={handleBackdropMouseDown}>
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-neutral-100 px-5 py-4 md:px-6">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Nuevo pack
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Combiná productos,
              servicios, recursos y
              otros packs.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X size={19} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="grid min-h-full lg:grid-cols-[1fr_360px]">
            <div className="border-neutral-200 p-5 lg:border-r lg:p-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                    Nombre *
                  </label>

                  <input
                    value={name}
                    onChange={(
                      event
                    ) =>
                      setName(
                        event.target.value
                      )
                    }
                    placeholder="Ej. Barra Fernet 50 personas"
                    className={
                      inputClass
                    }
                    autoFocus
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                    Descripción
                  </label>

                  <input
                    value={
                      description
                    }
                    onChange={(
                      event
                    ) =>
                      setDescription(
                        event.target.value
                      )
                    }
                    placeholder="Descripción breve..."
                    className={
                      inputClass
                    }
                  />
                </div>
              </div>

              <div className="mt-7">
                <div className="flex flex-wrap gap-2">
                  <SectionButton
                    active={
                      activeSection ===
                      "catalog"
                    }
                    icon={
                      <Package
                        size={16}
                      />
                    }
                    label="Productos / Servicios"
                    count={
                      catalogItems.length
                    }
                    onClick={() => {
                      setActiveSection(
                        "catalog"
                      );
                      setSearch("");
                    }}
                  />

                  <SectionButton
                    active={
                      activeSection ===
                      "resources"
                    }
                    icon={
                      <Users
                        size={16}
                      />
                    }
                    label="Recursos"
                    count={
                      resources.length
                    }
                    onClick={() => {
                      setActiveSection(
                        "resources"
                      );
                      setSearch("");
                    }}
                  />

                  <SectionButton
                    active={
                      activeSection ===
                      "packs"
                    }
                    icon={
                      <Boxes
                        size={16}
                      />
                    }
                    label="Otros Packs"
                    count={
                      childPacks.length
                    }
                    onClick={() => {
                      setActiveSection(
                        "packs"
                      );
                      setSearch("");
                    }}
                  />
                </div>

                <div className="relative mt-4">
                  <Search
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
                  />

                  <input
                    value={search}
                    onChange={(
                      event
                    ) =>
                      setSearch(
                        event.target.value
                      )
                    }
                    placeholder={
                      activeSection ===
                      "catalog"
                        ? "Buscar productos o servicios..."
                        : activeSection ===
                            "resources"
                          ? "Buscar recursos..."
                          : "Buscar packs..."
                    }
                    className="h-11 w-full rounded-xl border border-neutral-300 bg-white pl-10 pr-4 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />
                </div>

                <div className="mt-4 max-h-[330px] overflow-y-auto rounded-xl border border-neutral-200">
                  {activeSection ===
                    "catalog" && (
                    <>
                      {filteredCatalogItems.length ===
                      0 ? (
                        <EmptyList />
                      ) : (
                        filteredCatalogItems.map(
                          (item) => {
                            const selected =
                              catalogItems.some(
                                (
                                  selectedItem
                                ) =>
                                  selectedItem.catalogItemId ===
                                  item.id
                              );

                            return (
                              <button
                                key={
                                  item.id
                                }
                                type="button"
                                disabled={
                                  selected
                                }
                                onClick={() =>
                                  addCatalogItem(
                                    item.id
                                  )
                                }
                                className="flex w-full items-center justify-between gap-4 border-b border-neutral-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-neutral-50 disabled:bg-neutral-50"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="truncate text-sm font-medium text-slate-900">
                                      {
                                        item.name
                                      }
                                    </p>

                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        item.type ===
                                        "PRODUCT"
                                          ? "bg-blue-50 text-blue-700"
                                          : "bg-purple-50 text-purple-700"
                                      }`}
                                    >
                                      {item.type ===
                                      "PRODUCT"
                                        ? "Producto"
                                        : "Servicio"}
                                    </span>
                                  </div>

                                  <p className="mt-1 text-xs text-neutral-500">
                                    Venta{" "}
                                    {formatCurrency(
                                      Number(
                                        item.price ??
                                          0
                                      )
                                    )}

                                    {" · "}

                                    Costo{" "}
                                    {formatCurrency(
                                      Number(
                                        item.cost ??
                                          0
                                      )
                                    )}

                                    {item.unit
                                      ? ` / ${item.unit}`
                                      : ""}
                                  </p>
                                </div>

                                {selected ? (
                                  <span className="text-xs font-medium text-emerald-700">
                                    Agregado
                                  </span>
                                ) : (
                                  <Plus
                                    size={
                                      17
                                    }
                                    className="shrink-0 text-neutral-400"
                                  />
                                )}
                              </button>
                            );
                          }
                        )
                      )}
                    </>
                  )}

                  {activeSection ===
                    "resources" && (
                    <>
                      {filteredResources.length ===
                      0 ? (
                        <EmptyList />
                      ) : (
                        filteredResources.map(
                          (
                            resource
                          ) => {
                            const selected =
                              resources.some(
                                (
                                  selectedResource
                                ) =>
                                  selectedResource.resourceId ===
                                  resource.id
                              );

                            return (
                              <button
                                key={
                                  resource.id
                                }
                                type="button"
                                disabled={
                                  selected
                                }
                                onClick={() =>
                                  addResource(
                                    resource.id
                                  )
                                }
                                className="flex w-full items-center justify-between gap-4 border-b border-neutral-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-neutral-50 disabled:bg-neutral-50"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-slate-900">
                                    {
                                      resource.name
                                    }
                                  </p>

                                  <p className="mt-1 text-xs text-neutral-500">
                                    {resource.type ??
                                      "Recurso"}

                                    {" · Venta "}

                                    {formatCurrency(
                                      Number(
                                        resource.price ??
                                          0
                                      )
                                    )}

                                    {" · Costo "}

                                    {formatCurrency(
                                      Number(
                                        resource.cost ??
                                          0
                                      )
                                    )}

                                    {resource.unit
                                      ? ` / ${resource.unit}`
                                      : ""}
                                  </p>
                                </div>

                                {selected ? (
                                  <span className="text-xs font-medium text-emerald-700">
                                    Agregado
                                  </span>
                                ) : (
                                  <Plus
                                    size={
                                      17
                                    }
                                    className="shrink-0 text-neutral-400"
                                  />
                                )}
                              </button>
                            );
                          }
                        )
                      )}
                    </>
                  )}

                  {activeSection ===
                    "packs" && (
                    <>
                      {filteredPacks.length ===
                      0 ? (
                        <EmptyList />
                      ) : (
                        filteredPacks.map(
                          (pack) => {
                            const selected =
                              childPacks.some(
                                (
                                  selectedPack
                                ) =>
                                  selectedPack.childPackId ===
                                  pack.id
                              );

                            return (
                              <button
                                key={
                                  pack.id
                                }
                                type="button"
                                disabled={
                                  selected
                                }
                                onClick={() =>
                                  addChildPack(
                                    pack.id
                                  )
                                }
                                className="flex w-full items-center justify-between gap-4 border-b border-neutral-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-neutral-50 disabled:bg-neutral-50"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-slate-900">
                                    {
                                      pack.name
                                    }
                                  </p>

                                  <p className="mt-1 text-xs text-neutral-500">
                                    Venta{" "}
                                    {formatCurrency(
                                      pack.calculatedPrice
                                    )}

                                    {" · Costo "}

                                    {formatCurrency(
                                      pack.calculatedCost
                                    )}
                                  </p>
                                </div>

                                {selected ? (
                                  <span className="text-xs font-medium text-emerald-700">
                                    Agregado
                                  </span>
                                ) : (
                                  <Plus
                                    size={
                                      17
                                    }
                                    className="shrink-0 text-neutral-400"
                                  />
                                )}
                              </button>
                            );
                          }
                        )
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-neutral-50/70 p-5 lg:p-6">
              <div className="lg:sticky lg:top-0">
                <h3 className="font-semibold text-slate-900">
                  Composición
                </h3>

                <p className="mt-1 text-sm text-neutral-500">
                  {totalComponents ===
                  0
                    ? "Todavía no agregaste componentes."
                    : `${totalComponents} componentes seleccionados`}
                </p>

                <div className="mt-5 space-y-3">
                  {catalogItems.map(
                    (selected) => {
                      const item =
                        options.catalogItems.find(
                          (
                            option
                          ) =>
                            option.id ===
                            selected.catalogItemId
                        );

                      if (!item) {
                        return null;
                      }

                      return (
                        <SelectedItem
                          key={
                            item.id
                          }
                          name={
                            item.name
                          }
                          detail={
                            item.type ===
                            "PRODUCT"
                              ? "Producto"
                              : "Servicio"
                          }
                          quantity={
                            selected.quantity
                          }
                          cost={Number(
                            item.cost ??
                              0
                          )}
                          price={Number(
                            item.price ??
                              0
                          )}
                          onQuantityChange={(
                            quantity
                          ) =>
                            setCatalogItems(
                              (
                                current
                              ) =>
                                current.map(
                                  (
                                    currentItem
                                  ) =>
                                    currentItem.catalogItemId ===
                                    item.id
                                      ? {
                                          ...currentItem,
                                          quantity,
                                        }
                                      : currentItem
                                )
                            )
                          }
                          onRemove={() =>
                            setCatalogItems(
                              (
                                current
                              ) =>
                                current.filter(
                                  (
                                    currentItem
                                  ) =>
                                    currentItem.catalogItemId !==
                                    item.id
                                )
                            )
                          }
                        />
                      );
                    }
                  )}

                  {resources.map(
                    (selected) => {
                      const resource =
                        options.resources.find(
                          (
                            option
                          ) =>
                            option.id ===
                            selected.resourceId
                        );

                      if (!resource) {
                        return null;
                      }

                      return (
                        <SelectedItem
                          key={
                            resource.id
                          }
                          name={
                            resource.name
                          }
                          detail="Recurso"
                          quantity={
                            selected.quantity
                          }
                          cost={Number(
                            resource.cost ??
                              0
                          )}
                          price={Number(
                            resource.price ??
                              0
                          )}
                          onQuantityChange={(
                            quantity
                          ) =>
                            setResources(
                              (
                                current
                              ) =>
                                current.map(
                                  (
                                    currentItem
                                  ) =>
                                    currentItem.resourceId ===
                                    resource.id
                                      ? {
                                          ...currentItem,
                                          quantity,
                                        }
                                      : currentItem
                                )
                            )
                          }
                          onRemove={() =>
                            setResources(
                              (
                                current
                              ) =>
                                current.filter(
                                  (
                                    currentItem
                                  ) =>
                                    currentItem.resourceId !==
                                    resource.id
                                )
                            )
                          }
                        />
                      );
                    }
                  )}

                  {childPacks.map(
                    (selected) => {
                      const pack =
                        options.packs.find(
                          (
                            option
                          ) =>
                            option.id ===
                            selected.childPackId
                        );

                      if (!pack) {
                        return null;
                      }

                      return (
                        <SelectedItem
                          key={
                            pack.id
                          }
                          name={
                            pack.name
                          }
                          detail="Pack"
                          quantity={
                            selected.quantity
                          }
                          cost={
                            pack.calculatedCost
                          }
                          price={
                            pack.calculatedPrice
                          }
                          onQuantityChange={(
                            quantity
                          ) =>
                            setChildPacks(
                              (
                                current
                              ) =>
                                current.map(
                                  (
                                    currentItem
                                  ) =>
                                    currentItem.childPackId ===
                                    pack.id
                                      ? {
                                          ...currentItem,
                                          quantity,
                                        }
                                      : currentItem
                                )
                            )
                          }
                          onRemove={() =>
                            setChildPacks(
                              (
                                current
                              ) =>
                                current.filter(
                                  (
                                    currentItem
                                  ) =>
                                    currentItem.childPackId !==
                                    pack.id
                                )
                            )
                          }
                        />
                      );
                    }
                  )}
                </div>

                <div className="mt-6 border-t border-neutral-200 pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-neutral-400">
                    Resumen económico
                  </p>

                  <div className="mt-3 space-y-2">
                    <CostRow
                      label="Costo estimado"
                      value={
                        totalCost
                      }
                    />

                    <CostRow
                      label="Precio base"
                      value={
                        totalPrice
                      }
                      emphasized
                    />

                    <CostRow
                      label="Ganancia estimada"
                      value={
                        totalProfit
                      }
                    />

                    <div className="flex items-center justify-between gap-4 text-sm">
                      <span className="text-neutral-500">
                        Margen sobre venta
                      </span>

                      <span
                        className={`font-semibold ${
                          totalProfit >= 0
                            ? "text-emerald-700"
                            : "text-red-600"
                        }`}
                      >
                        {formatPercentage(
                          marginPercentage
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-neutral-200 pt-4">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <EconomicSummary
                        label="Productos / Servicios"
                        cost={
                          catalogCost
                        }
                        price={
                          catalogPrice
                        }
                      />

                      <EconomicSummary
                        label="Recursos"
                        cost={
                          resourcesCost
                        }
                        price={
                          resourcesPrice
                        }
                      />

                      {childPacks.length >
                        0 && (
                        <div className="col-span-2">
                          <EconomicSummary
                            label="Otros Packs"
                            cost={
                              childPacksCost
                            }
                            price={
                              childPacksPrice
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="border-t border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700 md:px-6">
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 border-t border-neutral-100 bg-white px-5 py-4 sm:flex-row sm:justify-end md:px-6">
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-50 sm:w-auto"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={saving}
            className="h-10 w-full rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {saving
              ? "Creando..."
              : "Crear pack"}
          </button>
        </div>
      </form>
    </div>
  );
}

function SectionButton({
  active,
  icon,
  label,
  count,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
        active
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
      }`}
    >
      {icon}

      {label}

      {count > 0 && (
        <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold">
          {count}
        </span>
      )}
    </button>
  );
}

function SelectedItem({
  name,
  detail,
  quantity,
  cost,
  price,
  onQuantityChange,
  onRemove,
}: {
  name: string;
  detail: string;
  quantity: number;
  cost: number;
  price: number;

  onQuantityChange: (
    value: number
  ) => void;

  onRemove: () => void;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-900">
            {name}
          </p>

          <p className="mt-0.5 text-xs text-neutral-500">
            {detail}
          </p>
        </div>

        <button
          type="button"
          onClick={onRemove}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 size={15} />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <input
          type="number"
          min="1"
          step="1"
          value={quantity}
          onChange={(event) => {
            const value =
              Number(
                event.target.value
              );

            if (
              Number.isFinite(
                value
              ) &&
              value > 0
            ) {
              onQuantityChange(
                value
              );
            }
          }}
          className="h-9 w-24 rounded-lg border border-neutral-300 bg-white px-2.5 text-sm text-neutral-900 outline-none focus:border-emerald-600"
        />

        <div className="text-right">
          <p className="text-sm font-semibold text-slate-900">
            {formatCurrency(
              price * quantity
            )}
          </p>

          <p className="mt-0.5 text-[11px] text-neutral-400">
            Costo{" "}
            {formatCurrency(
              cost * quantity
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

function CostRow({
  label,
  value,
  emphasized = false,
}: {
  label: string;
  value: number;
  emphasized?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span
        className={
          emphasized
            ? "font-semibold text-slate-900"
            : "text-sm text-neutral-500"
        }
      >
        {label}
      </span>

      <span
        className={
          emphasized
            ? "text-lg font-semibold text-emerald-700"
            : "text-sm font-medium text-neutral-700"
        }
      >
        {formatCurrency(value)}
      </span>
    </div>
  );
}

function EconomicSummary({
  label,
  cost,
  price,
}: {
  label: string;
  cost: number;
  price: number;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3">
      <p className="font-medium text-neutral-700">
        {label}
      </p>

      <p className="mt-2 text-neutral-500">
        Costo{" "}
        {formatCurrency(cost)}
      </p>

      <p className="mt-1 font-medium text-neutral-700">
        Venta{" "}
        {formatCurrency(price)}
      </p>
    </div>
  );
}

function EmptyList() {
  return (
    <div className="px-5 py-10 text-center text-sm text-neutral-400">
      No encontramos resultados.
    </div>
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
  return new Intl.NumberFormat(
    "es-AR",
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }
  ).format(value) + "%";
}