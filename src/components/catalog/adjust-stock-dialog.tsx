"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  onAdjusted: (newStock: number) => void;
  itemId: string;
  itemName: string;
  currentStock: string | number;
  unit: string | null;
};

export function AdjustStockDialog({
  open,
  onClose,
  onAdjusted,
  itemId,
  itemName,
  currentStock,
  unit,
}: Props) {
  const router = useRouter();

  const [targetStock, setTargetStock] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setTargetStock(currentStock.toString());
      setNote("");
      setError("");
    }
  }, [open, currentStock]);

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
      const response = await fetch(
        `/api/catalog/items/${itemId}/stock`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            targetStock,
            note,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ?? "No se pudo ajustar el stock."
        );
        return;
      }

      onAdjusted(Number(data.currentStock));
      onClose();
      router.refresh();
    } catch {
      setError("Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm" onMouseDown={handleBackdropMouseDown}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Ajustar stock
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              {itemName}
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

        <div className="mt-6 rounded-xl bg-neutral-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
            Stock actual
          </p>

          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {formatStock(currentStock)}{" "}
            <span className="text-sm font-normal text-neutral-500">
              {unit ?? "unidades"}
            </span>
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700">
              Nueva cantidad
            </label>

            <input
              type="number"
              min="0"
              step="0.001"
              value={targetStock}
              onChange={(event) =>
                setTargetStock(event.target.value)
              }
              required
              className="h-12 w-full rounded-xl border border-neutral-300 bg-white px-4 text-neutral-900 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-neutral-700">
              Motivo
            </label>

            <textarea
              value={note}
              onChange={(event) =>
                setNote(event.target.value)
              }
              placeholder="Ej. Recuento físico de depósito"
              rows={3}
              className="w-full resize-none rounded-xl border border-neutral-300 bg-white px-4 py-3 text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
            />
          </div>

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
                ? "Ajustando..."
                : "Guardar ajuste"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function formatStock(value: string | number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 3,
  }).format(Number(value));
}