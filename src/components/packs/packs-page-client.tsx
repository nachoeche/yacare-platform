"use client";

import {
  Boxes,
  Edit3,
  PackagePlus,
  Plus,
  Power,
  Search,
  Trash2,
} from "lucide-react";

import {
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  CreatePackDialog,
} from "./create-pack-dialog";

import {
  EditPackDialog,
} from "./edit-pack-dialog";

import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";

import type {
  PackBuilderOptions,
  PackView,
} from "./types";

type Props = {
  companyName: string;
  packs: PackView[];
  builderOptions: PackBuilderOptions;
};

export function PacksPageClient({
  companyName,
  packs,
  builderOptions,
}: Props) {
  const router = useRouter();

  const [
    createDialogOpen,
    setCreateDialogOpen,
  ] = useState(false);

  const [search, setSearch] =
    useState("");

  const [
    selectedPack,
    setSelectedPack,
  ] = useState<PackView | null>(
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
    packPendingStatusChange,
    setPackPendingStatusChange,
  ] = useState<PackView | null>(
    null
  );

  const [deleteTarget, setDeleteTarget] = useState<PackView | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredPacks =
    useMemo(() => {
      const normalized =
        search
          .trim()
          .toLowerCase();

      if (!normalized) {
        return packs;
      }

      return packs.filter(
        (pack) =>
          [
            pack.name,
            pack.description,
          ].some((value) =>
            value
              ?.toLowerCase()
              .includes(
                normalized
              )
          )
      );
    }, [packs, search]);

  async function handleToggleStatus(
    pack: PackView
  ) {
    setChangingStatusId(
      pack.id
    );

    setStatusMessage(null);

    try {
      const response =
        await fetch(
          `/api/packs/${pack.id}`,
          {
            method: "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              isActive:
                !pack.isActive,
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
            "No se pudo cambiar el estado del pack.",
        });

        return;
      }

      setStatusMessage({
        type: "success",
        text: pack.isActive
          ? "Pack desactivado correctamente."
          : "Pack activado correctamente.",
      });

      setPackPendingStatusChange(
        null
      );

      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text:
          "Ocurrió un error inesperado al cambiar el estado del pack.",
      });
    } finally {
      setChangingStatusId(
        null
      );
    }
  }

  async function handleDeletePack() {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/packs/${deleteTarget.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo eliminar el pack.");
      setDeleteTarget(null);
      setStatusMessage({ type: "success", text: "Pack eliminado definitivamente." });
      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "No se pudo eliminar el pack.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Menús / Packs
          </h1>

          <p className="mt-1 text-neutral-500">
            Creá combinaciones reutilizables
            de productos, servicios,
            recursos y otros packs para{" "}
            {companyName}.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setCreateDialogOpen(true)
          }
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800 sm:w-auto"
        >
          <Plus size={18} />

          Nuevo pack
        </button>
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
              placeholder="Buscar por nombre o descripción..."
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white pl-10 pr-4 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
            />
          </div>

          <p className="text-sm text-neutral-500">
            {filteredPacks.length}{" "}
            packs
          </p>
        </div>

        {filteredPacks.length ===
        0 ? (
          <div className="flex min-h-[340px] flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Boxes size={26} />
            </div>

            <h2 className="mt-4 font-semibold text-slate-900">
              {search.trim()
                ? "No encontramos packs"
                : "Todavía no hay packs"}
            </h2>

            <p className="mt-1 max-w-md text-sm leading-6 text-neutral-500">
              {search.trim()
                ? "Probá con otro nombre o descripción."
                : "Creá el primer pack para reutilizar combinaciones de productos, servicios y recursos en presupuestos y operaciones."}
            </p>

            {search.trim() ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
              >
                Limpiar búsqueda
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCreateDialogOpen(true)}
                className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
              >
                <Plus size={16} />
                Nuevo pack
              </button>
            )}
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
                {statusMessage.text}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead className="bg-neutral-50">
                  <tr className="text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                    <th className="px-5 py-3">
                      Pack
                    </th>

                    <th className="px-5 py-3">
                      Composición
                    </th>

                    <th className="px-5 py-3">
                      Costo estimado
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
                  {filteredPacks.map(
                    (pack) => (
                      <tr
                        key={pack.id}
                        className="transition hover:bg-neutral-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                              <PackagePlus
                                size={
                                  18
                                }
                              />
                            </div>

                            <div>
                              <p className="font-medium text-slate-900">
                                {
                                  pack.name
                                }
                              </p>

                              {pack.description && (
                                <p className="mt-0.5 max-w-[360px] truncate text-xs text-neutral-500">
                                  {
                                    pack.description
                                  }
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            {pack.catalogItemsCount >
                              0 && (
                              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                                {
                                  pack.catalogItemsCount
                                }{" "}
                                {pack.catalogItemsCount === 1
                                  ? "producto/servicio"
                                  : "productos/servicios"}
                              </span>
                            )}

                            {pack.resourcesCount >
                              0 && (
                              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                                {
                                  pack.resourcesCount
                                }{" "}
                                {pack.resourcesCount === 1
                                  ? "recurso"
                                  : "recursos"}
                              </span>
                            )}

                            {pack.childPacksCount >
                              0 && (
                              <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700">
                                {
                                  pack.childPacksCount
                                }{" "}
                                {pack.childPacksCount === 1
                                  ? "pack"
                                  : "packs"}
                              </span>
                            )}

                            {getPackItemCount(
                              pack
                            ) === 0 && (
                              <span className="text-sm text-neutral-400">
                                Sin ítems
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <p className="font-medium text-slate-900">
                            {formatCurrency(
                              pack.calculatedCost
                            )}
                          </p>

                          <p className="mt-0.5 text-xs text-neutral-400">
                            {getPackItemCount(
                              pack
                            )}{" "}
                            {getPackItemCount(pack) === 1
                              ? "componente"
                              : "componentes"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              pack.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-neutral-100 text-neutral-500"
                            }`}
                          >
                            {pack.isActive
                              ? "Activo"
                              : "Inactivo"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              title="Editar pack"
                              onClick={() =>
                                setSelectedPack(
                                  pack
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
                                pack.isActive
                                  ? "Desactivar pack"
                                  : "Activar pack"
                              }
                              onClick={() =>
                                setPackPendingStatusChange(
                                  pack
                                )
                              }
                              disabled={
                                changingStatusId ===
                                pack.id
                              }
                              className={`flex h-9 w-9 items-center justify-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                pack.isActive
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
                              title={pack.canDelete ? "Eliminar pack" : pack.deleteBlockedReason ?? "Este pack no se puede eliminar"}
                              onClick={() => {
                                if (!pack.canDelete) return;
                                setDeleteError(null);
                                setDeleteTarget(pack);
                              }}
                              disabled={!pack.canDelete || deletingId === pack.id}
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

      <CreatePackDialog
        open={
          createDialogOpen
        }
        options={
          builderOptions
        }
        onClose={() =>
          setCreateDialogOpen(
            false
          )
        }
      />

      <EditPackDialog
        open={
          selectedPack !== null
        }
        pack={
          selectedPack
        }
        options={
          builderOptions
        }
        onClose={() =>
          setSelectedPack(
            null
          )
        }
      />

      <DeleteConfirmDialog
        open={deleteTarget !== null}
        title="Eliminar pack"
        description={deleteTarget ? `Esta acción eliminará definitivamente “${deleteTarget.name}”. No se puede deshacer.` : ""}
        pending={deletingId !== null}
        error={deleteError}
        onClose={() => { if (!deletingId) { setDeleteTarget(null); setDeleteError(null); } }}
        onConfirm={handleDeletePack}
      />

      {packPendingStatusChange && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              {packPendingStatusChange.isActive
                ? "Desactivar pack"
                : "Activar pack"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-neutral-500">
              {packPendingStatusChange.isActive
                ? `¿Querés desactivar ${packPendingStatusChange.name}? El pack seguirá existiendo, pero quedará marcado como inactivo.`
                : `¿Querés volver a activar ${packPendingStatusChange.name}?`}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  setPackPendingStatusChange(
                    null
                  )
                }
                disabled={
                  changingStatusId ===
                  packPendingStatusChange.id
                }
                className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() =>
                  handleToggleStatus(
                    packPendingStatusChange
                  )
                }
                disabled={
                  changingStatusId ===
                  packPendingStatusChange.id
                }
                className={`h-10 w-full rounded-xl px-4 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${
                  packPendingStatusChange.isActive
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-700 hover:bg-emerald-800"
                }`}
              >
                {changingStatusId ===
                packPendingStatusChange.id
                  ? "Guardando..."
                  : packPendingStatusChange.isActive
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

function getPackItemCount(
  pack: PackView
) {
  return (
    pack.catalogItemsCount +
    pack.resourcesCount +
    pack.childPacksCount
  );
}

function formatCurrency(
  value: number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 2,
    }
  ).format(value);
}