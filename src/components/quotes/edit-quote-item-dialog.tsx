"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import type {
  QuoteDetailView,
  QuoteItemView,
} from "./types";

type Props = {
  open: boolean;
  quote: QuoteDetailView;
  item: QuoteItemView | null;
  onClose: () => void;
};

export function EditQuoteItemDialog({
  open,
  quote,
  item,
  onClose,
}: Props) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("");

  const [quantity, setQuantity] = useState("1");
  const [unitCost, setUnitCost] = useState("0");
  const [unitPrice, setUnitPrice] = useState("0");
  const [pricingMode, setPricingMode] = useState<"PER_UNIT" | "PER_DAY" | "PER_PERSON" | "PER_SERVICE" | "FIXED">("PER_UNIT");
  const [pricingMultiplier, setPricingMultiplier] = useState("1");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !item) {
      return;
    }

    setName(item.name);
    setDescription(item.description ?? "");
    setUnit(item.unit ?? "");

    setQuantity(String(item.quantity));
    setUnitCost(String(item.unitCost));
    setUnitPrice(String(item.unitPrice));
    setPricingMode(item.pricingModeSnapshot ?? "PER_UNIT");
    setPricingMultiplier(String(item.pricingMultiplierSnapshot ?? 1));

    setError(null);
  }, [open, item]);

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: handleClose,
    disabled: saving,
  });

  if (!open || !item) {
    return null;
  }

  const currentItem = item;

  function handleClose() {
    if (saving) {
      return;
    }

    onClose();
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError(null);

    const parsedQuantity = Number(quantity);
    const parsedCost = Number(unitCost);
    const parsedPrice = Number(unitPrice);
    const parsedMultiplier = Number(pricingMultiplier);

    if (!name.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }

    if (
      !Number.isFinite(parsedQuantity) ||
      parsedQuantity <= 0
    ) {
      setError(
        "La cantidad debe ser mayor a cero."
      );
      return;
    }

    if (
      !Number.isFinite(parsedCost) ||
      parsedCost < 0
    ) {
      setError(
        "El costo debe ser mayor o igual a cero."
      );
      return;
    }

    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0
    ) {
      setError(
        "El precio debe ser mayor o igual a cero."
      );
      return;
    }

    if (!Number.isFinite(parsedMultiplier) || parsedMultiplier <= 0) {
      setError("El multiplicador de tarifa debe ser mayor a cero.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `/api/quotes/${quote.id}/items/${currentItem.id}`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name,
            description,
            unit,

            quantity: parsedQuantity,

            unitCost: parsedCost,
            unitPrice: parsedPrice,
            pricingModeSnapshot: pricingMode,
            pricingMultiplierSnapshot: parsedMultiplier,

            position: currentItem.position,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo actualizar el ítem."
        );
        return;
      }

      onClose();
      router.refresh();
    } catch {
      setError(
        "Ocurrió un error inesperado al actualizar el ítem."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={handleBackdropMouseDown}>
      <div className="w-full max-w-xl rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Editar componente
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Los cambios afectan solamente a este presupuesto.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-6"
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Nombre
            </label>

            <input
              type="text"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Descripción
            </label>

            <textarea
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              rows={3}
              className="w-full resize-none rounded-xl border border-neutral-300 px-3 py-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Cantidad
              </label>

              <input
                type="number"
                min="0.001"
                step="0.001"
                value={quantity}
                onChange={(event) =>
                  setQuantity(event.target.value)
                }
                className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Unidad
              </label>

              <input
                type="text"
                value={unit}
                onChange={(event) =>
                  setUnit(event.target.value)
                }
                placeholder="unidad, jornada, kg..."
                className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Costo unitario
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={unitCost}
                onChange={(event) =>
                  setUnitCost(event.target.value)
                }
                className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Precio unitario
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={unitPrice}
                onChange={(event) =>
                  setUnitPrice(event.target.value)
                }
                className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
            Esta edición modifica el snapshot del presupuesto.
            El producto, servicio o recurso maestro no será alterado.
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Modalidad</label>
              <select value={pricingMode} onChange={(event)=>setPricingMode(event.target.value as typeof pricingMode)} className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100">
                <option value="PER_UNIT">Por unidad</option>
                <option value="PER_DAY">Por día</option>
                <option value="PER_PERSON">Por persona</option>
                <option value="PER_SERVICE">Por servicio</option>
                <option value="FIXED">Precio fijo</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">{pricingMode === "PER_DAY" ? "Días" : "Multiplicador"}</label>
              <input type="number" min="0.001" step="0.001" value={pricingMultiplier} onChange={(event)=>setPricingMultiplier(event.target.value)} disabled={pricingMode !== "PER_DAY"} className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none disabled:bg-neutral-50 disabled:text-neutral-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"/>
              <p className="mt-1 text-xs text-neutral-400">{pricingMode === "PER_DAY" ? "Cantidad × precio × días." : "Solo se utiliza actualmente para tarifas por día."}</p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-neutral-200 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-xl bg-emerald-800 px-5 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:opacity-50"
            >
              {saving
                ? "Guardando..."
                : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}