"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import {
  FormEvent,
  useState,
} from "react";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";

type Props = {
  open: boolean;
  onClose: () => void;
};

const inputClass =
  "h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

const textareaClass =
  "min-h-[110px] w-full resize-none rounded-xl border border-neutral-300 bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

export function CreateClientDialog({
  open,
  onClose,
}: Props) {
  const router = useRouter();

  const [name, setName] =
    useState("");

  const [legalName, setLegalName] =
    useState("");

  const [taxId, setTaxId] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [phone, setPhone] =
    useState("");

  const [address, setAddress] =
    useState("");

  const [city, setCity] =
    useState("");

  const [notes, setNotes] =
    useState("");

  const [error, setError] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: handleClose,
    disabled: saving,
  });

  if (!open) {
    return null;
  }

  function resetForm() {
    setName("");
    setLegalName("");
    setTaxId("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCity("");
    setNotes("");
    setError("");
  }

  function handleClose() {
    if (saving) {
      return;
    }

    resetForm();
    onClose();
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const normalizedName =
      name.trim();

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
        "/api/clients",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            name: normalizedName,
            legalName:
              legalName.trim(),
            taxId:
              taxId.trim(),
            email:
              email.trim(),
            phone:
              phone.trim(),
            address:
              address.trim(),
            city:
              city.trim(),
            notes:
              notes.trim(),
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo crear el cliente."
        );
        return;
      }

      resetForm();
      onClose();

      router.refresh();
    } catch {
      setError(
        "Ocurrió un error inesperado al crear el cliente."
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
              Nuevo cliente
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Cargá la información básica del cliente.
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
                onChange={(event) =>
                  setName(
                    event.target.value
                  )
                }
                placeholder="Ej. Juan Pérez o Empresa X"
                className={inputClass}
                autoFocus
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Razón social
              </label>

              <input
                value={legalName}
                onChange={(event) =>
                  setLegalName(
                    event.target.value
                  )
                }
                placeholder="Ej. Empresa X S.A."
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                CUIT / Identificación fiscal
              </label>

              <input
                value={taxId}
                onChange={(event) =>
                  setTaxId(
                    event.target.value
                  )
                }
                placeholder="Ej. 30-12345678-9"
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
                onChange={(event) =>
                  setEmail(
                    event.target.value
                  )
                }
                placeholder="cliente@empresa.com"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Teléfono
              </label>

              <input
                value={phone}
                onChange={(event) =>
                  setPhone(
                    event.target.value
                  )
                }
                placeholder="Ej. +54 11 1234-5678"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Dirección
              </label>

              <input
                value={address}
                onChange={(event) =>
                  setAddress(
                    event.target.value
                  )
                }
                placeholder="Ej. Av. Corrientes 1234"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Ciudad
              </label>

              <input
                value={city}
                onChange={(event) =>
                  setCity(
                    event.target.value
                  )
                }
                placeholder="Ej. CABA"
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Notas
              </label>

              <textarea
                value={notes}
                onChange={(event) =>
                  setNotes(
                    event.target.value
                  )
                }
                placeholder="Información adicional sobre el cliente..."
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
                : "Crear cliente"}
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