"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import {
  X,
} from "lucide-react";

import {
  useRouter,
} from "next/navigation";

import type {
  ResourceView,
} from "./types";

type Props = {
  open: boolean;
  resource: ResourceView | null;
  onClose: () => void;
};

type ResourceReleasePolicy =
  | "AUTO"
  | "MANUAL";

const inputClass =
  "h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

const textareaClass =
  "min-h-[110px] w-full resize-none rounded-xl border border-neutral-300 bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 caret-emerald-700 outline-none transition focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10";

export function EditResourceDialog({
  open,
  resource,
  onClose,
}: Props) {
  const router = useRouter();

  const [
    name,
    setName,
  ] = useState("");

  const [
    description,
    setDescription,
  ] = useState("");

  const [
    type,
    setType,
  ] = useState("");

  const [
    unit,
    setUnit,
  ] = useState("");

  const [
    cost,
    setCost,
  ] = useState("");

  const [
    price,
    setPrice,
  ] = useState("");

  const [
    capacity,
    setCapacity,
  ] = useState("");

  const [
    capacityUnit,
    setCapacityUnit,
  ] = useState("");

  const [
    totalQuantity,
    setTotalQuantity,
  ] = useState("1");

  const [
    releasePolicy,
    setReleasePolicy,
  ] =
    useState<ResourceReleasePolicy>(
      "AUTO"
    );

  const [
    error,
    setError,
  ] = useState("");

  const [
    saving,
    setSaving,
  ] = useState(false);

  useEffect(() => {
    if (!resource) {
      return;
    }

    setName(
      resource.name
    );

    setDescription(
      resource.description ??
        ""
    );

    setType(
      resource.type ??
        ""
    );

    setUnit(
      resource.unit ??
        ""
    );

    setCost(
      resource.cost ??
        ""
    );

    setPrice(
      resource.price ??
        ""
    );

    setCapacity(
      resource.capacity ??
        ""
    );

    setCapacityUnit(
      resource.capacityUnit ??
        ""
    );

    setTotalQuantity(
      resource.totalQuantity ??
        "1"
    );

    setReleasePolicy(
      resource.releasePolicy
    );

    setError("");
  }, [
    resource,
  ]);

  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose: handleClose,
    disabled: saving,
  });

  if (
    !open ||
    !resource
  ) {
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
    event:
      FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!resource) {
      return;
    }

    const normalizedName =
      name.trim();

    if (!normalizedName) {
      setError(
        "El nombre del recurso es obligatorio."
      );

      return;
    }

    const parsedCost =
      cost.trim() === ""
        ? undefined
        : Number(cost);

    const parsedPrice =
      price.trim() === ""
        ? undefined
        : Number(price);

    const parsedCapacity =
      capacity.trim() === ""
        ? undefined
        : Number(capacity);

    const parsedTotalQuantity =
      totalQuantity.trim() === ""
        ? undefined
        : Number(
            totalQuantity
          );

    if (
      parsedCost !==
        undefined &&
      (
        Number.isNaN(
          parsedCost
        ) ||
        parsedCost < 0
      )
    ) {
      setError(
        "El costo debe ser un número mayor o igual a 0."
      );

      return;
    }

    if (
      parsedPrice !==
        undefined &&
      (
        Number.isNaN(
          parsedPrice
        ) ||
        parsedPrice < 0
      )
    ) {
      setError(
        "El precio debe ser un número mayor o igual a 0."
      );

      return;
    }

    if (
      parsedCapacity !==
        undefined &&
      (
        Number.isNaN(
          parsedCapacity
        ) ||
        parsedCapacity < 0
      )
    ) {
      setError(
        "La capacidad debe ser un número mayor o igual a 0."
      );

      return;
    }

    if (
      parsedTotalQuantity !==
        undefined &&
      (
        Number.isNaN(
          parsedTotalQuantity
        ) ||
        parsedTotalQuantity < 0
      )
    ) {
      setError(
        "La cantidad total debe ser un número mayor o igual a 0."
      );

      return;
    }

    setSaving(true);
    setError("");

    try {
      const response =
        await fetch(
          `/api/resources/${resource.id}`,
          {
            method: "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                name:
                  normalizedName,

                description:
                  description.trim(),

                type:
                  type.trim(),

                unit:
                  unit.trim(),

                cost:
                  parsedCost,

                price:
                  parsedPrice,

                capacity:
                  parsedCapacity,

                capacityUnit:
                  capacityUnit.trim(),

                totalQuantity:
                  parsedTotalQuantity,

                releasePolicy,

                isActive:
                  resource.isActive,
              }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo actualizar el recurso."
        );

        return;
      }

      onClose();

      router.refresh();
    } catch {
      setError(
        "Ocurrió un error inesperado al actualizar el recurso."
      );
    } finally {
      setSaving(
        false
      );
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={handleBackdropMouseDown}>
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-neutral-100 bg-white px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Editar recurso
            </h2>

            <p className="mt-1 text-sm text-neutral-500">
              Modificá la información del recurso.
            </p>
          </div>

          <button
            type="button"
            onClick={
              handleClose
            }
            disabled={
              saving
            }
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        <form
          onSubmit={
            handleSubmit
          }
          className="p-6"
        >
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Nombre *
              </label>

              <input
                value={
                  name
                }
                onChange={(
                  event
                ) =>
                  setName(
                    event.target.value
                  )
                }
                className={
                  inputClass
                }
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Tipo
              </label>

              <input
                value={
                  type
                }
                onChange={(
                  event
                ) =>
                  setType(
                    event.target.value
                  )
                }
                className={
                  inputClass
                }
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Unidad
              </label>

              <input
                value={
                  unit
                }
                onChange={(
                  event
                ) =>
                  setUnit(
                    event.target.value
                  )
                }
                className={
                  inputClass
                }
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Costo
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={
                  cost
                }
                onChange={(
                  event
                ) =>
                  setCost(
                    event.target.value
                  )
                }
                className={
                  inputClass
                }
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Precio
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={
                  price
                }
                onChange={(
                  event
                ) =>
                  setPrice(
                    event.target.value
                  )
                }
                className={
                  inputClass
                }
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Cantidad total
              </label>

              <input
                type="number"
                min="0"
                step="0.001"
                value={
                  totalQuantity
                }
                onChange={(
                  event
                ) =>
                  setTotalQuantity(
                    event.target.value
                  )
                }
                className={
                  inputClass
                }
              />

              <p className="mt-1.5 text-xs leading-5 text-neutral-400">
                Cantidad física o capacidad base antes de considerar reservas.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Política de liberación
              </label>

              <select
                value={
                  releasePolicy
                }
                onChange={(
                  event
                ) =>
                  setReleasePolicy(
                    event.target
                      .value as ResourceReleasePolicy
                  )
                }
                className={
                  inputClass
                }
              >
                <option value="AUTO">
                  Automática
                </option>

                <option value="MANUAL">
                  Manual
                </option>
              </select>

              <p className="mt-1.5 text-xs leading-5 text-neutral-400">
                Automática: vuelve a estar disponible al finalizar su uso.
                Manual: requiere habilitación posterior.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Capacidad por unidad
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={
                  capacity
                }
                onChange={(
                  event
                ) =>
                  setCapacity(
                    event.target.value
                  )
                }
                className={
                  inputClass
                }
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Unidad de capacidad
              </label>

              <input
                value={
                  capacityUnit
                }
                onChange={(
                  event
                ) =>
                  setCapacityUnit(
                    event.target.value
                  )
                }
                className={
                  inputClass
                }
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-neutral-700">
                Descripción
              </label>

              <textarea
                value={
                  description
                }
                onChange={(
                  event
                ) =>
                  setDescription(
                    event.target.value
                  )
                }
                className={
                  textareaClass
                }
              />
            </div>
          </div>

          {error && (
            <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="sticky bottom-0 -mx-6 -mb-6 mt-7 flex flex-col-reverse gap-3 border-t border-neutral-100 bg-white px-6 py-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={
                handleClose
              }
              disabled={
                saving
              }
              className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={
                saving
              }
              className="h-10 w-full rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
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