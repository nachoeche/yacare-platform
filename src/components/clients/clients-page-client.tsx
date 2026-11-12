"use client";

import {
  Edit3,
  Plus,
  Power,
  Search,
  Trash2,
  Users,
} from "lucide-react";

import {
  useMemo,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import type {
  ClientView,
} from "./types";

import {
  CreateClientDialog,
} from "./create-client-dialog";

import {
  EditClientDialog,
} from "./edit-client-dialog";

import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";

type Props = {
  companyName: string;
  serverSearch?: boolean;
  clients: ClientView[];
  title?: string;
  primaryColumnLabel?: string;
};

export function ClientsPageClient({
  companyName,
  clients,
  serverSearch = false,
  title = "Clientes",
  primaryColumnLabel = "Cliente",
}: Props) {
  const router = useRouter();

  const [search, setSearch] =
    useState("");

  const [
    createDialogOpen,
    setCreateDialogOpen,
  ] = useState(false);

  const [
    selectedClient,
    setSelectedClient,
  ] = useState<ClientView | null>(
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
    clientPendingStatusChange,
    setClientPendingStatusChange,
  ] = useState<ClientView | null>(
    null
  );


  const [
    deleteClientTarget,
    setDeleteClientTarget,
  ] = useState<ClientView | null>(null);

  const [deletingClientId, setDeletingClientId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredClients =
    useMemo(() => {
      const normalized = search
        .trim()
        .toLowerCase();

      if (!normalized) {
        return clients;
      }

      return clients.filter(
        (client) => {
          return [
            client.name,
            client.legalName,
            client.taxId,
            client.email,
            client.phone,
          ].some((value) =>
            value
              ?.toLowerCase()
              .includes(normalized)
          );
        }
      );
    }, [clients, search]);

  async function handleToggleStatus(
    client: ClientView
  ) {
    setChangingStatusId(
      client.id
    );

    setStatusMessage(null);

    try {
      const response =
        await fetch(
          `/api/clients/${client.id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              isActive:
                !client.isActive,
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
            "No se pudo cambiar el estado del cliente.",
        });

        return;
      }

      setStatusMessage({
        type: "success",
        text: client.isActive
          ? "Cliente desactivado correctamente."
          : "Cliente activado correctamente.",
      });

      setClientPendingStatusChange(
        null
      );

      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text:
          "Ocurrió un error inesperado al cambiar el estado del cliente.",
      });
    } finally {
      setChangingStatusId(
        null
      );
    }
  }


  async function handleDeleteClient() {
    if (!deleteClientTarget) return;

    setDeletingClientId(deleteClientTarget.id);
    setDeleteError(null);

    try {
      const response = await fetch(`/api/clients/${deleteClientTarget.id}`, {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "No se pudo eliminar el cliente.");
      }

      setDeleteClientTarget(null);
      setStatusMessage({ type: "success", text: "Cliente eliminado definitivamente." });
      router.refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "No se pudo eliminar el cliente.");
    } finally {
      setDeletingClientId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>

          <p className="mt-1 text-neutral-500">
            Gestioná los clientes de{" "}
            {companyName}.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setCreateDialogOpen(
              true
            )
          }
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800 sm:w-auto"
        >
          <Plus size={18} />

          Nuevo cliente
        </button>
      </div>

      <div className="mt-7 rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-neutral-100 p-5 md:flex-row md:items-center md:justify-between">
          {!serverSearch && <div className="relative w-full md:max-w-md">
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
              placeholder="Buscar por nombre, razón social, identificación..."
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white pl-10 pr-4 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
            />
          </div>}

          <p className="text-sm text-neutral-500">
            {filteredClients.length}{" "}
            {filteredClients.length === 1
              ? "cliente en esta página"
              : "clientes en esta página"}
          </p>
        </div>

        {filteredClients.length ===
        0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Users size={26} />
            </div>

            <h2 className="mt-4 font-semibold text-slate-900">
              No encontramos
              clientes
            </h2>

            <p className="mt-1 max-w-md text-sm text-neutral-500">
              Creá tu primer cliente para empezar a utilizarlo en
              presupuestos y operaciones.
            </p>

            {!search.trim() ? (
              <button
                type="button"
                onClick={() => setCreateDialogOpen(true)}
                className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800"
              >
                <Plus size={16} />
                Nuevo cliente
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-5 h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50"
              >
                Limpiar búsqueda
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
                {
                  statusMessage.text
                }
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-neutral-50">
                  <tr className="text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                    <th className="px-5 py-3">
                      {primaryColumnLabel}
                    </th>

                    <th className="px-5 py-3">
                      Identificación
                    </th>

                    <th className="px-5 py-3">
                      Contacto
                    </th>

                    <th className="px-5 py-3">
                      Ciudad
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
                  {filteredClients.map(
                    (client) => (
                      <tr
                        key={
                          client.id
                        }
                        className="transition hover:bg-neutral-50/70"
                      >
                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-900">
                            {
                              client.name
                            }
                          </p>

                          {client.legalName && (
                            <p className="mt-0.5 text-xs text-neutral-500">
                              {
                                client.legalName
                              }
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-neutral-600">
                          {client.taxId ??
                            "—"}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm text-neutral-700">
                            {client.email ??
                              "—"}
                          </p>

                          {client.phone && (
                            <p className="mt-0.5 text-xs text-neutral-500">
                              {
                                client.phone
                              }
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-neutral-600">
                          {client.city ??
                            "—"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              client.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-neutral-100 text-neutral-500"
                            }`}
                          >
                            {client.isActive
                              ? "Activo"
                              : "Inactivo"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              title="Editar cliente"
                              onClick={() =>
                                setSelectedClient(
                                  client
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
                                client.isActive
                                  ? "Desactivar cliente"
                                  : "Activar cliente"
                              }
                              onClick={() =>
                                setClientPendingStatusChange(
                                  client
                                )
                              }
                              disabled={
                                changingStatusId ===
                                client.id
                              }
                              className={`flex h-9 w-9 items-center justify-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                client.isActive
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
                              title={client.canDelete ? "Eliminar cliente" : client.deleteBlockedReason ?? "Este cliente no se puede eliminar"}
                              onClick={() => {
                                if (!client.canDelete) return;
                                setDeleteError(null);
                                setDeleteClientTarget(client);
                              }}
                              disabled={!client.canDelete || deletingClientId === client.id}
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

      <CreateClientDialog
        open={
          createDialogOpen
        }
        onClose={() =>
          setCreateDialogOpen(
            false
          )
        }
      />

      <EditClientDialog
        open={
          selectedClient !==
          null
        }
        client={
          selectedClient
        }
        onClose={() =>
          setSelectedClient(
            null
          )
        }
      />

      <DeleteConfirmDialog
        open={deleteClientTarget !== null}
        title="Eliminar cliente"
        description={deleteClientTarget ? `Esta acción eliminará definitivamente a “${deleteClientTarget.name}”. No se puede deshacer.` : ""}
        pending={deletingClientId !== null}
        error={deleteError}
        onClose={() => { if (!deletingClientId) { setDeleteClientTarget(null); setDeleteError(null); } }}
        onConfirm={handleDeleteClient}
      />

      {clientPendingStatusChange && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              {clientPendingStatusChange.isActive
                ? "Desactivar cliente"
                : "Activar cliente"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-neutral-500">
              {clientPendingStatusChange.isActive
                ? `¿Querés desactivar a ${clientPendingStatusChange.name}? El cliente seguirá existiendo, pero quedará marcado como inactivo.`
                : `¿Querés volver a activar a ${clientPendingStatusChange.name}?`}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  setClientPendingStatusChange(
                    null
                  )
                }
                disabled={
                  changingStatusId ===
                  clientPendingStatusChange.id
                }
                className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() =>
                  handleToggleStatus(
                    clientPendingStatusChange
                  )
                }
                disabled={
                  changingStatusId ===
                  clientPendingStatusChange.id
                }
                className={`h-10 w-full rounded-xl px-4 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${
                  clientPendingStatusChange.isActive
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-700 hover:bg-emerald-800"
                }`}
              >
                {changingStatusId ===
                clientPendingStatusChange.id
                  ? "Guardando..."
                  : clientPendingStatusChange.isActive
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