"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { PackageOpen, RotateCcw, ShoppingBasket, X } from "lucide-react";

type Category = {
  id: string;
  name: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  categories: Category[];
};

export function CreateItemDialog({
  open,
  onClose,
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
  const [operationalType, setOperationalType] =
    useState<"CONSUMABLE" | "RETURNABLE" | "NON_STOCK">("NON_STOCK");
  const trackStock = operationalType !== "NON_STOCK";
  const [initialStock, setInitialStock] = useState("");
  const [minStock, setMinStock] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: onClose,
    disabled: loading,
  });

  if (!open) {
    return null;
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/catalog/items", {
        method: "POST",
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
          operationalType: type === "PRODUCT" ? operationalType : undefined,
          trackStock,
          initialStock,
          minStock,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "No se pudo crear el ítem.");
        return;
      }

      setType("PRODUCT");
      setName("");
      setCategoryId("");
      setDescription("");
      setSku("");
      setUnit("");
      setCost("");
      setPrice("");
      setOperationalType("NON_STOCK");
      setInitialStock("");
      setMinStock("");

      onClose();
      router.refresh();
    } catch {
      setError("Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm" onMouseDown={handleBackdropMouseDown}>
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-neutral-100 px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Nuevo ítem
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Agregá un producto o servicio al catálogo.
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
          <div className="space-y-6 overflow-y-auto px-6 py-5">
            <Section title="Información general">
              <div>
                <label className="mb-2 block text-sm font-medium text-neutral-700">
                  Tipo
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <TypeButton
                    active={type === "PRODUCT"}
                    onClick={() => setType("PRODUCT")}
                  >
                    Producto
                  </TypeButton>
                  <TypeButton
                    active={type === "SERVICE"}
                    onClick={() => {
                      setType("SERVICE");
                      setOperationalType("NON_STOCK");
                      setInitialStock("");
                      setMinStock("");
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
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Ej. Mesa plegable"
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
                  placeholder="Descripción opcional..."
                  rows={3}
                  className={textareaClass}
                />
              </Field>
            </Section>

            <Section title="Comercial">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Costo">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={cost}
                    onChange={(event) => setCost(event.target.value)}
                    placeholder="0,00"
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
                    placeholder="0,00"
                    className={inputClass}
                  />
                </Field>
              </div>
            </Section>

            {type === "PRODUCT" ? (
              <Section title="Inventario">
                <div>
                  <label className="mb-2 block text-sm font-medium text-neutral-700">
                    Comportamiento operativo
                  </label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <OperationalTypeButton
                      active={operationalType === "CONSUMABLE"}
                      icon={<ShoppingBasket size={18} />}
                      title="Consumible"
                      description="Se descuenta definitivamente al completar una operación."
                      onClick={() => setOperationalType("CONSUMABLE")}
                    />
                    <OperationalTypeButton
                      active={operationalType === "RETURNABLE"}
                      icon={<RotateCcw size={18} />}
                      title="Retornable"
                      description="Se reserva para la operación y vuelve a estar disponible al finalizar."
                      onClick={() => setOperationalType("RETURNABLE")}
                    />
                    <OperationalTypeButton
                      active={operationalType === "NON_STOCK"}
                      icon={<PackageOpen size={18} />}
                      title="Sin stock"
                      description="Producto comercial sin control de existencias físicas."
                      onClick={() => {
                        setOperationalType("NON_STOCK");
                        setInitialStock("");
                        setMinStock("");
                      }}
                    />
                  </div>
                </div>

                {trackStock ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Stock inicial">
                      <input
                        type="number"
                        min="0"
                        step="0.001"
                        value={initialStock}
                        onChange={(event) => setInitialStock(event.target.value)}
                        placeholder="Ej. 25"
                        className={inputClass}
                      />
                      <p className="mt-2 text-xs text-neutral-500">
                        Genera el movimiento inicial del producto.
                      </p>
                    </Field>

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
                        Se usa para identificar productos con stock bajo.
                      </p>
                    </Field>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl bg-neutral-50 px-4 py-3 text-sm text-neutral-500">
                    <PackageOpen size={18} className="shrink-0" />
                    Este producto no controla existencias físicas.
                  </div>
                )}
              </Section>
            ) : null}

            {error ? (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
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
              {loading ? "Guardando..." : "Crear ítem"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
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

function OperationalTypeButton({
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
      className={`rounded-xl border p-4 text-left transition ${
        active
          ? "border-emerald-700 bg-emerald-50"
          : "border-neutral-200 bg-white hover:bg-neutral-50"
      }`}
    >
      <div className={active ? "text-emerald-700" : "text-neutral-500"}>{icon}</div>
      <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-xs leading-5 text-neutral-500">{description}</p>
    </button>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

const textareaClass =
  "w-full resize-none rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";
