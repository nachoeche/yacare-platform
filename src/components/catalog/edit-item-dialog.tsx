"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, PackageOpen, RotateCcw, ShoppingBasket, X } from "lucide-react";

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
  operationalType: "CONSUMABLE" | "RETURNABLE" | "NON_STOCK" | null;
  sku: string | null;
  unit: string | null;
  cost: string | number | null;
  price: string | number | null;
  minStock: string | number | null;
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

  const [type, setType] = useState<"PRODUCT" | "SERVICE">("PRODUCT");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [sku, setSku] = useState("");
  const [unit, setUnit] = useState("");
  const [cost, setCost] = useState("");
  const [price, setPrice] = useState("");
  const [minStock, setMinStock] = useState("");
  const [operationalType, setOperationalType] =
    useState<"CONSUMABLE" | "RETURNABLE" | "NON_STOCK">("NON_STOCK");
  const trackStock = operationalType !== "NON_STOCK";
  const [isActive, setIsActive] = useState(true);
  const [currentStock, setCurrentStock] = useState<string | number>(0);
  const [showStockDialog, setShowStockDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!item) return;

    setType(item.type);
    setName(item.name);
    setCategoryId(item.category?.id ?? "");
    setDescription(item.description ?? "");
    setSku(item.sku ?? "");
    setUnit(item.unit ?? "");
    setCost(item.cost?.toString() ?? "");
    setPrice(item.price?.toString() ?? "");
    setMinStock(item.minStock?.toString() ?? "");
    setOperationalType(
      item.type === "PRODUCT"
        ? item.operationalType ?? (item.trackStock ? "CONSUMABLE" : "NON_STOCK")
        : "NON_STOCK"
    );
    setIsActive(item.isActive);
    setCurrentStock(item.currentStock);
  }, [item]);

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: onClose,
    disabled: loading || showStockDialog,
  });

  if (!open || !item) {
    return null;
  }

  const itemId = item.id;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/catalog/items/${itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          name,
          categoryId,
          description,
          sku,
          unit,
          cost,
          price,
          operationalType: type === "PRODUCT" ? operationalType : undefined,
          minStock: type === "PRODUCT" && trackStock ? minStock : "",
          trackStock,
          isActive,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "No se pudo actualizar el ítem.");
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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm" onMouseDown={handleBackdropMouseDown}>
        <div className="max-h-[92dvh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="flex items-start justify-between border-b border-neutral-100 px-6 py-5">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Editar ítem</h2>
              <p className="mt-1 text-sm text-neutral-500">
                Modificá la información del producto o servicio.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              title="Cerrar"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-neutral-100"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex max-h-[calc(92dvh-86px)] flex-col">
            <div className="grid gap-6 overflow-y-auto px-6 py-5 lg:grid-cols-[minmax(0,1fr)_310px]">
              <div className="space-y-6">
                <Section title="Información general">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-neutral-700">
                      Tipo
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <TypeButton active={type === "PRODUCT"} onClick={() => setType("PRODUCT")}>
                        Producto
                      </TypeButton>
                      <TypeButton
                        active={type === "SERVICE"}
                        onClick={() => {
                          setType("SERVICE");
                          setOperationalType("NON_STOCK");
                          setMinStock("");
                        }}
                      >
                        Servicio
                      </TypeButton>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nombre">
                      <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Categoría">
                      <select
                        value={categoryId}
                        onChange={(event) => setCategoryId(event.target.value)}
                        className={inputClass}
                      >
                        <option value="">Sin categoría</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="SKU">
                      <input
                        value={sku}
                        onChange={(event) => setSku(event.target.value)}
                        placeholder="Ej. MES-001"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Unidad">
                      <input
                        value={unit}
                        onChange={(event) => setUnit(event.target.value)}
                        placeholder="Ej. unidad, kg, hora..."
                        className={inputClass}
                      />
                    </Field>
                  </div>

                  <Field label="Descripción">
                    <textarea
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      rows={3}
                      placeholder="Descripción opcional..."
                      className={textareaClass}
                    />
                  </Field>
                </Section>

                <Section title="Comercial">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Costo">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={cost}
                        onChange={(event) => setCost(event.target.value)}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Precio de venta">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={price}
                        onChange={(event) => setPrice(event.target.value)}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </Section>
              </div>

              <div className="space-y-5">
                {type === "PRODUCT" ? (
                  <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4">
                    <div className="flex items-center gap-2">
                      <Boxes size={18} className="text-emerald-700" />
                      <h3 className="font-semibold text-slate-900">Inventario</h3>
                    </div>

                    <div className="mt-4 space-y-2">
                      <OperationalTypeOption
                        active={operationalType === "CONSUMABLE"}
                        icon={<ShoppingBasket size={17} />}
                        title="Consumible"
                        description="Se descuenta al completar la operación."
                        onClick={() => setOperationalType("CONSUMABLE")}
                      />
                      <OperationalTypeOption
                        active={operationalType === "RETURNABLE"}
                        icon={<RotateCcw size={17} />}
                        title="Retornable"
                        description="Se reserva y vuelve a estar disponible al finalizar."
                        onClick={() => setOperationalType("RETURNABLE")}
                      />
                      <OperationalTypeOption
                        active={operationalType === "NON_STOCK"}
                        icon={<PackageOpen size={17} />}
                        title="Sin stock"
                        description="No controla existencias físicas."
                        onClick={() => {
                          setOperationalType("NON_STOCK");
                          setMinStock("");
                        }}
                      />
                    </div>

                    {trackStock ? (
                      <div className="mt-4 space-y-4">
                        <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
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
                          <button
                            type="button"
                            onClick={() => setShowStockDialog(true)}
                            className="mt-3 h-9 rounded-lg border border-emerald-200 bg-white px-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50"
                          >
                            Ajustar stock
                          </button>
                        </div>

                        <Field label="Stock mínimo">
                          <input
                            type="number"
                            min="0"
                            step="0.001"
                            value={minStock}
                            onChange={(event) => setMinStock(event.target.value)}
                            placeholder="Ej. 10"
                            className={inputClass}
                          />
                          <p className="mt-2 text-xs text-neutral-500">
                            Define cuándo el producto aparece como stock bajo.
                          </p>
                        </Field>
                      </div>
                    ) : null}
                  </section>
                ) : null}

                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-neutral-200 p-4">
                  <div>
                    <p className="text-sm font-medium text-neutral-800">Ítem activo</p>
                    <p className="mt-1 text-xs text-neutral-500">
                      Los inactivos quedan guardados, pero no se usan en nuevas cargas.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(event) => setIsActive(event.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                </label>
              </div>

              {error ? (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 lg:col-span-2">
                  {error}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 justify-end gap-3 border-t border-neutral-100 bg-white px-6 py-4">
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
                {loading ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <AdjustStockDialog
        open={showStockDialog}
        onClose={() => setShowStockDialog(false)}
        onAdjusted={(newStock) => setCurrentStock(newStock)}
        itemId={item.id}
        itemName={item.name}
        currentStock={currentStock}
        unit={unit || null}
      />
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-neutral-400">
          {title}
        </h3>
        <div className="h-px flex-1 bg-neutral-100" />
      </div>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-neutral-700">{label}</label>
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
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 }).format(Number(value));
}

function OperationalTypeOption({
  active,
  icon,
  title,
  description,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
        active
          ? "border-emerald-700 bg-emerald-50"
          : "border-neutral-200 bg-white hover:bg-neutral-50"
      }`}
    >
      <span className={active ? "text-emerald-700" : "text-neutral-500"}>{icon}</span>
      <span>
        <span className="block text-sm font-medium text-slate-900">{title}</span>
        <span className="mt-0.5 block text-xs leading-5 text-neutral-500">{description}</span>
      </span>
    </button>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

const textareaClass =
  "w-full resize-none rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";
