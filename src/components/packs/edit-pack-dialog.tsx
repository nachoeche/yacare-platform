"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import {
  FormEvent,
  useEffect,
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

import { useRouter } from "next/navigation";

import type {
  PackBuilderOptions,
  PackView,
} from "./types";

type Props = {
  open: boolean;
  pack: PackView | null;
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

type PackDetailResponse = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;

  catalogItems: Array<{
    catalogItemId: string;
    quantity: string | number;
  }>;

  resources: Array<{
    resourceId: string;
    quantity: string | number;
  }>;

  childPacks: Array<{
    childPackId: string;
    quantity: string | number;
  }>;
};

const inputClass =
  "h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

export function EditPackDialog({
  open,
  pack,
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
    isActive,
    setIsActive,
  ] = useState(true);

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

  const [loading, setLoading] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (!open || !pack) {
      return;
    }

    async function loadPack() {
      if (!pack) {
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response =
          await fetch(
            `/api/packs/${pack.id}`
          );

        const data =
          (await response.json()) as
            PackDetailResponse & {
              error?: string;
            };

        if (!response.ok) {
          setError(
            data.error ??
              "No se pudo cargar el pack."
          );

          return;
        }

        setName(data.name);

        setDescription(
          data.description ?? ""
        );

        setIsActive(
          data.isActive
        );

        setCatalogItems(
          data.catalogItems.map(
            (item) => ({
              catalogItemId:
                item.catalogItemId,

              quantity:
                Number(
                  item.quantity
                ),
            })
          )
        );

        setResources(
          data.resources.map(
            (item) => ({
              resourceId:
                item.resourceId,

              quantity:
                Number(
                  item.quantity
                ),
            })
          )
        );

        setChildPacks(
          data.childPacks.map(
            (item) => ({
              childPackId:
                item.childPackId,

              quantity:
                Number(
                  item.quantity
                ),
            })
          )
        );
      } catch {
        setError(
          "Ocurrió un error inesperado al cargar el pack."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPack();
  }, [open, pack]);

  const normalizedSearch =
    search
      .trim()
      .toLowerCase();

  const availablePacks =
    useMemo(() => {
      return options.packs.filter(
        (option) =>
          option.id !== pack?.id
      );
    }, [
      options.packs,
      pack?.id,
    ]);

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
      return availablePacks.filter(
        (childPack) =>
          !normalizedSearch ||
          [
            childPack.name,
            childPack.description,
          ].some((value) =>
            value
              ?.toLowerCase()
              .includes(
                normalizedSearch
              )
          )
      );
    }, [
      availablePacks,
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

        return (
          total +
          Number(
            item?.cost ?? 0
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

        return (
          total +
          Number(
            item?.price ?? 0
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

        return (
          total +
          Number(
            resource?.cost ?? 0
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

        return (
          total +
          Number(
            resource?.price ?? 0
          ) *
            selected.quantity
        );
      },
      0
    );

  const childPacksCost =
    childPacks.reduce(
      (total, selected) => {
        const childPack =
          options.packs.find(
            (option) =>
              option.id ===
              selected.childPackId
          );

        return (
          total +
          (
            childPack
              ?.calculatedCost ??
            0
          ) *
            selected.quantity
        );
      },
      0
    );

  const childPacksPrice =
    childPacks.reduce(
      (total, selected) => {
        const childPack =
          options.packs.find(
            (option) =>
              option.id ===
              selected.childPackId
          );

        return (
          total +
          (
            childPack
              ?.calculatedPrice ??
            0
          ) *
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

  if (!open || !pack) {
    return null;
  }

  function handleClose() {
    if (saving) {
      return;
    }

    setSearch("");
    setError("");
    setActiveSection(
      "catalog"
    );

    onClose();
  }

  function addCatalogItem(
    catalogItemId: string
  ) {
    setCatalogItems(
      (current) => {
        if (
          current.some(
            (item) =>
              item.catalogItemId ===
              catalogItemId
          )
        ) {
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
        if (
          current.some(
            (item) =>
              item.resourceId ===
              resourceId
          )
        ) {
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
        if (
          current.some(
            (item) =>
              item.childPackId ===
              childPackId
          )
        ) {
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

    if (!pack) {
      return;
    }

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
          `/api/packs/${pack.id}`,
          {
            method: "PUT",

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
                isActive,
              }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo actualizar el pack."
        );

        return;
      }

      onClose();
      router.refresh();
    } catch {
      setError(
        "Ocurrió un error inesperado al actualizar el pack."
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
              Editar pack
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Modificá la
              composición del pack.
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

        {loading ? (
          <div className="flex min-h-[500px] items-center justify-center text-sm text-neutral-500">
            Cargando pack...
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="grid min-h-full lg:grid-cols-[1fr_360px]">
                <div className="border-neutral-200 p-5 lg:border-r lg:p-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                        Nombre *
                      </label>

                      <input
                        value={
                          name
                        }
                        onChange={(
                          event
                        ) =>
                          setName(
                            event
                              .target
                              .value
                          )
                        }
                        className={
                          inputClass
                        }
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
                            event
                              .target
                              .value
                          )
                        }
                        className={
                          inputClass
                        }
                      />
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap gap-2">
                    <SectionButton
                      active={
                        activeSection ===
                        "catalog"
                      }
                      icon={
                        <Package
                          size={
                            16
                          }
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
                          size={
                            16
                          }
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
                          size={
                            16
                          }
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
                      value={
                        search
                      }
                      onChange={(
                        event
                      ) =>
                        setSearch(
                          event
                            .target
                            .value
                        )
                      }
                      placeholder="Buscar..."
                      className="h-11 w-full rounded-xl border border-neutral-300 bg-white pl-10 pr-4 text-sm text-neutral-900 outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="mt-4 max-h-[340px] overflow-y-auto rounded-xl border border-neutral-200">
                    {activeSection ===
                      "catalog" &&
                      filteredCatalogItems.map(
                        (item) => {
                          const selected =
                            catalogItems.some(
                              (
                                current
                              ) =>
                                current.catalogItemId ===
                                item.id
                            );

                          return (
                            <OptionRow
                              key={
                                item.id
                              }
                              name={
                                item.name
                              }
                              detail={`Venta ${formatCurrency(
                                Number(
                                  item.price ??
                                    0
                                )
                              )} · Costo ${formatCurrency(
                                Number(
                                  item.cost ??
                                    0
                                )
                              )}`}
                              selected={
                                selected
                              }
                              onClick={() =>
                                addCatalogItem(
                                  item.id
                                )
                              }
                            />
                          );
                        }
                      )}

                    {activeSection ===
                      "resources" &&
                      filteredResources.map(
                        (
                          resource
                        ) => {
                          const selected =
                            resources.some(
                              (
                                current
                              ) =>
                                current.resourceId ===
                                resource.id
                            );

                          return (
                            <OptionRow
                              key={
                                resource.id
                              }
                              name={
                                resource.name
                              }
                              detail={`Venta ${formatCurrency(
                                Number(
                                  resource.price ??
                                    0
                                )
                              )} · Costo ${formatCurrency(
                                Number(
                                  resource.cost ??
                                    0
                                )
                              )}`}
                              selected={
                                selected
                              }
                              onClick={() =>
                                addResource(
                                  resource.id
                                )
                              }
                            />
                          );
                        }
                      )}

                    {activeSection ===
                      "packs" &&
                      filteredPacks.map(
                        (
                          childPack
                        ) => {
                          const selected =
                            childPacks.some(
                              (
                                current
                              ) =>
                                current.childPackId ===
                                childPack.id
                            );

                          return (
                            <OptionRow
                              key={
                                childPack.id
                              }
                              name={
                                childPack.name
                              }
                              detail={`Venta ${formatCurrency(
                                childPack.calculatedPrice
                              )} · Costo ${formatCurrency(
                                childPack.calculatedCost
                              )}`}
                              selected={
                                selected
                              }
                              onClick={() =>
                                addChildPack(
                                  childPack.id
                                )
                              }
                            />
                          );
                        }
                      )}
                  </div>
                </div>

                <div className="bg-neutral-50/70 p-5 lg:p-6">
                  <h3 className="font-semibold text-slate-900">
                    Composición
                  </h3>

                  <p className="mt-1 text-sm text-neutral-500">
                    {
                      totalComponents
                    }{" "}
                    componentes
                    seleccionados
                  </p>

                  <div className="mt-5 space-y-3">
                    {catalogItems.map(
                      (
                        selected
                      ) => {
                        const item =
                          options.catalogItems.find(
                            (
                              option
                            ) =>
                              option.id ===
                              selected.catalogItemId
                          );

                        if (
                          !item
                        ) {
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
                      (
                        selected
                      ) => {
                        const resource =
                          options.resources.find(
                            (
                              option
                            ) =>
                              option.id ===
                              selected.resourceId
                          );

                        if (
                          !resource
                        ) {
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
                      (
                        selected
                      ) => {
                        const childPack =
                          options.packs.find(
                            (
                              option
                            ) =>
                              option.id ===
                              selected.childPackId
                          );

                        if (
                          !childPack
                        ) {
                          return null;
                        }

                        return (
                          <SelectedItem
                            key={
                              childPack.id
                            }
                            name={
                              childPack.name
                            }
                            detail="Pack"
                            quantity={
                              selected.quantity
                            }
                            cost={
                              childPack.calculatedCost
                            }
                            price={
                              childPack.calculatedPrice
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
                                      childPack.id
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
                                      childPack.id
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
                      Resumen
                      económico
                    </p>

                    <div className="mt-3 space-y-2">
                      <SummaryRow
                        label="Costo estimado"
                        value={
                          totalCost
                        }
                      />

                      <SummaryRow
                        label="Precio base"
                        value={
                          totalPrice
                        }
                        emphasized
                      />

                      <SummaryRow
                        label="Ganancia estimada"
                        value={
                          totalProfit
                        }
                      />

                      <div className="flex justify-between text-sm">
                        <span className="text-neutral-500">
                          Margen
                          sobre venta
                        </span>

                        <span className="font-semibold text-emerald-700">
                          {formatPercentage(
                            marginPercentage
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="border-t border-red-100 bg-red-50 px-6 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-neutral-100 px-5 py-4 sm:flex-row sm:justify-end md:px-6">
              <button
                type="button"
                onClick={
                  handleClose
                }
                disabled={
                  saving
                }
                className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-neutral-600"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={
                  saving
                }
                className="h-10 rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {saving
                  ? "Guardando..."
                  : "Guardar cambios"}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

function OptionRow({
  name,
  detail,
  selected,
  onClick,
}: {
  name: string;
  detail: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={selected}
      onClick={onClick}
      className="flex w-full items-center justify-between border-b border-neutral-100 px-4 py-3 text-left last:border-0 hover:bg-neutral-50 disabled:bg-neutral-50"
    >
      <div>
        <p className="text-sm font-medium text-slate-900">
          {name}
        </p>

        <p className="mt-1 text-xs text-neutral-500">
          {detail}
        </p>
      </div>

      {selected ? (
        <span className="text-xs font-medium text-emerald-700">
          Agregado
        </span>
      ) : (
        <Plus
          size={17}
          className="text-neutral-400"
        />
      )}
    </button>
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
      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium ${
        active
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-neutral-200 bg-white text-neutral-600"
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
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-900">
            {name}
          </p>

          <p className="text-xs text-neutral-500">
            {detail}
          </p>
        </div>

        <button
          type="button"
          onClick={onRemove}
          className="text-neutral-400 hover:text-red-600"
        >
          <Trash2
            size={15}
          />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <input
          type="number"
          min="1"
          step="1"
          value={quantity}
          onChange={(
            event
          ) => {
            const value =
              Number(
                event
                  .target
                  .value
              );

            if (
              Number.isFinite(
                value
              ) &&
              value >= 1
            ) {
              onQuantityChange(
                Math.floor(
                  value
                )
              );
            }
          }}
          className="h-9 w-24 rounded-lg border border-neutral-300 px-2.5 text-sm text-neutral-900 outline-none focus:border-emerald-600"
        />

        <div className="text-right">
          <p className="text-sm font-semibold text-slate-900">
            {formatCurrency(
              price *
                quantity
            )}
          </p>

          <p className="text-[11px] text-neutral-400">
            Costo{" "}
            {formatCurrency(
              cost *
                quantity
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({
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
        {formatCurrency(
          value
        )}
      </span>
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
  return (
    new Intl.NumberFormat(
      "es-AR",
      {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }
    ).format(value) + "%"
  );
}