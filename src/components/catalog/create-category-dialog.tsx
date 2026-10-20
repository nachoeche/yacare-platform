"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function CreateCategoryDialog({
  open,
  onClose,
}: Props) {
  const router = useRouter();

  const [name, setName] = useState("");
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/catalog/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "No se pudo crear la categoría.");
        return;
      }

      setName("");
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
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Nueva categoría
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Organizá mejor los ítems del catálogo.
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

        <form onSubmit={handleSubmit} className="mt-6">
          <label
            htmlFor="categoryName"
            className="mb-2 block text-sm font-medium text-neutral-700"
          >
            Nombre
          </label>

          <input
            id="categoryName"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej. Mobiliario"
            required
            autoFocus
            className="h-12 w-full rounded-xl border border-neutral-300 bg-white px-4 text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
          />

          {error && (
            <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3">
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
              className="h-10 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading ? "Creando..." : "Crear categoría"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}