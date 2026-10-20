"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";

import type {
  ClientView,
} from "./types";

type Props = {
  open: boolean;
  client: ClientView | null;
  onClose: () => void;
};

const inputClass =
  "h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

const textareaClass =
  "min-h-[110px] w-full resize-none rounded-xl border border-neutral-300 bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

export function EditClientDialog({
  open,
  client,
  onClose,
}: Props) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!client) {
      return;
    }

    setName(client.name);
    setLegalName(client.legalName ?? "");
    setTaxId(client.taxId ?? "");
    setEmail(client.email ?? "");
    setPhone(client.phone ?? "");
    setAddress(client.address ?? "");
    setCity(client.city ?? "");
    setNotes(client.notes ?? "");
    setError("");
  }, [client]);

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: handleClose,
    disabled: saving,
  });

  if (!open || !client) {
    return null;
  }

  function handleClose() {
    if (saving) {
      return;
    }

    setError("");
    onClose();
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    if (!client) {
        return;
    }

    const normalizedName = name.trim();

    if (!normalizedName) {
      setError(
        "El nombre del cliente es obligatorio."
      );
      return;
    }

    if (
      email.trim() &&
      !isValidEmail(email.trim())
    ) {
      setError(
        "Ingresá un correo electrónico válido."
      );
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        `/api/clients/${client.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: normalizedName,
            legalName: legalName.trim(),
            taxId: taxId.trim(),
            email: email.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            notes: notes.trim(),
            isActive: client.isActive,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo actualizar el cliente."
        );
        return;
      }

      onClose();
      router.refresh();
    } catch {
      setError(
        "Ocurrió un error inesperado al actualizar el cliente."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={handleBackdropMouseDown}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-neutral-100 bg-white px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Editar cliente
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Modificá la información del cliente.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6"
        >
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Nombre *
              </label>

              <input
                value={name}
                placeholder="Ej. Juan Pérez o Empresa X"
                onChange={(event) =>
                  setName(event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Razón social
              </label>

              <input
                value={legalName}
                placeholder="Ej. Empresa X S.A."
                onChange={(event) =>
                  setLegalName(event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                CUIT / Identificación fiscal
              </label>

              <input
                value={taxId}
                placeholder="Ej. 30-12345678-9"
                onChange={(event) =>
                  setTaxId(event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Email
              </label>

              <input
                type="email"
                value={email}
                placeholder="cliente@empresa.com"
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Teléfono
              </label>

              <input
                value={phone}
                placeholder="Ej. +54 11 1234-5678"
                onChange={(event) =>
                  setPhone(event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Dirección
              </label>

              <input
                value={address}
                placeholder="Ej. Av. Corrientes 1234"
                onChange={(event) =>
                  setAddress(event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Ciudad
              </label>

              <input
                value={city}
                placeholder="Ej. CABA"
                onChange={(event) =>
                  setCity(event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Notas
              </label>

              <textarea
                value={notes}
                placeholder="Información adicional sobre el cliente..."
                onChange={(event) =>
                  setNotes(event.target.value)
                }
                className={textareaClass}
              />
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mt-7 flex justify-end gap-3 border-t border-neutral-100 pt-5">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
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

function isValidEmail(
  email: string
) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    email
  );
}