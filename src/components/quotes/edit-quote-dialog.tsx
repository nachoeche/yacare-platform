"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

import type {
  QuoteBuilderOptions,
  QuoteDetailView,
} from "./types";

type Props = {
  open: boolean;
  quote: QuoteDetailView;
  options: QuoteBuilderOptions;
  onClose: () => void;
};

export function EditQuoteDialog({
  open,
  quote,
  options,
  onClose,
}: Props) {
  const router = useRouter();

  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [priceListId, setPriceListId] = useState("");
  const [pricingDate, setPricingDate] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [commercialNotes, setCommercialNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setClientId(quote.client.id);
    setTitle(quote.title);
    setDescription(quote.description ?? "");

    setValidUntil(
      quote.validUntil
        ? quote.validUntil.slice(0, 10)
        : ""
    );

    setPriceListId(quote.priceListId ?? "");
    setPricingDate(quote.pricingDate ? quote.pricingDate.slice(0, 10) : new Date().toISOString().slice(0, 10));

    setInternalNotes(quote.internalNotes ?? "");
    setCommercialNotes(quote.commercialNotes ?? "");
    setError(null);
  }, [open, quote]);

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: handleClose,
    disabled: saving,
  });

  if (!open) {
    return null;
  }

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

    if (!clientId) {
      setError("Seleccioná un cliente.");
      return;
    }

    if (!title.trim()) {
      setError("El título es obligatorio.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        `/api/quotes/${quote.id}`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            clientId,
            title,
            description,
            validUntil: validUntil || null,
            currency: quote.currency,
            priceListId: priceListId || null,
            pricingDate: pricingDate ? new Date(pricingDate + "T12:00:00").toISOString() : null,

            finalPrice:
              quote.finalPrice,

            internalNotes,
            commercialNotes,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo actualizar el presupuesto."
        );

        return;
      }

      onClose();
      router.refresh();
    } catch {
      setError(
        "Ocurrió un error inesperado al actualizar el presupuesto."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={handleBackdropMouseDown}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Editar presupuesto
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Modificá los datos generales de la propuesta.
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

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Título
            </label>

            <input
              type="text"
              value={title}
              onChange={(event) =>
                setTitle(event.target.value)
              }
              className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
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
              className="w-full resize-none rounded-xl border border-neutral-300 px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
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

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Lista de precios</label>
              <select value={priceListId} onChange={(event)=>setPriceListId(event.target.value)} className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100">
                <option value="">Predeterminada / precio maestro</option>
                {(options.priceLists ?? []).map((item)=><option key={item.id} value={item.id}>{item.name}{item.isDefault ? " · Default" : ""}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Fecha de tarifación</label>
              <input type="date" value={pricingDate} onChange={(event)=>setPricingDate(event.target.value)} className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"/>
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
                rows={4}
                placeholder="Información interna..."
                className="w-full resize-none rounded-xl border border-neutral-300 px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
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
                rows={4}
                placeholder="Información visible para el cliente..."
                className="w-full resize-none rounded-xl border border-neutral-300 px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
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