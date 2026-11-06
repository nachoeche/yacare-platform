"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import type {
  QuoteBuilderOptions,
} from "./types";

type Props = {
  open: boolean;
  options: QuoteBuilderOptions;
  onClose: () => void;
};

export function CreateQuoteDialog({
  open,
  options,
  onClose,
}: Props) {
  const router = useRouter();

  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [priceListId, setPriceListId] = useState(options.priceLists?.find((item) => item.isDefault)?.id ?? "");
  const [pricingDate, setPricingDate] = useState(new Date().toISOString().slice(0, 10));
  const [currency, setCurrency] = useState(options.currencies?.find((item) => item.isBase)?.code ?? "ARS");
  const [internalNotes, setInternalNotes] = useState("");
  const [commercialNotes, setCommercialNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: handleClose,
    disabled: saving,
  });

  if (!open) {
    return null;
  }

  function resetForm() {
    setClientId("");
    setTitle("");
    setDescription("");
    setValidUntil("");
    setPriceListId(options.priceLists?.find((item) => item.isDefault)?.id ?? "");
    setPricingDate(new Date().toISOString().slice(0, 10));
    setCurrency(options.currencies?.find((item) => item.isBase)?.code ?? "ARS");
    setInternalNotes("");
    setCommercialNotes("");
    setError(null);
  }

  function handleClose() {
    if (saving) {
      return;
    }

    resetForm();
    onClose();
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError(null);

    if (!clientId) {
      setError("Seleccioná un cliente.");
      return;
    }

    if (!title.trim()) {
      setError("Ingresá un título para el presupuesto.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          clientId,
          title,
          description,
          validUntil: validUntil || null,
          priceListId: priceListId || null,
          pricingDate: pricingDate ? new Date(pricingDate + "T12:00:00").toISOString() : null,
          currency,
          internalNotes,
          commercialNotes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo crear el presupuesto."
        );
        return;
      }

      resetForm();
      onClose();

      router.push(
        `/dashboard/quotes/${data.id}`
      );

      router.refresh();
    } catch {
      setError(
        "Ocurrió un error inesperado al crear el presupuesto."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={handleBackdropMouseDown}>
      <div className="w-full max-w-2xl rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Nuevo presupuesto
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Creá la propuesta y después agregá packs,
              productos, servicios o recursos.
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
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Cliente
              </label>

              <select
                value={clientId}
                onChange={(event) =>
                  setClientId(event.target.value)
                }
                className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="">
                  Seleccionar cliente
                </option>

                {options.clients.map((client) => (
                  <option
                    key={client.id}
                    value={client.id}
                  >
                    {client.name}
                    {client.legalName
                      ? ` · ${client.legalName}`
                      : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Título
              </label>

              <input
                type="text"
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                placeholder="Ej. Evento corporativo - 100 personas"
                className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Descripción
              </label>

              <textarea
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                rows={3}
                placeholder="Descripción general de la propuesta..."
                className="w-full resize-none rounded-xl border border-neutral-300 px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Válido hasta
              </label>

              <input
                type="date"
                value={validUntil}
                onChange={(event) =>
                  setValidUntil(event.target.value)
                }
                className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Lista de precios</label>
              <select value={priceListId} onChange={(event)=>setPriceListId(event.target.value)} className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100">
                <option value="">Predeterminada / precio maestro</option>
                {(options.priceLists ?? []).filter((item)=>item.currency===currency).map((item)=><option key={item.id} value={item.id}>{item.name}{item.isDefault ? " · Default" : ""}</option>)}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Fecha de tarifación</label>
              <input type="date" value={pricingDate} onChange={(event)=>setPricingDate(event.target.value)} className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"/>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Moneda
              </label>

              <select value={currency} onChange={(event)=>{ const next=event.target.value; setCurrency(next); const matching=(options.priceLists ?? []).find((item)=>item.currency===next && item.isDefault); setPriceListId(matching?.id ?? ""); }} className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100">
                {(options.currencies ?? []).map((item)=><option key={item.id} value={item.code}>{item.code} · {item.name}</option>)}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Notas internas
              </label>

              <textarea
                value={internalNotes}
                onChange={(event) =>
                  setInternalNotes(event.target.value)
                }
                rows={3}
                placeholder="Sólo visibles internamente..."
                className="w-full resize-none rounded-xl border border-neutral-300 px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Notas comerciales
              </label>

              <textarea
                value={commercialNotes}
                onChange={(event) =>
                  setCommercialNotes(event.target.value)
                }
                rows={3}
                placeholder="Condiciones o información para el cliente..."
                className="w-full resize-none rounded-xl border border-neutral-300 px-3 py-3 text-sm text-slate-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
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
              className="h-10 rounded-xl bg-emerald-800 px-5 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Creando..."
                : "Crear presupuesto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}