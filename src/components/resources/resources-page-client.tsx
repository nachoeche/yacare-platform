"use client";

import {
  Edit3,
  Upload,
  Plus,
  Power,
  Search,
  Trash2,
  Wrench,
} from "lucide-react";

import {
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import Link from "next/link";

import type {
  ResourceView,
} from "./types";

import {
  CreateResourceDialog,
} from "./create-resource-dialog";

import {
  EditResourceDialog,
} from "./edit-resource-dialog";

import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";

type Props = {
  companyName: string;
  resources: ResourceView[];
};

export function ResourcesPageClient({
  companyName,
  resources,
}: Props) {
  const router = useRouter();

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    createDialogOpen,
    setCreateDialogOpen,
  ] = useState(false);

  const [
    selectedResource,
    setSelectedResource,
  ] = useState<ResourceView | null>(
    null
  );

  const [
    changingStatusId,
    setChangingStatusId,
  ] = useState<string | null>(
    null
  );

  const [
    statusMessage,
    setStatusMessage,
  ] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [
    resourcePendingStatusChange,
    setResourcePendingStatusChange,
  ] = useState<ResourceView | null>(
    null
  );

  const [deleteTarget, setDeleteTarget] = useState<ResourceView | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredResources =
    useMemo(() => {
      const normalized =
        search
          .trim()
          .toLowerCase();

      if (!normalized) {
        return resources;
      }

      return resources.filter(
        (resource) =>
          [
            resource.name,
            resource.description,
            resource.type,
            resource.unit,
            resource.capacityUnit,
            releasePolicyLabel(
              resource.releasePolicy
            ),
          ].some((value) =>
            value
              ?.toLowerCase()
              .includes(
                normalized
              )
          )
      );
    }, [
      resources,
      search,
    ]);

  async function handleToggleStatus(
    resource: ResourceView
  ) {
    setChangingStatusId(
      resource.id
    );

    setStatusMessage(null);

    try {
      const response =
        await fetch(
          `/api/resources/${resource.id}`,
          {
            method: "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              isActive:
                !resource.isActive,
            }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        setStatusMessage({
          type: "error",

          text:
            data.error ??
            "No se pudo cambiar el estado del recurso.",
        });

        return;
      }

      setStatusMessage({
        type: "success",

        text: resource.isActive
          ? "Recurso desactivado correctamente."
          : "Recurso activado correctamente.",
      });

      setResourcePendingStatusChange(
        null
      );

      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",

        text:
          "Ocurrió un error inesperado al cambiar el estado del recurso.",
      });
    } finally {
      setChangingStatusId(
        null
      );
    }
  }

  async function handleDeleteResource() {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/resources/${deleteTarget.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo eliminar el recurso.");
      setDeleteTarget(null);
      setStatusMessage({ type: "success", text: "Recurso eliminado definitivamente." });
      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "No se pudo eliminar el recurso.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Recursos
          </h1>

          <p className="mt-1 text-neutral-500">
            Gestioná los recursos de{" "}
            {companyName}.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Link
            href="/dashboard/resources/import"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 sm:w-auto"
          >
            <Upload size={18} />
            Importar archivo
          </Link>

          <button
            type="button"
            onClick={() =>
              setCreateDialogOpen(true)
            }
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800 sm:w-auto"
          >
            <Plus size={18} />
            Nuevo recurso
          </button>
        </div>
      </div>

      <div className="mt-7 rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-neutral-100 p-5 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-md">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
            />

            <input
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Buscar por nombre, tipo, unidad..."
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white pl-10 pr-4 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
            />
          </div>

          <p className="text-sm text-neutral-500">
            {filteredResources.length}{" "}
            {filteredResources.length === 1
              ? "recurso"
              : "recursos"}
          </p>
        </div>

        {filteredResources.length ===
        0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Wrench size={26} />
            </div>

            <h2 className="mt-4 font-semibold text-slate-900">
              {resources.length === 0
                ? "Todavía no hay recursos"
                : "No encontramos recursos"}
            </h2>

            <p className="mt-1 max-w-md text-sm text-neutral-500">
              {resources.length === 0
                ? "Creá el primer recurso para empezar a planificar presupuestos y operaciones."
                : "Probá con otra búsqueda o limpiá el texto ingresado."}
            </p>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {resources.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setCreateDialogOpen(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
                >
                  <Plus size={17} />
                  Nuevo recurso
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50"
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {statusMessage && (
              <div
                className={`mx-5 mt-4 rounded-xl border px-4 py-3 text-sm ${
                  statusMessage.type ===
                  "success"
                    ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                    : "border-red-100 bg-red-50 text-red-700"
                }`}
              >
                {
                  statusMessage.text
                }
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px]">
                <thead className="bg-neutral-50">
                  <tr className="text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                    <th className="px-5 py-3">
                      Recurso
                    </th>

                    <th className="px-5 py-3">
                      Tipo
                    </th>

                    <th className="px-5 py-3">
                      Costo
                    </th>

                    <th className="px-5 py-3">
                      Capacidad
                    </th>

                    <th className="px-5 py-3">
                      Cantidad total
                    </th>

                    <th className="px-5 py-3">
                      Liberación
                    </th>

                    <th className="px-5 py-3">
                      Estado
                    </th>

                    <th className="px-5 py-3 text-right">
                      Acciones
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-neutral-100">
                  {filteredResources.map(
                    (resource) => (
                      <tr
                        key={
                          resource.id
                        }
                        className="transition hover:bg-neutral-50/70"
                      >
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900">
                            {
                              resource.name
                            }
                          </p>

                          {resource.description && (
                            <p className="mt-0.5 max-w-[320px] truncate text-xs text-neutral-500">
                              {
                                resource.description
                              }
                            </p>
                          )}

                          {resource.unit && (
                            <p className="mt-1 text-xs text-neutral-400">
                              Unidad:{" "}
                              {
                                resource.unit
                              }
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          {resource.type ? (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                              {
                                resource.type
                              }
                            </span>
                          ) : (
                            <span className="text-sm text-neutral-400">
                              —
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-neutral-700">
                          {formatCurrency(
                            resource.cost
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-neutral-600">
                          {formatCapacity(
                            resource.capacity,
                            resource.capacityUnit
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm font-medium text-slate-800">
                          {formatQuantity(
                            resource.totalQuantity
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              resource.releasePolicy ===
                              "AUTO"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {releasePolicyLabel(
                              resource.releasePolicy
                            )}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              resource.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-neutral-100 text-neutral-500"
                            }`}
                          >
                            {resource.isActive
                              ? "Activo"
                              : "Inactivo"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              title="Editar recurso"
                              onClick={() =>
                                setSelectedResource(
                                  resource
                                )
                              }
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-slate-900"
                            >
                              <Edit3
                                size={
                                  17
                                }
                              />
                            </button>

                            <button
                              type="button"
                              title={
                                resource.isActive
                                  ? "Desactivar recurso"
                                  : "Activar recurso"
                              }
                              onClick={() =>
                                setResourcePendingStatusChange(
                                  resource
                                )
                              }
                              disabled={
                                changingStatusId ===
                                resource.id
                              }
                              className={`flex h-9 w-9 items-center justify-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                resource.isActive
                                  ? "text-neutral-400 hover:bg-red-50 hover:text-red-600"
                                  : "text-neutral-400 hover:bg-emerald-50 hover:text-emerald-700"
                              }`}
                            >
                              <Power
                                size={
                                  17
                                }
                              />
                            </button>

                            <button
                              type="button"
                              title={resource.canDelete ? "Eliminar recurso" : resource.deleteBlockedReason ?? "Este recurso no se puede eliminar"}
                              onClick={() => {
                                if (!resource.canDelete) return;
                                setDeleteError(null);
                                setDeleteTarget(resource);
                              }}
                              disabled={!resource.canDelete || deletingId === resource.id}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-25"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <CreateResourceDialog
        open={
          createDialogOpen
        }
        onClose={() =>
          setCreateDialogOpen(
            false
          )
        }
      />

      <EditResourceDialog
        open={
          selectedResource !==
          null
        }
        resource={
          selectedResource
        }
        onClose={() =>
          setSelectedResource(
            null
          )
        }
      />

      <DeleteConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar recurso"
        description={deleteTarget ? `Esta acción eliminará definitivamente “${deleteTarget.name}”. No se puede deshacer.` : ""}
        pending={deletingId !== null}
        error={deleteError}
        onClose={() => { if (!deletingId) { setDeleteTarget(null); setDeleteError(null); } }}
        onConfirm={handleDeleteResource}
      />

      {resourcePendingStatusChange && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              {resourcePendingStatusChange.isActive
                ? "Desactivar recurso"
                : "Activar recurso"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-neutral-500">
              {resourcePendingStatusChange.isActive
                ? `¿Querés desactivar ${resourcePendingStatusChange.name}? El recurso seguirá existiendo, pero quedará marcado como inactivo.`
                : `¿Querés volver a activar ${resourcePendingStatusChange.name}?`}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  setResourcePendingStatusChange(
                    null
                  )
                }
                disabled={
                  changingStatusId ===
                  resourcePendingStatusChange.id
                }
                className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() =>
                  handleToggleStatus(
                    resourcePendingStatusChange
                  )
                }
                disabled={
                  changingStatusId ===
                  resourcePendingStatusChange.id
                }
                className={`h-10 w-full rounded-xl px-4 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${
                  resourcePendingStatusChange.isActive
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-700 hover:bg-emerald-800"
                }`}
              >
                {changingStatusId ===
                resourcePendingStatusChange.id
                  ? "Guardando..."
                  : resourcePendingStatusChange.isActive
                    ? "Desactivar"
                    : "Activar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatCurrency(
  value: string | null
) {
  if (!value) {
    return "—";
  }

  const number =
    Number(value);

  if (Number.isNaN(number)) {
    return "—";
  }

  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 2,
    }
  ).format(number);
}

function formatCapacity(
  capacity: string | null,
  unit: string | null
) {
  if (!capacity) {
    return "—";
  }

  const number =
    Number(capacity);

  if (Number.isNaN(number)) {
    return "—";
  }

  const formatted =
    new Intl.NumberFormat(
      "es-AR",
      {
        maximumFractionDigits: 2,
      }
    ).format(number);

  return unit
    ? `${formatted} ${unit}`
    : formatted;
}

function formatQuantity(
  quantity: string | null
) {
  if (!quantity) {
    return "—";
  }

  const number =
    Number(quantity);

  if (Number.isNaN(number)) {
    return "—";
  }

  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits: 3,
    }
  ).format(number);
}

function releasePolicyLabel(
  policy:
    | "AUTO"
    | "MANUAL"
) {
  return policy === "AUTO"
    ? "Automática"
    : "Manual";
}