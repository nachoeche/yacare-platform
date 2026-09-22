"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import { AdjustStockDialog } from "./adjust-stock-dialog";

type Category = {
  id: string;
  name: string;
};

type CatalogItem = {
  id: string;
  name: string;
  description: string | null;
  type: "PRODUCT" | "SERVICE";
  sku: string | null;
  unit: string | null;
  cost: string | number | null;
  price: string | number | null;
  currentStock: string | number;
  trackStock: boolean;
  isActive: boolean;
  category: Category | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  item: CatalogItem | null;
  categories: Category[];
};

export function EditItemDialog({
  open,
  onClose,
  item,
  categories,
}: Props) {
  const router = useRouter();

  const [type, setType] =
    useState<"PRODUCT" | "SERVICE">("PRODUCT");

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [sku, setSku] = useState("");
  const [unit, setUnit] = useState("");
  const [cost, setCost] = useState("");
  const [price, setPrice] = useState("");
  const [trackStock, setTrackStock] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [currentStock, setCurrentStock] = useState<
    string | number
  >(0);

  const [showStockDialog, setShowStockDialog] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!item) {
      return;
    }

    setType(item.type);
    setName(item.name);
    setCategoryId(item.category?.id ?? "");
    setDescription(item.description ?? "");
    setSku(item.sku ?? "");
    setUnit(item.unit ?? "");
    setCost(item.cost?.toString() ?? "");
    setPrice(item.price?.toString() ?? "");
    setTrackStock(item.trackStock);
    setIsActive(item.isActive);

    setCurrentStock(item.currentStock);
  }, [item]);

  if (!open || !item) {
    return null;
  }

  const itemId = item.id;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/catalog/items/${itemId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type,
            name,
            categoryId,
            description,
            sku,
            unit,
            cost,
            price,
            trackStock,
            isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ?? "No se pudo actualizar el ítem."
        );
        return;
      }

      onClose();
      router.refresh();
    } catch {
      setError("Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm">
        <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Editar ítem
              </h2>

              <p className="mt-1 text-sm text-neutral-500">
                Modificá la información del producto o servicio.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100"
            >
              <X size={19} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-5"
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-neutral-700">
                Tipo
              </label>

              <div className="grid grid-cols-2 gap-3">
                <TypeButton
                  active={type === "PRODUCT"}
                  onClick={() =>
                    setType("PRODUCT")
                  }
                >
                  Producto
                </TypeButton>

                <TypeButton
                  active={type === "SERVICE"}
                  onClick={() => {
                    setType("SERVICE");
                    setTrackStock(false);
                  }}
                >
                  Servicio
                </TypeButton>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Nombre">
                <input
                  value={name}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  required
                  className={inputClass}
                />
              </Field>

              <Field label="Categoría">
                <select
                  value={categoryId}
                  onChange={(event) =>
                    setCategoryId(event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">
                    Sin categoría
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
              </Field>

              <Field label="SKU">
                <input
                  value={sku}
                  onChange={(event) =>
                    setSku(event.target.value)
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Unidad">
                <input
                  value={unit}
                  onChange={(event) =>
                    setUnit(event.target.value)
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Costo">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={cost}
                  onChange={(event) =>
                    setCost(event.target.value)
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Precio de Venta">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(event) =>
                    setPrice(event.target.value)
                  }
                  className={inputClass}
                />
              </Field>
            </div>

            <Field label="Descripción">
              <textarea
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                rows={3}
                className="w-full resize-none rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
              />
            </Field>

            {type === "PRODUCT" && (
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-neutral-200 p-4">
                <input
                  type="checkbox"
                  checked={trackStock}
                  onChange={(event) =>
                    setTrackStock(event.target.checked)
                  }
                  className="mt-1 h-4 w-4 accent-emerald-700"
                />

                <div>
                  <p className="text-sm font-medium text-neutral-800">
                    Controlar stock
                  </p>

                  <p className="mt-1 text-xs text-neutral-500">
                    Este producto será administrado por inventario.
                  </p>
                </div>
              </label>
            )}

            {type === "PRODUCT" && trackStock && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                  Stock actual
                </p>

                <div className="mt-1 flex items-end gap-2">
                  <p className="text-2xl font-semibold text-slate-900">
                    {formatStock(currentStock)}
                  </p>

                  <p className="pb-1 text-sm text-neutral-500">
                    {unit || "unidades"}
                  </p>
                </div>

                <p className="mt-2 text-xs text-neutral-500">
                  Para modificar esta cantidad utilizá un ajuste de stock.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setShowStockDialog(true)
                  }
                  className="mt-4 h-9 rounded-lg border border-emerald-200 bg-white px-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
                >
                  Ajustar stock
                </button>
              </div>
            )}

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-neutral-200 p-4">
              <div>
                <p className="text-sm font-medium text-neutral-800">
                  Ítem activo
                </p>

                <p className="mt-1 text-xs text-neutral-500">
                  Los ítems inactivos permanecen guardados pero no deberían utilizarse en nuevas operaciones.
                </p>
              </div>

              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) =>
                  setIsActive(event.target.checked)
                }
                className="h-4 w-4 accent-emerald-700"
              />
            </label>

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 border-t border-neutral-100 pt-5">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-neutral-600 hover:bg-neutral-50"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={loading}
                className="h-10 rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {loading
                  ? "Guardando..."
                  : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <AdjustStockDialog
        open={showStockDialog}
        onClose={() =>
          setShowStockDialog(false)
        }
        onAdjusted={(newStock) =>
          setCurrentStock(newStock)
        }
        itemId={item.id}
        itemName={item.name}
        currentStock={currentStock}
        unit={unit || null}
      />
    </>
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
    <div>
      <label className="mb-2 block text-sm font-medium text-neutral-700">
        {label}
      </label>

      {children}
    </div>
  );
}

function TypeButton({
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
      className={`h-11 rounded-xl border text-sm font-medium transition ${
        active
          ? "border-emerald-700 bg-emerald-50 text-emerald-800"
          : "border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50"
      }`}
    >
      {children}
    </button>
  );
}

function formatStock(value: string | number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 3,
  }).format(Number(value));
}

const inputClass =
  "h-12 w-full rounded-xl border border-neutral-300 bg-white px-4 text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";