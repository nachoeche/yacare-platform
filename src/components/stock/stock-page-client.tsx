"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  Check,
  ChevronDown,
  History,
  PackageCheck,
  PackageSearch,
  Search,
  SlidersHorizontal,
  TriangleAlert,
  Wrench,
  Trash2,
  X,
} from "lucide-react";

type StockStatus =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "SHORTAGE";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type StockItem = {
  id: string;
  name: string;
  description: string | null;
  sku: string | null;
  unit: string | null;
  cost: number | null;
  price: number | null;
  minStock: number | null;
  operationalType: "CONSUMABLE" | "RETURNABLE" | "NON_STOCK" | null;
  isActive: boolean;
  category: Category | null;
  physicalStock: number;
  serviceableStock: number;
  returnableStates: {
    warehouse: number;
    prepared: number;
    delivered: number;
    returned: number;
    damaged: number;
    inRepair: number;
    lost: number;
    writtenOff: number;
  } | null;
  reserved: number;
  available: number;
  missing: number;
  status: StockStatus;
};

type Props = {
  companyName: string;
  initialItems: StockItem[];
  categories: Category[];
};

type EditableField = "physicalStock" | "minStock" | "cost" | "price";

type EditingCell = {
  itemId: string;
  field: EditableField;
  value: string;
} | null;

type Movement = {
  id: string;
  type: string;
  quantity: number;
  note: string | null;
  createdAt: string;
};

const statusLabels: Record<StockStatus, string> = {
  IN_STOCK: "En stock",
  LOW_STOCK: "Stock bajo",
  OUT_OF_STOCK: "Sin stock",
  SHORTAGE: "Faltante",
};

function isStockStatus(value: string | null): value is StockStatus {
  return (
    value === "IN_STOCK" ||
    value === "LOW_STOCK" ||
    value === "OUT_OF_STOCK" ||
    value === "SHORTAGE"
  );
}

export function StockPageClient({
  companyName,
  initialItems,
  categories,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | StockStatus>("ALL");
  const [operationalFilter, setOperationalFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [editingCell, setEditingCell] = useState<EditingCell>(null);
  const [pendingCell, setPendingCell] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [movementItem, setMovementItem] = useState<StockItem | null>(null);
  const [historyItem, setHistoryItem] = useState<StockItem | null>(null);
  const [returnableItem, setReturnableItem] = useState<StockItem | null>(null);

  useEffect(() => {
    setItems(initialItems);
  }, [initialItems]);

  useEffect(() => {
    const status = searchParams.get("status");
    setStatusFilter(isStockStatus(status) ? status : "ALL");
  }, [searchParams]);

  function applyStatusFilter(status: "ALL" | StockStatus) {
    setSearch("");
    setCategoryFilter("ALL");
    setStatusFilter(status);

    const params = new URLSearchParams(searchParams.toString());
    if (status === "ALL") params.delete("status");
    else params.set("status", status);
    // Stock availability status is computed from the selected 50 items.
    const next = params.toString();
    router.replace(`/dashboard/stock${next ? `?${next}` : ""}`, { scroll: false });
  }

  const filteredItems = useMemo(() => {
    const normalized = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesSearch =
        !normalized ||
        item.name.toLowerCase().includes(normalized) ||
        item.sku?.toLowerCase().includes(normalized) ||
        item.category?.name.toLowerCase().includes(normalized);

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      const matchesOperational =
        operationalFilter === "ALL" || item.operationalType === operationalFilter;

      const matchesCategory =
        categoryFilter === "ALL" || item.category?.id === categoryFilter;

      return matchesSearch && matchesStatus && matchesOperational && matchesCategory;
    });
  }, [items, search, statusFilter, operationalFilter, categoryFilter]);

  const summary = useMemo(() => {
    return {
      total: items.length,
      low: items.filter((item) => item.status === "LOW_STOCK").length,
      out: items.filter((item) => item.status === "OUT_OF_STOCK").length,
      shortage: items.filter((item) => item.status === "SHORTAGE").length,
    };
  }, [items]);

  function updateLocalItem(itemId: string, patch: Partial<StockItem>) {
    setItems((current) =>
      current.map((item) => {
        if (item.id !== itemId) return item;

        const next = { ...item, ...patch };
        const serviceableStock = next.returnableStates
          ? next.returnableStates.warehouse
          : next.physicalStock;
        const available = serviceableStock - next.reserved;
        const status = calculateStatus(available, next.minStock);

        return {
          ...next,
          serviceableStock,
          available,
          missing: available < 0 ? Math.abs(available) : 0,
          status,
        };
      })
    );
  }

  async function saveCell() {
    if (!editingCell) return;

    const item = items.find(
      (candidate) => candidate.id === editingCell.itemId
    );

    if (!item) return;

    const parsed = Number(editingCell.value);

    if (!Number.isFinite(parsed) || parsed < 0) {
      setMessage({
        type: "error",
        text: "Ingresá un valor válido mayor o igual a cero.",
      });
      return;
    }

    const key = `${editingCell.itemId}-${editingCell.field}`;

    setPendingCell(key);
    setMessage(null);

    try {
      if (editingCell.field === "physicalStock") {
        const response = await fetch(`/api/stock/items/${item.id}/adjust`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            targetStock: parsed,
            note: `Ajuste rápido desde Stock: ${item.physicalStock} -> ${parsed}`,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "No se pudo ajustar el stock.");
        }

        updateLocalItem(item.id, {
          physicalStock: Number(data.currentStock),
        });

        if (item.operationalType === "RETURNABLE") {
          router.refresh();
        }

        setMessage({
          type: "success",
          text: `Stock de “${item.name}” actualizado.`,
        });
      } else {
        const response = await fetch(`/api/stock/items/${item.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            [editingCell.field]: parsed,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "No se pudo guardar el cambio.");
        }

        updateLocalItem(item.id, {
          [editingCell.field]: parsed,
        });

        setMessage({
          type: "success",
          text: `“${item.name}” actualizado.`,
        });
      }

      setEditingCell(null);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Ocurrió un error inesperado.",
      });
    } finally {
      setPendingCell(null);
    }
  }

  function beginEdit(item: StockItem, field: EditableField) {
    const value = item[field];

    setEditingCell({
      itemId: item.id,
      field,
      value: value === null ? "" : String(value),
    });
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Stock
          </h1>

          <p className="mt-1 text-slate-500">
            Controlá existencias, reservas y disponibilidad de {companyName} desde
            una sola vista.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMovementItem(items[0] ?? null)}
          disabled={items.length === 0}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ArrowDownToLine size={18} />
          Registrar movimiento
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Productos controlados (página)"
          value={summary.total}
          icon={<Boxes size={20} />}
          active={statusFilter === "ALL"}
          onClick={() => applyStatusFilter("ALL")}
        />

        <SummaryCard
          label="Stock bajo (página)"
          value={summary.low}
          icon={<AlertTriangle size={20} />}
          tone="amber"
          active={statusFilter === "LOW_STOCK"}
          onClick={() => applyStatusFilter("LOW_STOCK")}
        />

        <SummaryCard
          label="Sin stock (página)"
          value={summary.out}
          icon={<PackageCheck size={20} />}
          tone="red"
          active={statusFilter === "OUT_OF_STOCK"}
          onClick={() => applyStatusFilter("OUT_OF_STOCK")}
        />

        <SummaryCard
          label="Con faltantes (página)"
          value={summary.shortage}
          icon={<TriangleAlert size={20} />}
          tone="red"
          active={statusFilter === "SHORTAGE"}
          onClick={() => applyStatusFilter("SHORTAGE")}
        />
      </div>

      {message ? (
        <div
          className={`rounded-xl px-4 py-3 text-sm ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 xl:flex-row xl:items-center">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Refinar esta página..."
              className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <span className="self-center text-xs text-muted-foreground">Estado de stock: filtra solo la página; categoría y comportamiento se filtran arriba en toda la empresa.</span>
            <div className="relative">
              <SlidersHorizontal
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />

              <select
                value={statusFilter}
                onChange={(event) =>
                  applyStatusFilter(
                    event.target.value as "ALL" | StockStatus
                  )
                }
                className="h-11 rounded-xl border border-neutral-200 bg-white pl-9 pr-9 text-sm text-neutral-700 outline-none"
              >
                <option value="ALL">Todos los estados</option>
                <option value="IN_STOCK">En stock</option>
                <option value="LOW_STOCK">Stock bajo</option>
                <option value="OUT_OF_STOCK">Sin stock</option>
                <option value="SHORTAGE">Faltantes</option>
              </select>
            </div>

            <select hidden
              value={operationalFilter}
              onChange={(event) => setOperationalFilter(event.target.value)}
              className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-700 outline-none"
            >
              <option value="ALL">Todos los comportamientos</option>
              <option value="CONSUMABLE">Consumibles</option>
              <option value="RETURNABLE">Retornables</option>
            </select>

            <select hidden
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="h-11 rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-700 outline-none"
            >
              <option value="ALL">Todas las categorías</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Boxes size={26} />
            </div>

            {items.length === 0 ? (
              <>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">
                  Todavía no hay productos con control de stock
                </h2>

                <p className="mt-2 max-w-md text-sm text-neutral-500">
                  Activá el control de stock desde Catálogo para empezar a
                  gestionar existencias, reservas y disponibilidad.
                </p>

                <Link
                  href="/dashboard/products"
                  className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
                >
                  Ir a Catálogo
                </Link>
              </>
            ) : (
              <>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">
                  No encontramos productos con esos criterios
                </h2>

                <p className="mt-2 max-w-md text-sm text-neutral-500">
                  Probá con otra búsqueda o limpiá los filtros para volver a ver
                  todo el inventario controlado.
                </p>

                <button
                  type="button"
                  onClick={() => applyStatusFilter("ALL")}
                  className="mt-5 h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
                >
                  Limpiar filtros
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1560px] border-collapse">
              <thead className="bg-neutral-50">
                <tr className="border-b border-neutral-200 text-left text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
                  <th className="sticky left-0 z-10 bg-neutral-50 px-5 py-4">
                    Producto
                  </th>
                  <th className="px-4 py-4">Comportamiento</th>
                  <th className="px-4 py-4">Categoría</th>
                  <th className="px-4 py-4">Unidad</th>
                  <th className="px-4 py-4 text-right">Físico</th>
                  <th className="px-4 py-4 text-right">Reservado</th>
                  <th className="px-4 py-4 text-right">Disponible</th>
                  <th className="px-4 py-4">Ciclo físico</th>
                  <th className="px-4 py-4 text-right">Mínimo</th>
                  <th className="px-4 py-4">Estado</th>
                  <th className="px-4 py-4 text-right">Costo</th>
                  <th className="px-4 py-4 text-right">Precio</th>
                  <th className="px-4 py-4 text-center">Historial</th>
                </tr>
              </thead>

              <tbody>
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="group border-b border-neutral-100 text-sm last:border-b-0 hover:bg-emerald-50/30"
                  >
                    <td className="sticky left-0 z-[5] bg-white px-5 py-3 group-hover:bg-[#f7fcf9]">
                      <div className="min-w-[210px]">
                        <p className="font-medium text-slate-900">{item.name}</p>

                        <p className="mt-0.5 text-xs text-slate-400">
                          {item.sku || "Sin SKU"}
                        </p>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        item.operationalType === "RETURNABLE"
                          ? "bg-sky-50 text-sky-700"
                          : "bg-amber-50 text-amber-700"
                      }`}>
                        {item.operationalType === "RETURNABLE" ? "Retornable" : "Consumible"}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      {item.category?.name ?? "Sin categoría"}
                    </td>

                    <td className="px-4 py-3 text-slate-500">
                      {item.unit ?? "—"}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <EditableCell
                        item={item}
                        field="physicalStock"
                        editingCell={editingCell}
                        pendingCell={pendingCell}
                        onBeginEdit={beginEdit}
                        onChange={setEditingCell}
                        onSave={saveCell}
                        onCancel={() => setEditingCell(null)}
                        format="quantity"
                        emphasis
                      />
                    </td>

                    <td className="px-4 py-3 text-right font-medium text-slate-600">
                      {formatQuantity(item.reserved)}
                    </td>

                    <td
                      className={`px-4 py-3 text-right font-semibold ${
                        item.available < 0
                          ? "text-red-600"
                          : "text-slate-900"
                      }`}
                    >
                      {formatQuantity(item.available)}
                    </td>

                    <td className="px-4 py-3">
                      {item.operationalType === "RETURNABLE" && item.returnableStates ? (
                        <button
                          type="button"
                          onClick={() => setReturnableItem(item)}
                          className="group/cycle min-w-[210px] rounded-xl border border-sky-100 bg-sky-50/60 px-3 py-2 text-left transition hover:border-sky-200 hover:bg-sky-50"
                          title="Ver y gestionar lifecycle físico"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-sky-800">
                              Dep {formatQuantity(item.returnableStates.warehouse)} · Prep {formatQuantity(item.returnableStates.prepared)} · Ent {formatQuantity(item.returnableStates.delivered)}
                            </span>
                            <PackageSearch size={15} className="text-sky-600" />
                          </div>
                          {(item.returnableStates.returned > 0 ||
                            item.returnableStates.damaged > 0 ||
                            item.returnableStates.inRepair > 0 ||
                            item.returnableStates.lost > 0) ? (
                            <p className="mt-1 text-[11px] text-amber-700">
                              Dev {formatQuantity(item.returnableStates.returned)} · Dañ {formatQuantity(item.returnableStates.damaged)} · Rep {formatQuantity(item.returnableStates.inRepair)} · Perd {formatQuantity(item.returnableStates.lost)}
                            </p>
                          ) : null}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <EditableCell
                        item={item}
                        field="minStock"
                        editingCell={editingCell}
                        pendingCell={pendingCell}
                        onBeginEdit={beginEdit}
                        onChange={setEditingCell}
                        onSave={saveCell}
                        onCancel={() => setEditingCell(null)}
                        format="quantity"
                      />
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge item={item} />
                    </td>

                    <td className="px-4 py-3 text-right">
                      <EditableCell
                        item={item}
                        field="cost"
                        editingCell={editingCell}
                        pendingCell={pendingCell}
                        onBeginEdit={beginEdit}
                        onChange={setEditingCell}
                        onSave={saveCell}
                        onCancel={() => setEditingCell(null)}
                        format="money"
                      />
                    </td>

                    <td className="px-4 py-3 text-right">
                      <EditableCell
                        item={item}
                        field="price"
                        editingCell={editingCell}
                        pendingCell={pendingCell}
                        onBeginEdit={beginEdit}
                        onChange={setEditingCell}
                        onSave={saveCell}
                        onCancel={() => setEditingCell(null)}
                        format="money"
                      />
                    </td>

                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setHistoryItem(item)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white hover:text-emerald-700 hover:shadow-sm"
                        title="Ver movimientos"
                      >
                        <History size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-neutral-50/70 px-5 py-3 text-xs text-slate-500">
          <span>
            {filteredItems.length} de {items.length} productos
          </span>

          <span>
            Tip: hacé click sobre Físico, Mínimo, Costo o Precio para editar
            inline.
          </span>
        </div>
      </section>

      {movementItem ? (
        <MovementDialog
          items={items}
          initialItem={movementItem}
          onClose={() => setMovementItem(null)}
          onApplied={(itemId, delta) => {
            const item = items.find(
              (candidate) => candidate.id === itemId
            );

            if (!item) return;

            updateLocalItem(itemId, {
              physicalStock: item.physicalStock + delta,
            });

            if (item.operationalType === "RETURNABLE") {
              router.refresh();
            }

            setMessage({
              type: "success",
              text: "Movimiento registrado correctamente.",
            });
          }}
        />
      ) : null}

      {historyItem ? (
        <HistoryDialog
          item={historyItem}
          onClose={() => setHistoryItem(null)}
        />
      ) : null}

      {returnableItem ? (
        <ReturnableLifecycleDialog
          item={returnableItem}
          onClose={() => setReturnableItem(null)}
          onChanged={() => router.refresh()}
        />
      ) : null}
    </div>
  );
}

function EditableCell({
  item,
  field,
  editingCell,
  pendingCell,
  onBeginEdit,
  onChange,
  onSave,
  onCancel,
  format,
  emphasis = false,
}: {
  item: StockItem;
  field: EditableField;
  editingCell: EditingCell;
  pendingCell: string | null;
  onBeginEdit: (item: StockItem, field: EditableField) => void;
  onChange: (value: EditingCell) => void;
  onSave: () => void;
  onCancel: () => void;
  format: "quantity" | "money";
  emphasis?: boolean;
}) {
  const active =
    editingCell?.itemId === item.id &&
    editingCell.field === field;

  const pending =
    pendingCell === `${item.id}-${field}`;

  const value = item[field];

  if (active) {
    return (
      <div className="ml-auto flex w-[140px] items-center justify-end gap-1">
        <input
          autoFocus
          type="number"
          min="0"
          step={format === "money" ? "0.01" : "0.001"}
          value={editingCell.value}
          disabled={pending}
          onChange={(event) =>
            onChange({
              ...editingCell,
              value: event.target.value,
            })
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") onSave();
            if (event.key === "Escape") onCancel();
          }}
          className="h-9 w-24 rounded-lg border border-emerald-500 bg-white px-2 text-right text-sm font-medium text-slate-900 outline-none ring-2 ring-emerald-500/10"
        />

        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
        >
          <Check size={15} />
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-neutral-100 disabled:opacity-50"
        >
          <X size={15} />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onBeginEdit(item, field)}
      className={`rounded-lg px-2 py-1.5 text-right transition hover:bg-white hover:shadow-sm ${
        emphasis
          ? "font-semibold text-slate-950"
          : "font-medium text-slate-700"
      }`}
      title="Click para editar"
    >
      {value === null ? (
        <span className="text-slate-300">—</span>
      ) : format === "money" ? (
        formatMoney(value)
      ) : (
        formatQuantity(value)
      )}
    </button>
  );
}

function StatusBadge({
  item,
}: {
  item: StockItem;
}) {
  const classes: Record<StockStatus, string> = {
    IN_STOCK: "bg-emerald-50 text-emerald-700",
    LOW_STOCK: "bg-amber-50 text-amber-800",
    OUT_OF_STOCK: "bg-red-50 text-red-700",
    SHORTAGE: "bg-red-100 text-red-800",
  };

  const label =
    item.status === "SHORTAGE"
      ? `Faltan ${formatQuantity(item.missing)}`
      : statusLabels[item.status];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${classes[item.status]}`}
    >
      {label}
    </span>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  tone = "green",
  active = false,
  onClick,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone?: "green" | "amber" | "red";
  active?: boolean;
  onClick: () => void;
}) {
  const toneClasses = {
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-emerald-600/10 ${
        active
          ? "border-emerald-500 ring-1 ring-emerald-500/20"
          : "border-neutral-200"
      }`}
      title={`Filtrar por ${label.toLowerCase()}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            {label}
          </p>

          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            {value}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${toneClasses[tone]}`}
        >
          {icon}
        </div>
      </div>
    </button>
  );
}

function MovementDialog({
  items,
  initialItem,
  onClose,
  onApplied,
}: {
  items: StockItem[];
  initialItem: StockItem;
  onClose: () => void;
  onApplied: (
    itemId: string,
    signedDelta: number
  ) => void;
}) {
  const [itemId, setItemId] = useState(
    initialItem.id
  );

  const [type, setType] =
    useState<"IN" | "OUT">("IN");

  const [quantity, setQuantity] =
    useState("");

  const [note, setNote] =
    useState("");

  const [pending, setPending] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  async function submit() {
    const parsed = Number(quantity);

    if (
      !Number.isFinite(parsed) ||
      parsed <= 0
    ) {
      setError(
        "La cantidad debe ser mayor a cero."
      );
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/stock/items/${itemId}/movements`,
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            type,
            quantity: parsed,
            note,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo registrar el movimiento."
        );
      }

      onApplied(
        itemId,
        Number(data.quantity)
      );

      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error inesperado."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      title="Registrar movimiento"
      onClose={onClose}
    >
      <div className="space-y-4">
        <Field label="Producto">
          <select
            value={itemId}
            onChange={(event) =>
              setItemId(event.target.value)
            }
            className={inputClass}
          >
            {items.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setType("IN")}
            className={`rounded-xl border p-4 text-left transition ${
              type === "IN"
                ? "border-emerald-600 bg-emerald-50"
                : "border-neutral-200"
            }`}
          >
            <ArrowDownToLine
              size={18}
              className="text-emerald-700"
            />

            <p className="mt-2 text-sm font-semibold text-slate-900">
              Ingreso
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Suma existencias.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setType("OUT")}
            className={`rounded-xl border p-4 text-left transition ${
              type === "OUT"
                ? "border-red-400 bg-red-50"
                : "border-neutral-200"
            }`}
          >
            <ArrowUpFromLine
              size={18}
              className="text-red-600"
            />

            <p className="mt-2 text-sm font-semibold text-slate-900">
              Egreso
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Resta existencias.
            </p>
          </button>
        </div>

        <Field label="Cantidad">
          <input
            type="number"
            min="0.001"
            step="0.001"
            value={quantity}
            onChange={(event) =>
              setQuantity(event.target.value)
            }
            className={inputClass}
            placeholder="0"
          />
        </Field>

        <Field label="Motivo / nota">
          <textarea
            rows={3}
            value={note}
            onChange={(event) =>
              setNote(event.target.value)
            }
            className={textareaClass}
            placeholder="Ej. Compra a proveedor, merma, rotura..."
          />
        </Field>

        {error ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-slate-700"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={submit}
            className="h-10 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending
              ? "Registrando..."
              : "Registrar"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function HistoryDialog({
  item,
  onClose,
}: {
  item: StockItem;
  onClose: () => void;
}) {
  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [movements, setMovements] =
    useState<Movement[]>([]);

  const [loaded, setLoaded] =
    useState(false);

  if (!loaded) {
    setLoaded(true);

    fetch(
      `/api/stock/items/${item.id}/movements?limit=100`,
      {
        cache: "no-store",
      }
    )
      .then(async (response) => {
        const data =
          await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ||
              "No se pudieron obtener los movimientos."
          );
        }

        setMovements(
          data.movements as Movement[]
        );
      })
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : "Ocurrió un error inesperado."
        )
      )
      .finally(() =>
        setLoading(false)
      );
  }

  return (
    <Modal
      title={`Movimientos · ${item.name}`}
      onClose={onClose}
      wide
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <MiniMetric
            label="Físico"
            value={item.physicalStock}
            unit={item.unit}
          />

          <MiniMetric
            label="Reservado"
            value={item.reserved}
            unit={item.unit}
          />

          <MiniMetric
            label="Disponible"
            value={item.available}
            unit={item.unit}
          />
        </div>

        {loading ? (
          <div className="rounded-xl bg-neutral-50 px-4 py-8 text-center text-sm text-slate-500">
            Cargando movimientos...
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {!loading &&
        !error &&
        movements.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-slate-400">
            Todavía no hay movimientos
            registrados.
          </div>
        ) : null}

        {!loading &&
        movements.length > 0 ? (
          <div className="overflow-hidden rounded-xl border border-neutral-200">
            <table className="w-full">
              <thead className="bg-neutral-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3">
                    Fecha
                  </th>

                  <th className="px-4 py-3">
                    Tipo
                  </th>

                  <th className="px-4 py-3 text-right">
                    Cantidad
                  </th>

                  <th className="px-4 py-3">
                    Detalle
                  </th>
                </tr>
              </thead>

              <tbody>
                {movements.map(
                  (movement) => (
                    <tr
                      key={movement.id}
                      className="border-t border-neutral-100 text-sm"
                    >
                      <td className="px-4 py-3 text-slate-500">
                        {formatDateTime(
                          movement.createdAt
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <MovementTypeBadge
                          type={
                            movement.type
                          }
                        />
                      </td>

                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          movement.quantity <
                          0
                            ? "text-red-600"
                            : "text-emerald-700"
                        }`}
                      >
                        {movement.quantity > 0
                          ? "+"
                          : ""}
                        {formatQuantity(
                          movement.quantity
                        )}
                      </td>

                      <td className="max-w-[320px] px-4 py-3 text-slate-600">
                        {movement.note ||
                          "—"}
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        <div className="flex justify-end border-t border-neutral-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-slate-700"
          >
            Cerrar
          </button>
        </div>
      </div>
    </Modal>
  );
}

function MovementTypeBadge({
  type,
}: {
  type: string;
}) {
  const config: Record<
    string,
    {
      label: string;
      className: string;
    }
  > = {
    INITIAL: {
      label: "Inicial",
      className:
        "bg-sky-50 text-sky-700",
    },
    IN: {
      label: "Ingreso",
      className:
        "bg-emerald-50 text-emerald-700",
    },
    OUT: {
      label: "Egreso",
      className:
        "bg-red-50 text-red-700",
    },
    ADJUSTMENT: {
      label: "Ajuste",
      className:
        "bg-amber-50 text-amber-800",
    },
  };

  const current =
    config[type] ?? {
      label: type,
      className:
        "bg-neutral-100 text-slate-600",
    };

  return (
    <span
      className={`rounded-full px-2 py-1 text-xs font-medium ${current.className}`}
    >
      {current.label}
    </span>
  );
}

function MiniMetric({
  label,
  value,
  unit,
}: {
  label: string;
  value: number;
  unit: string | null;
}) {
  return (
    <div className="rounded-xl bg-neutral-50 p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-semibold text-slate-900">
        {formatQuantity(value)}
        {unit ? ` ${unit}` : ""}
      </p>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const { handleBackdropMouseDown } = useModalDismiss({
    onClose,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={handleBackdropMouseDown}>
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-xl ${
          wide
            ? "max-w-4xl"
            : "max-w-2xl"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-950">
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="text-sm text-slate-500 hover:text-slate-900"
          >
            Cerrar
          </button>
        </div>

        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

type ReturnableLifecycleData = {
  item: {
    id: string;
    name: string;
    unit: string | null;
  };
  states: {
    WAREHOUSE: number;
    PREPARED: number;
    DELIVERED: number;
    RETURNED: number;
    DAMAGED: number;
    IN_REPAIR: number;
    LOST: number;
    WRITTEN_OFF: number;
  };
  reserved: number;
  serviceable: number;
  available: number;
  movements: Array<{
    id: string;
    operationId: string | null;
    type: string;
    quantity: number;
    fromState: string | null;
    toState: string | null;
    note: string | null;
    createdAt: string;
  }>;
};

function ReturnableLifecycleDialog({
  item,
  onClose,
  onChanged,
}: {
  item: StockItem;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [data, setData] = useState<ReturnableLifecycleData | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [writeOffSource, setWriteOffSource] = useState<"DAMAGED" | "IN_REPAIR" | "LOST">("DAMAGED");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const response = await fetch(`/api/stock/items/${item.id}/returnable`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "No se pudo cargar el lifecycle.");
      setData(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cargar el lifecycle.");
    }
  }

  useEffect(() => {
    void load();
    // item.id identifies the lifecycle being displayed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  async function apply(
    action: "REPAIR_START" | "REPAIR_COMPLETE" | "WRITE_OFF"
  ) {
    const parsed = Number(quantity);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("La cantidad debe ser mayor a cero.");
      return;
    }

    setPending(action);
    setError(null);

    try {
      const response = await fetch(`/api/stock/items/${item.id}/returnable`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          quantity: parsed,
          ...(action === "WRITE_OFF" ? { sourceState: writeOffSource } : {}),
        }),
      });

      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "No se pudo registrar el movimiento.");

      setData(payload);
      onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo registrar el movimiento.");
    } finally {
      setPending(null);
    }
  }

  return (
    <Modal title={`Ciclo físico · ${item.name}`} onClose={onClose} wide>
      {!data ? (
        <p className="text-sm text-slate-500">Cargando inventario...</p>
      ) : (
        <div className="space-y-6">
          <div>
            <p className="text-sm text-slate-500">
              El stock total sigue representando propiedad física. Estos estados indican dónde está o en qué condición se encuentra cada cantidad retornable.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <LifecycleStat label="En depósito" value={data.states.WAREHOUSE} />
              <LifecycleStat label="Preparado" value={data.states.PREPARED} />
              <LifecycleStat label="Entregado" value={data.states.DELIVERED} />
              <LifecycleStat label="Devuelto" value={data.states.RETURNED} tone="sky" />
              <LifecycleStat label="Dañado" value={data.states.DAMAGED} tone="amber" />
              <LifecycleStat label="En reparación" value={data.states.IN_REPAIR} tone="amber" />
              <LifecycleStat label="Perdido" value={data.states.LOST} tone="red" />
              <LifecycleStat label="Baja" value={data.states.WRITTEN_OFF} tone="red" />
            </div>

            <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
              <span className="rounded-full bg-neutral-100 px-2.5 py-1">Reservado: {formatQuantity(data.reserved)}</span>
              <span className="rounded-full bg-neutral-100 px-2.5 py-1">Utilizable: {formatQuantity(data.serviceable)}</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">Disponible: {formatQuantity(data.available)}</span>
            </div>
          </div>

          {error ? (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          ) : null}

          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Resolver excepciones físicas</h3>
            <p className="mt-1 text-xs text-slate-500">
              Las entregas y devoluciones normales se gestionan desde la Operación. Acá resolvés reparación y bajas.
            </p>

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <Field label="Cantidad">
                <input
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  className="h-10 w-28 rounded-xl border border-neutral-300 bg-white px-3 text-sm outline-none focus:border-emerald-700"
                />
              </Field>

              <button
                type="button"
                onClick={() => apply("REPAIR_START")}
                disabled={data.states.DAMAGED <= 0 || pending !== null}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 text-sm font-medium text-amber-800 disabled:opacity-40"
              >
                <Wrench size={16} />
                Enviar a reparación
              </button>

              <button
                type="button"
                onClick={() => apply("REPAIR_COMPLETE")}
                disabled={data.states.IN_REPAIR <= 0 || pending !== null}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 text-sm font-medium text-emerald-800 disabled:opacity-40"
              >
                <PackageCheck size={16} />
                Reparación finalizada
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-neutral-200 pt-4">
              <Field label="Baja desde">
                <select
                  value={writeOffSource}
                  onChange={(event) =>
                    setWriteOffSource(event.target.value as "DAMAGED" | "IN_REPAIR" | "LOST")
                  }
                  className="h-10 rounded-xl border border-neutral-300 bg-white px-3 text-sm outline-none"
                >
                  <option value="DAMAGED">Dañado</option>
                  <option value="IN_REPAIR">En reparación</option>
                  <option value="LOST">Perdido</option>
                </select>
              </Field>

              <button
                type="button"
                onClick={() => apply("WRITE_OFF")}
                disabled={pending !== null}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 text-sm font-medium text-red-700 disabled:opacity-40"
              >
                <Trash2 size={16} />
                Registrar baja
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Últimos movimientos físicos</h3>

            {data.movements.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">Todavía no hay movimientos físicos registrados.</p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-xl border border-neutral-200">
                <table className="w-full min-w-[700px] text-sm">
                  <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Fecha</th>
                      <th className="px-4 py-3">Movimiento</th>
                      <th className="px-4 py-3">Desde</th>
                      <th className="px-4 py-3">Hacia</th>
                      <th className="px-4 py-3 text-right">Cantidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.movements.map((movement) => (
                      <tr key={movement.id} className="border-t border-neutral-100">
                        <td className="px-4 py-3 text-slate-500">{formatDateTime(movement.createdAt)}</td>
                        <td className="px-4 py-3 font-medium text-slate-700">{movement.type}</td>
                        <td className="px-4 py-3 text-slate-500">{movement.fromState ?? "—"}</td>
                        <td className="px-4 py-3 text-slate-500">{movement.toState ?? "—"}</td>
                        <td className="px-4 py-3 text-right font-medium">{formatQuantity(movement.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function LifecycleStat({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "sky" | "amber" | "red";
}) {
  const classes = {
    neutral: "bg-neutral-50 text-slate-700",
    sky: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-800",
    red: "bg-red-50 text-red-700",
  }[tone];

  return (
    <div className={`rounded-xl px-3 py-3 ${classes}`}>
      <p className="text-[11px] font-medium uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 text-lg font-semibold">{formatQuantity(value)}</p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </span>

      {children}
    </label>
  );
}

function calculateStatus(
  available: number,
  minStock: number | null
): StockStatus {
  if (available < 0) {
    return "SHORTAGE";
  }

  if (available === 0) {
    return "OUT_OF_STOCK";
  }

  if (
    minStock !== null &&
    available <= minStock
  ) {
    return "LOW_STOCK";
  }

  return "IN_STOCK";
}

function formatQuantity(
  value: number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits: 3,
    }
  ).format(value);
}

function formatMoney(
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

function formatDateTime(
  value: string
) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(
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