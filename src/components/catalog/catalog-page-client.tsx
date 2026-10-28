"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  Edit3,
  Filter,
  Package,
  Plus,
  Power,
  Search,
  Tags,
  Trash2,
  Upload,
} from "lucide-react";

import { CreateCategoryDialog } from "./create-category-dialog";
import { CreateItemDialog } from "./create-item-dialog";
import { EditItemDialog } from "./edit-item-dialog";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";
import { useRouter } from "next/navigation";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type CatalogItem = {
  id: string;
  name: string;
  description: string | null;
  type: "PRODUCT" | "SERVICE";
  operationalType: "CONSUMABLE" | "RETURNABLE" | "NON_STOCK" | null;
  sku: string | null;
  unit: string | null;
  cost: string | number | null;
  price: string | number | null;
  minStock: string | number | null;
  currentStock: string | number;
  isActive: boolean;
  trackStock: boolean;
  category: Category | null;
  canDelete: boolean;
  deleteBlockedReason: string | null;
};

type Props = {
  companyName: string;
  initialItems: CatalogItem[];
  categories: Category[];
};

export function CatalogPageClient({
  companyName,
  initialItems,
  categories,
}: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [operationalFilter, setOperationalFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [showItemDialog, setShowItemDialog] = useState(false);

  const [editingItem, setEditingItem] =
    useState<CatalogItem | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CatalogItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    return initialItems.filter((item) => {
      const normalizedSearch = search.toLowerCase();

      const matchesSearch =
        item.name.toLowerCase().includes(normalizedSearch) ||
        item.sku?.toLowerCase().includes(normalizedSearch);

      const matchesType =
        typeFilter === "ALL" || item.type === typeFilter;

      const matchesOperational =
        operationalFilter === "ALL" ||
        (operationalFilter === "SERVICE"
          ? item.type === "SERVICE"
          : item.operationalType === operationalFilter);

      const matchesCategory =
        categoryFilter === "ALL" ||
        item.category?.id === categoryFilter;

      return matchesSearch && matchesType && matchesOperational && matchesCategory;
    });
  }, [
    initialItems,
    search,
    typeFilter,
    operationalFilter,
    categoryFilter,
  ]);

  async function toggleItemStatus(item: CatalogItem) {
    const response = await fetch(
      `/api/catalog/items/${item.id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isActive: !item.isActive,
        }),
      }
    );

    if (!response.ok) {
      alert("No se pudo cambiar el estado del ítem.");
      return;
    }

    window.location.reload();
  }

  async function deleteItem() {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/catalog/items/${deleteTarget.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo eliminar el ítem.");
      setDeleteTarget(null);
      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "No se pudo eliminar el ítem.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Catálogo
          </h1>

          <p className="mt-1 text-slate-500">
            Gestioná productos y servicios de {companyName}.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard/products/import"
            className="flex h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
          >
            <Upload size={18} />
            Importar archivo
          </Link>
          <button
            type="button"
            onClick={() => setShowCategoryDialog(true)}
            className="flex h-11 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
          >
            <Tags size={18} />
            Nueva categoría
          </button>

          <button
            type="button"
            onClick={() => setShowItemDialog(true)}
            className="flex h-11 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-md"
          >
            <Plus size={18} />
            Nuevo ítem
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre o SKU..."
              className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Filter
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />

              <select
                value={typeFilter}
                onChange={(event) =>
                  setTypeFilter(event.target.value)
                }
                className="h-11 rounded-xl border border-neutral-200 bg-white pl-9 pr-8 text-sm text-neutral-700 outline-none"
              >
                <option value="ALL">
                  Todos los tipos
                </option>

                <option value="PRODUCT">
                  Productos
                </option>

                <option value="SERVICE">
                  Servicios
                </option>
              </select>
            </div>

            <select
              value={operationalFilter}
              onChange={(event) => setOperationalFilter(event.target.value)}
              className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-700 outline-none"
            >
              <option value="ALL">Todos los comportamientos</option>
              <option value="CONSUMABLE">Consumibles</option>
              <option value="RETURNABLE">Retornables</option>
              <option value="NON_STOCK">Sin stock</option>
              <option value="SERVICE">Servicios</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
              className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-700 outline-none"
            >
              <option value="ALL">
                Todas las categorías
              </option>

              {categories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Package size={26} />
            </div>

            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              No hay ítems para mostrar
            </h2>

            <p className="mt-2 max-w-sm text-sm text-neutral-500">
              Creá tu primer producto o servicio para empezar
              a construir el catálogo de tu empresa.
            </p>

            <button
              type="button"
              onClick={() => setShowItemDialog(true)}
              className="mt-5 flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
            >
              <Plus size={17} />
              Crear primer ítem
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1160px]">
              <thead className="bg-neutral-50">
                <tr className="border-b border-neutral-200 text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                  <th className="px-5 py-4">
                    Nombre
                  </th>

                  <th className="px-5 py-4">
                    Tipo
                  </th>

                  <th className="px-5 py-4">
                    Comportamiento
                  </th>

                  <th className="px-5 py-4">
                    Categoría
                  </th>

                  <th className="px-5 py-4">
                    Costo
                  </th>

                  <th className="px-5 py-4">
                    Precio de Venta
                  </th>

                  <th className="px-5 py-4">
                    Stock
                  </th>

                  <th className="px-5 py-4">
                    Estado
                  </th>

                  <th className="px-5 py-4 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-100">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-neutral-50/80"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">
                        {item.name}
                      </p>

                      {item.sku && (
                        <p className="mt-1 text-xs text-neutral-400">
                          SKU: {item.sku}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600">
                        {item.type === "PRODUCT"
                          ? "Producto"
                          : "Servicio"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {item.type === "SERVICE" ? (
                        <span className="text-sm text-neutral-400">No aplica</span>
                      ) : (
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          item.operationalType === "RETURNABLE"
                            ? "bg-sky-50 text-sky-700"
                            : item.operationalType === "CONSUMABLE"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-neutral-100 text-neutral-600"
                        }`}>
                          {item.operationalType === "RETURNABLE"
                            ? "Retornable"
                            : item.operationalType === "CONSUMABLE"
                              ? "Consumible"
                              : "Sin stock"}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-sm text-neutral-600">
                      {item.category?.name ??
                        "Sin categoría"}
                    </td>

                    <td className="px-5 py-4 text-sm text-neutral-700">
                      {formatCurrency(item.cost)}
                    </td>

                    <td className="px-5 py-4 text-sm font-medium text-slate-900">
                      {formatCurrency(item.price)}
                    </td>

                    <td className="px-5 py-4 text-sm text-neutral-600">
                      {item.type === "SERVICE" ? (
                        "No aplica"
                      ) : item.trackStock ? (
                        <div>
                          <p className="font-medium text-slate-900">
                            {formatStock(item.currentStock)}
                          </p>

                          <p className="mt-1 text-xs text-neutral-400">
                            {item.unit ?? "unidades"}
                          </p>
                        </div>
                      ) : (
                        "Sin control"
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          item.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-neutral-100 text-neutral-500"
                        }`}
                      >
                        {item.isActive
                          ? "Activo"
                          : "Inactivo"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingItem(item)
                          }
                          title="Editar ítem"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <Edit3 size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            toggleItemStatus(item)
                          }
                          title={
                            item.isActive
                              ? "Desactivar ítem"
                              : "Activar ítem"
                          }
                          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                            item.isActive
                              ? "border-neutral-200 text-neutral-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                              : "border-neutral-200 text-neutral-500 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                          }`}
                        >
                          <Power size={16} />
                        </button>

                        <button
                          type="button"
                          title={item.canDelete ? "Eliminar ítem" : item.deleteBlockedReason ?? "Este ítem no se puede eliminar"}
                          onClick={() => {
                            if (!item.canDelete) return;
                            setDeleteError(null);
                            setDeleteTarget(item);
                          }}
                          disabled={!item.canDelete || deletingId === item.id}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-25"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DeleteConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar ítem"
        description={deleteTarget ? `Esta acción eliminará definitivamente “${deleteTarget.name}”. No se puede deshacer.` : ""}
        pending={deletingId !== null}
        error={deleteError}
        onClose={() => { if (!deletingId) { setDeleteTarget(null); setDeleteError(null); } }}
        onConfirm={deleteItem}
      />

      <CreateCategoryDialog
        open={showCategoryDialog}
        onClose={() =>
          setShowCategoryDialog(false)
        }
      />

      <CreateItemDialog
        open={showItemDialog}
        onClose={() =>
          setShowItemDialog(false)
        }
        categories={categories}
      />

      <EditItemDialog
        open={editingItem !== null}
        onClose={() => setEditingItem(null)}
        item={editingItem}
        categories={categories}
      />
    </div>
  );
}

function formatCurrency(
  value: string | number | null
) {
  if (
    value === null ||
    value === undefined
  ) {
    return "—";
  }

  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 2,
  }).format(Number(value));
}
function formatStock(value: string | number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 3,
  }).format(Number(value));
}