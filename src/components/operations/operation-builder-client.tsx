"use client";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";
import { ReturnableInventoryPanel } from "@/components/operations/returnable-inventory-panel";

import Link from "next/link";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  ArrowLeft,
  Boxes,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Edit3,
  FileText,
  MapPin,
  Package,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
  Wrench,
} from "lucide-react";

type OperationStatus =
  | "DRAFT"
  | "PLANNED"
  | "IN_PREPARATION"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

type OperationType =
  | "EVENT"
  | "SALE"
  | "ORDER"
  | "RENTAL"
  | "SERVICE"
  | "INTERNAL"
  | "OTHER";

type OperationOrigin =
  | "MANUAL"
  | "QUOTE";

type OperationItemType =
  | "PRODUCT"
  | "SERVICE"
  | "RESOURCE";

type OperationGroupView = {
  id: string;

  parentGroupId:
    | string
    | null;

  sourcePackId:
    | string
    | null;

  sourceQuoteGroupId:
    | string
    | null;

  name: string;

  description:
    | string
    | null;

  quantity: number;

  position: number;
};

type OperationItemView = {
  id: string;

  groupId:
    | string
    | null;

  sourceQuoteItemId:
    | string
    | null;

  sourceCatalogItemId:
    | string
    | null;

  sourceResourceId:
    | string
    | null;

  type:
    OperationItemType;

  name: string;

  description:
    | string
    | null;

  unit:
    | string
    | null;

  quantity: number;

  unitCost: number;

  position: number;
};

type OperationView = {
  id: string;

  name: string;

  description:
    | string
    | null;

  type:
    OperationType;

  origin:
    OperationOrigin;

  status:
    OperationStatus;

  startsAt:
    | string
    | null;

  endsAt:
    | string
    | null;

  deliveryAt:
    | string
    | null;

  pickupAt:
    | string
    | null;

  responsibleName:
    | string
    | null;

  carrierId?: string | null;
  vehicleId?: string | null;
  pickupCarrierId?: string | null;
  pickupVehicleId?: string | null;

  location:
    | string
    | null;

  internalNotes:
    | string
    | null;

  client: {
    id: string;
    name: string;
  } | null;

  quote: {
    id: string;
    title: string;
  } | null;

  groups:
    OperationGroupView[];

  items:
    OperationItemView[];
};

type ClientOption = {
  id: string;
  name: string;
};

type CatalogItemOption = {
  id: string;
  name: string;

  description:
    | string
    | null;

  type:
    "PRODUCT"
    | "SERVICE";

  unit:
    | string
    | null;

  cost: number;
};

type ResourceOption = {
  id: string;
  name: string;

  description:
    | string
    | null;

  type:
    string
    | null;

  unit:
    | string
    | null;

  cost: number;
};

type PackOption = {
  id: string;
  name: string;

  description:
    | string
    | null;
};

type Requirement = {
  type:
    OperationItemType;

  sourceCatalogItemId:
    | string
    | null;

  sourceResourceId:
    | string
    | null;

  name: string;

  description:
    | string
    | null;

  unit:
    | string
    | null;

  quantity: number;

  estimatedCost: number;
};

type Requirements = {
  products:
    Requirement[];

  services:
    Requirement[];

  resources:
    Requirement[];

  estimatedCost:
    number;
};

type ProductAvailability = {
  type: "PRODUCT";
  sourceCatalogItemId:
    | string
    | null;
  name: string;
  unit:
    | string
    | null;
  required: number;
  trackStock: boolean;
  physicalStock:
    | number
    | null;
  reserved:
    | number
    | null;
  available:
    | number
    | null;
  subrentalAvailable?: number;
  missing:
    | number
    | null;
  state:
    | "AVAILABLE"
    | "SHORTAGE"
    | "SCHEDULE_REQUIRED"
    | "NOT_TRACKED"
    | "SOURCE_MISSING";
};

type ResourceAvailability = {
  type: "RESOURCE";
  sourceResourceId:
    | string
    | null;
  name: string;
  unit:
    | string
    | null;
  required: number;
  totalQuantity:
    | number
    | null;
  reserved:
    | number
    | null;
  available:
    | number
    | null;
  missing:
    | number
    | null;
  releasePolicy:
    | "AUTO"
    | "MANUAL"
    | null;
  state:
    | "AVAILABLE"
    | "SHORTAGE"
    | "SCHEDULE_REQUIRED"
    | "SOURCE_MISSING";
};

type OperationAvailability = {
  products:
    ProductAvailability[];
  resources:
    ResourceAvailability[];
  hasShortages: boolean;
  requiresProductSchedule: boolean;
  requiresResourceSchedule: boolean;
  hasMissingSources: boolean;
};

type PendingManualResourceReservation = {
  id: string;
  resourceId: string;
  resourceName: string;
  quantity: number;
  unit:
    | string
    | null;
  startsAt: string;
  endsAt: string;
};

type Props = {
  operation:
    OperationView;

  clients:
    ClientOption[];

  catalogItems:
    CatalogItemOption[];

  resources:
    ResourceOption[];

  packs:
    PackOption[];

  requirements:
    Requirements;

  canManageInventory:
    boolean;
};

type AddTab =
  | "PACKS"
  | "CATALOG"
  | "RESOURCES";

const statusOptions: {
  value:
    OperationStatus;
  label: string;
}[] = [
  {
    value: "DRAFT",
    label: "Borrador",
  },
  {
    value: "PLANNED",
    label: "Planificada",
  },
  {
    value:
      "IN_PREPARATION",
    label:
      "En preparación",
  },
  {
    value:
      "IN_PROGRESS",
    label: "En curso",
  },
  {
    value:
      "COMPLETED",
    label: "Completada",
  },
  {
    value:
      "CANCELLED",
    label: "Cancelada",
  },
];

const typeOptions: {
  value:
    OperationType;
  label: string;
}[] = [
  {
    value: "EVENT",
    label: "Evento",
  },
  {
    value: "SALE",
    label: "Venta",
  },
  {
    value: "ORDER",
    label: "Pedido",
  },
  {
    value: "RENTAL",
    label: "Alquiler",
  },
  {
    value: "SERVICE",
    label: "Servicio",
  },
  {
    value: "INTERNAL",
    label: "Interna",
  },
  {
    value: "OTHER",
    label: "Otra",
  },
];

const typeLabels:
  Record<
    OperationType,
    string
  > = {
  EVENT: "Evento",
  SALE: "Venta",
  ORDER: "Pedido",
  RENTAL: "Alquiler",
  SERVICE: "Servicio",
  INTERNAL: "Interna",
  OTHER: "Otra",
};

export function OperationBuilderClient({
  operation,
  clients,
  catalogItems,
  resources,
  packs,
  requirements,
  canManageInventory,
}: Props) {
  const router =
    useRouter();

  const [
    activeTab,
    setActiveTab,
  ] =
    useState<AddTab>(
      "PACKS"
    );

  const [
    search,
    setSearch,
  ] = useState("");

  const [
    pendingKey,
    setPendingKey,
  ] =
    useState<
      string | null
    >(null);

  const [
    message,
    setMessage,
  ] = useState<{
    type:
      | "success"
      | "error";
    text: string;
  } | null>(null);

  const [
    editOpen,
    setEditOpen,
  ] = useState(false);

  const [
    selectedItem,
    setSelectedItem,
  ] =
    useState<
      OperationItemView | null
    >(null);

  const [
    confirmOpen,
    setConfirmOpen,
  ] = useState(false);

  const [
    confirmationAvailability,
    setConfirmationAvailability,
  ] = useState<
    OperationAvailability | null
  >(null);

  const [
    confirmationLoading,
    setConfirmationLoading,
  ] = useState(false);

  const [
    confirmationError,
    setConfirmationError,
  ] = useState<
    string | null
  >(null);

  const [
    manualReleaseOpen,
    setManualReleaseOpen,
  ] = useState(false);

  const [
    manualReleaseLoading,
    setManualReleaseLoading,
  ] = useState(false);

  const [
    manualReleaseError,
    setManualReleaseError,
  ] = useState<
    string | null
  >(null);

  const [
    pendingManualReleases,
    setPendingManualReleases,
  ] = useState<
    PendingManualResourceReservation[]
  >([]);

  const canEditOperation =
    operation.status !==
      "COMPLETED" &&
    operation.status !==
      "CANCELLED";

  const isInProgress =
    operation.status ===
    "IN_PROGRESS";

  const rootGroups =
    useMemo(
      () =>
        operation.groups
          .filter(
            (group) =>
              group.parentGroupId ===
              null
          )
          .sort(
            (a, b) =>
              a.position -
              b.position
          ),
      [
        operation.groups,
      ]
    );

  const rootItems =
    useMemo(
      () =>
        operation.items
          .filter(
            (item) =>
              item.groupId ===
              null
          )
          .sort(
            (a, b) =>
              a.position -
              b.position
          ),
      [
        operation.items,
      ]
    );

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
          pack.name
            .toLowerCase()
            .includes(
              normalized
            ) ||
          pack.description
            ?.toLowerCase()
            .includes(
              normalized
            )
      );
    }, [
      packs,
      search,
    ]);

  const filteredCatalog =
    useMemo(() => {
      const normalized =
        search
          .trim()
          .toLowerCase();

      if (!normalized) {
        return catalogItems;
      }

      return catalogItems.filter(
        (item) =>
          item.name
            .toLowerCase()
            .includes(
              normalized
            ) ||
          item.description
            ?.toLowerCase()
            .includes(
              normalized
            )
      );
    }, [
      catalogItems,
      search,
    ]);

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
          resource.name
            .toLowerCase()
            .includes(
              normalized
            ) ||
          resource.description
            ?.toLowerCase()
            .includes(
              normalized
            ) ||
          resource.type
            ?.toLowerCase()
            .includes(
              normalized
            )
      );
    }, [
      resources,
      search,
    ]);

  async function runMutation(
    key: string,
    action:
      () =>
        Promise<Response>,
    successMessage:
      string
  ) {
    setPendingKey(key);
    setMessage(null);

    try {
      const response =
        await action();

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo completar la operación."
        );
      }

      setMessage({
        type: "success",
        text:
          successMessage,
      });

      router.refresh();
    } catch (error) {
      setMessage({
        type: "error",

        text:
          error instanceof Error
            ? error.message
            : "Ocurrió un error inesperado.",
      });
    } finally {
      setPendingKey(
        null
      );
    }
  }

  async function handleStatusChange(
    status:
      OperationStatus
  ) {
    if (
      status ===
      operation.status
    ) {
      return;
    }

    if (
      status ===
      "COMPLETED"
    ) {
      const confirmed =
        window.confirm(
          "¿Marcar la operación como completada? Esto consumirá los productos reservados, generará los movimientos de stock correspondientes y liberará los recursos según su política de liberación."
        );

      if (!confirmed) {
        return;
      }
    }

    if (
      status ===
      "CANCELLED"
    ) {
      const confirmed =
        window.confirm(
          "¿Cancelar la operación? Esto cancelará las reservas activas de productos y recursos. Esta acción no se puede revertir desde el flujo normal."
        );

      if (!confirmed) {
        return;
      }
    }

    await runMutation(
      "status",

      () =>
        fetch(
          `/api/operations/${operation.id}`,
          {
            method:
              "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                status,
              }),
          }
        ),

      status ===
      "COMPLETED"
        ? "Operación completada. Stock y reservas actualizados."
        : status ===
            "CANCELLED"
          ? "Operación cancelada y reservas liberadas."
          : "Estado actualizado."
    );
  }

  async function handleOpenManualRelease() {
    setManualReleaseOpen(true);
    setManualReleaseLoading(true);
    setManualReleaseError(null);
    setPendingManualReleases([]);

    try {
      const response =
        await fetch(
          `/api/operations/${operation.id}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudieron obtener los recursos pendientes de liberación."
        );
      }

      setPendingManualReleases(
        Array.isArray(
          data.pendingResourceReleases
        )
          ? data.pendingResourceReleases as PendingManualResourceReservation[]
          : []
      );
    } catch (error) {
      setManualReleaseError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado al obtener los recursos pendientes."
      );
    } finally {
      setManualReleaseLoading(false);
    }
  }

  async function handleReleaseManualResource(
    reservation:
      PendingManualResourceReservation
  ) {
    const confirmed =
      window.confirm(
        `¿Liberar "${reservation.resourceName}"? El recurso dejará de bloquear disponibilidad.`
      );

    if (!confirmed) {
      return;
    }

    const key =
      `release-resource-${reservation.id}`;

    setPendingKey(key);
    setManualReleaseError(null);
    setMessage(null);

    try {
      const response =
        await fetch(
          `/api/operations/${operation.id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type":
                "application/json",
            },
            body:
              JSON.stringify({
                action:
                  "RELEASE_RESOURCE",
                reservationId:
                  reservation.id,
              }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo liberar el recurso."
        );
      }

      setPendingManualReleases(
        (current) =>
          current.filter(
            (item) =>
              item.id !==
              reservation.id
          )
      );

      setMessage({
        type: "success",
        text:
          `Recurso "${reservation.resourceName}" liberado correctamente.`,
      });

      router.refresh();
    } catch (error) {
      setManualReleaseError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado al liberar el recurso."
      );
    } finally {
      setPendingKey(null);
    }
  }

  async function handleConfirmOperation() {
    setConfirmOpen(true);
    setConfirmationLoading(true);
    setConfirmationError(null);
    setConfirmationAvailability(null);

    try {
      const response =
        await fetch(
          `/api/operations/${operation.id}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo calcular la disponibilidad de la operación."
        );
      }

      setConfirmationAvailability(
        data.availability as OperationAvailability
      );
    } catch (error) {
      setConfirmationError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado al calcular la disponibilidad."
      );
    } finally {
      setConfirmationLoading(false);
    }
  }

  async function handleConfirmOperationSubmit() {
    setPendingKey(
      "confirm"
    );
    setMessage(null);
    setConfirmationError(null);

    try {
      const response =
        await fetch(
          `/api/operations/${operation.id}`,
          {
            method: "PATCH",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                action:
                  "CONFIRM",
              }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo confirmar la operación."
        );
      }

      setMessage({
        type: "success",
        text:
          "Operación confirmada y reservas generadas correctamente.",
      });

      setConfirmOpen(false);
      setConfirmationAvailability(null);

      router.refresh();
    } catch (error) {
      setConfirmationError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado al confirmar la operación."
      );
    } finally {
      setPendingKey(null);
    }
  }

  async function handleAddPack(
    packId: string
  ) {
    if (!canEditOperation) {
      setMessage({
        type: "error",
        text: "Las operaciones completadas o canceladas no pueden modificarse.",
      });
      return;
    }

    await runMutation(
      `add-pack-${packId}`,

      () =>
        fetch(
          `/api/operations/${operation.id}/packs`,
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                packId,
                quantity: 1,
              }),
          }
        ),

      "Pack agregado a la operación."
    );
  }

  async function handleAddCatalogItem(
    catalogItemId:
      string
  ) {
    if (!canEditOperation) {
      setMessage({
        type: "error",
        text: "Las operaciones completadas o canceladas no pueden modificarse.",
      });
      return;
    }

    await runMutation(
      `add-catalog-${catalogItemId}`,

      () =>
        fetch(
          `/api/operations/${operation.id}/items`,
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                catalogItemId,
                quantity: 1,
              }),
          }
        ),

      "Ítem agregado a la operación."
    );
  }

  async function handleAddResource(
    resourceId:
      string
  ) {
    if (!canEditOperation) {
      setMessage({
        type: "error",
        text: "Las operaciones completadas o canceladas no pueden modificarse.",
      });
      return;
    }

    await runMutation(
      `add-resource-${resourceId}`,

      () =>
        fetch(
          `/api/operations/${operation.id}/items`,
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                resourceId,
                quantity: 1,
              }),
          }
        ),

      "Recurso agregado a la operación."
    );
  }

  async function handleDeleteItem(
    item:
      OperationItemView
  ) {
    if (!canEditOperation) {
      setMessage({
        type: "error",
        text: "Las operaciones completadas o canceladas no pueden modificarse.",
      });
      return;
    }

    const confirmed =
      window.confirm(
        `¿Eliminar "${item.name}" de la operación?`
      );

    if (!confirmed) {
      return;
    }

    await runMutation(
      `delete-item-${item.id}`,

      () =>
        fetch(
          `/api/operations/${operation.id}/items/${item.id}`,
          {
            method:
              "DELETE",
          }
        ),

      "Ítem eliminado."
    );
  }

  async function handleDeleteGroup(
    group:
      OperationGroupView
  ) {
    if (!canEditOperation) {
      setMessage({
        type: "error",
        text: "Las operaciones completadas o canceladas no pueden modificarse.",
      });
      return;
    }

    const confirmed =
      window.confirm(
        `¿Eliminar "${group.name}" y todo su contenido?`
      );

    if (!confirmed) {
      return;
    }

    await runMutation(
      `delete-group-${group.id}`,

      () =>
        fetch(
          `/api/operations/${operation.id}/groups/${group.id}`,
          {
            method:
              "DELETE",
          }
        ),

      "Grupo eliminado."
    );
  }

  async function handleUpdateItemQuantity(
    item:
      OperationItemView,
    quantity:
      number
  ) {
    if (!canEditOperation) {
      setMessage({
        type: "error",
        text: "Las operaciones completadas o canceladas no pueden modificarse.",
      });
      return;
    }

    if (
      !Number.isFinite(
        quantity
      ) ||
      quantity <= 0 ||
      quantity ===
        item.quantity
    ) {
      return;
    }

    await runMutation(
      `item-${item.id}`,

      () =>
        fetch(
          `/api/operations/${operation.id}/items/${item.id}`,
          {
            method:
              "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                name:
                  item.name,

                description:
                  item.description,

                unit:
                  item.unit,

                quantity,

                unitCost:
                  item.unitCost,

                position:
                  item.position,
              }),
          }
        ),

      "Cantidad actualizada."
    );
  }

  async function handleUpdateGroupQuantity(
    group:
      OperationGroupView,
    quantity:
      number
  ) {
    if (!canEditOperation) {
      setMessage({
        type: "error",
        text: "Las operaciones completadas o canceladas no pueden modificarse.",
      });
      return;
    }

    if (
      !Number.isFinite(
        quantity
      ) ||
      quantity <= 0 ||
      quantity ===
        group.quantity
    ) {
      return;
    }

    await runMutation(
      `group-${group.id}`,

      () =>
        fetch(
          `/api/operations/${operation.id}/groups/${group.id}`,
          {
            method:
              "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                quantity,

                position:
                  group.position,
              }),
          }
        ),

      "Cantidad actualizada."
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href="/dashboard/operations"
            className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />

            Operaciones
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-950">
              {
                operation.name
              }
            </h1>

            <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-slate-700">
              {
                typeLabels[
                  operation.type
                ]
              }
            </span>

            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              {operation.origin ===
              "QUOTE"
                ? "Desde presupuesto"
                : "Manual"}
            </span>
          </div>

          {operation.description ? (
            <p className="mt-2 max-w-3xl text-sm text-slate-500">
              {
                operation.description
              }
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {operation.status ===
          "DRAFT" ? (
            <button
              type="button"
              disabled={
                pendingKey ===
                "confirm"
              }
              onClick={
                handleConfirmOperation
              }
              className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:opacity-50"
            >
              {pendingKey ===
              "confirm"
                ? "Confirmando..."
                : "Confirmar operación"}
            </button>
          ) : null}

          {operation.status ===
          "COMPLETED" ? (
            <button
              type="button"
              disabled={
                manualReleaseLoading ||
                pendingKey?.startsWith(
                  "release-resource-"
                )
              }
              onClick={
                handleOpenManualRelease
              }
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 text-sm font-medium text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
            >
              <Users className="h-4 w-4" />

              Liberar recursos
            </button>
          ) : null}

          <Link
            href={`/dashboard/operations/${operation.id}/operational`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
          >
            <FileText className="h-4 w-4" />

            Vista operativa
          </Link>

          <select
            value={
              operation.status
            }
            disabled={
              !canEditOperation ||
              pendingKey ===
                "status" ||
              pendingKey ===
                "confirm"
            }
            onChange={(
              event
            ) =>
              handleStatusChange(
                event.target
                  .value as OperationStatus
              )
            }
            className="h-10 rounded-xl border border-neutral-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
          >
            {statusOptions.map(
              (option) => (
                <option
                  key={
                    option.value
                  }
                  value={
                    option.value
                  }
                >
                  {
                    option.label
                  }
                </option>
              )
            )}
          </select>

          <button
            type="button"
            disabled={
              !canEditOperation
            }
            onClick={() =>
              setEditOpen(
                true
              )
            }
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-slate-400 disabled:opacity-70"
          >
            <Edit3 className="h-4 w-4" />

            Editar datos
          </button>
        </div>
      </header>

      {isInProgress ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          La operación está en curso. Los cambios actualizarán sus reservas activas automáticamente.
        </div>
      ) : null}

      {!canEditOperation ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-slate-600">
          La operación está cerrada y su composición quedó bloqueada como registro histórico.
        </div>
      ) : null}

      {message ? (
        <div
          className={`rounded-xl px-4 py-3 text-sm ${
            message.type ===
            "success"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      ) : null}

      <ReturnableInventoryPanel
        operationId={operation.id}
        canManage={canManageInventory}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <OperationInfoCard
            operation={
              operation
            }
          />

          <section className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="border-b border-neutral-200 px-5 py-4">
              <h2 className="font-semibold text-slate-950">
                Composición
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Packs,
                productos,
                servicios y
                recursos que forman
                parte de esta
                operación.
              </p>
            </div>

            <div className="space-y-4 p-5">
              {rootGroups.length ===
                0 &&
              rootItems.length ===
                0 ? (
                <div className="rounded-xl border border-dashed border-neutral-300 px-5 py-10 text-center">
                  <Boxes className="mx-auto h-8 w-8 text-slate-400" />

                  <p className="mt-3 text-sm font-medium text-slate-700">
                    La operación
                    todavía no tiene
                    contenido.
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Agregá Packs,
                    productos,
                    servicios o
                    recursos.
                  </p>
                </div>
              ) : null}

              {rootItems.map(
                (item) => (
                  <OperationItemRow
                    key={
                      item.id
                    }
                    item={
                      item
                    }
                    editable={
                      canEditOperation
                    }
                    pendingKey={
                      pendingKey
                    }
                    onEdit={() =>
                      setSelectedItem(
                        item
                      )
                    }
                    onDelete={() =>
                      handleDeleteItem(
                        item
                      )
                    }
                    onQuantityChange={(
                      quantity
                    ) =>
                      handleUpdateItemQuantity(
                        item,
                        quantity
                      )
                    }
                  />
                )
              )}

              {rootGroups.map(
                (group) => (
                  <OperationGroupCard
                    key={
                      group.id
                    }
                    group={
                      group
                    }
                    editable={
                      canEditOperation
                    }
                    groups={
                      operation.groups
                    }
                    items={
                      operation.items
                    }
                    pendingKey={
                      pendingKey
                    }
                    onEditItem={
                      setSelectedItem
                    }
                    onDeleteItem={
                      handleDeleteItem
                    }
                    onDeleteGroup={
                      handleDeleteGroup
                    }
                    onItemQuantityChange={
                      handleUpdateItemQuantity
                    }
                    onGroupQuantityChange={
                      handleUpdateGroupQuantity
                    }
                  />
                )
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="border-b border-neutral-200 px-5 py-4">
              <h2 className="font-semibold text-slate-950">
                Agregar a la
                operación
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                La información se
                copia como snapshot
                dentro de la
                operación.
              </p>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-neutral-100 p-1">
                <TabButton
                  active={
                    activeTab ===
                    "PACKS"
                  }
                  onClick={() =>
                    setActiveTab(
                      "PACKS"
                    )
                  }
                >
                  Packs
                </TabButton>

                <TabButton
                  active={
                    activeTab ===
                    "CATALOG"
                  }
                  onClick={() =>
                    setActiveTab(
                      "CATALOG"
                    )
                  }
                >
                  Catálogo
                </TabButton>

                <TabButton
                  active={
                    activeTab ===
                    "RESOURCES"
                  }
                  onClick={() =>
                    setActiveTab(
                      "RESOURCES"
                    )
                  }
                >
                  Recursos
                </TabButton>
              </div>

              <div className="relative mt-4">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  value={
                    search
                  }
                  onChange={(
                    event
                  ) =>
                    setSearch(
                      event.target
                        .value
                    )
                  }
                  placeholder="Buscar..."
                  className="h-10 w-full rounded-xl border border-neutral-300 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div className="mt-4 space-y-2">
                {activeTab ===
                "PACKS"
                  ? filteredPacks.map(
                      (
                        pack
                      ) => (
                        <AddOptionRow
                          key={
                            pack.id
                          }
                          icon={
                            <Boxes className="h-4 w-4" />
                          }
                          name={
                            pack.name
                          }
                          description={
                            pack.description
                          }
                          pending={
                            !canEditOperation ||
                            pendingKey ===
                            `add-pack-${pack.id}`
                          }
                          onAdd={() =>
                            handleAddPack(
                              pack.id
                            )
                          }
                        />
                      )
                    )
                  : null}

                {activeTab ===
                "CATALOG"
                  ? filteredCatalog.map(
                      (
                        item
                      ) => (
                        <AddOptionRow
                          key={
                            item.id
                          }
                          icon={
                            item.type ===
                            "PRODUCT" ? (
                              <Package className="h-4 w-4" />
                            ) : (
                              <Wrench className="h-4 w-4" />
                            )
                          }
                          name={
                            item.name
                          }
                          description={
                            item.description
                          }
                          meta={
                            item.type ===
                            "PRODUCT"
                              ? "Producto"
                              : "Servicio"
                          }
                          pending={
                            !canEditOperation ||
                            pendingKey ===
                            `add-catalog-${item.id}`
                          }
                          onAdd={() =>
                            handleAddCatalogItem(
                              item.id
                            )
                          }
                        />
                      )
                    )
                  : null}

                {activeTab ===
                "RESOURCES"
                  ? filteredResources.map(
                      (
                        resource
                      ) => (
                        <AddOptionRow
                          key={
                            resource.id
                          }
                          icon={
                            <Users className="h-4 w-4" />
                          }
                          name={
                            resource.name
                          }
                          description={
                            resource.description
                          }
                          meta={
                            resource.type ??
                            "Recurso"
                          }
                          pending={
                            !canEditOperation ||
                            pendingKey ===
                            `add-resource-${resource.id}`
                          }
                          onAdd={() =>
                            handleAddResource(
                              resource.id
                            )
                          }
                        />
                      )
                    )
                  : null}

                {activeTab ===
                  "PACKS" &&
                filteredPacks.length ===
                  0 ? (
                  <EmptySearch />
                ) : null}

                {activeTab ===
                  "CATALOG" &&
                filteredCatalog.length ===
                  0 ? (
                  <EmptySearch />
                ) : null}

                {activeTab ===
                  "RESOURCES" &&
                filteredResources.length ===
                  0 ? (
                  <EmptySearch />
                ) : null}
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <RequirementsCard
            requirements={
              requirements
            }
          />

          {operation.quote ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                Presupuesto de
                origen
              </p>

              <p className="mt-2 font-medium text-emerald-950">
                {
                  operation.quote
                    .title
                }
              </p>

              <Link
                href={`/dashboard/quotes/${operation.quote.id}`}
                className="mt-4 inline-flex text-sm font-medium text-emerald-800 hover:underline"
              >
                Ver presupuesto
              </Link>
            </div>
          ) : null}
        </div>
      </div>

      {manualReleaseOpen ? (
        <ManualResourceReleaseDialog
          reservations={
            pendingManualReleases
          }
          loading={
            manualReleaseLoading
          }
          error={
            manualReleaseError
          }
          pendingKey={
            pendingKey
          }
          onClose={() => {
            if (
              pendingKey?.startsWith(
                "release-resource-"
              )
            ) {
              return;
            }

            setManualReleaseOpen(
              false
            );
            setManualReleaseError(
              null
            );
          }}
          onRelease={
            handleReleaseManualResource
          }
        />
      ) : null}

      {confirmOpen ? (
        <ConfirmOperationDialog
          availability={
            confirmationAvailability
          }
          loading={
            confirmationLoading
          }
          error={
            confirmationError
          }
          pending={
            pendingKey ===
            "confirm"
          }
          onClose={() => {
            if (
              pendingKey ===
              "confirm"
            ) {
              return;
            }

            setConfirmOpen(false);
            setConfirmationAvailability(null);
            setConfirmationError(null);
          }}
          onConfirm={
            handleConfirmOperationSubmit
          }
        />
      ) : null}

      {editOpen ? (
        <EditOperationDialog
          operation={
            operation
          }
          clients={
            clients
          }
          onClose={() =>
            setEditOpen(
              false
            )
          }
        />
      ) : null}

      {selectedItem ? (
        <EditOperationItemDialog
          operationId={
            operation.id
          }
          item={
            selectedItem
          }
          onClose={() =>
            setSelectedItem(
              null
            )
          }
        />
      ) : null}
    </div>
  );
}

function ManualResourceReleaseDialog({
  reservations,
  loading,
  error,
  pendingKey,
  onClose,
  onRelease,
}: {
  reservations:
    PendingManualResourceReservation[];
  loading: boolean;
  error:
    string | null;
  pendingKey:
    string | null;
  onClose:
    () => void;
  onRelease:
    (
      reservation:
        PendingManualResourceReservation
    ) => void;
}) {
  return (
    <Modal
      title="Liberar recursos"
      onClose={
        onClose
      }
    >
      <div className="space-y-4">
        <div>
          <p className="text-sm text-slate-700">
            Estos recursos utilizan liberación manual y continúan
            bloqueando disponibilidad aunque la operación ya esté completada.
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Liberalos cuando hayan regresado, quedado disponibles o
            finalizado realmente su uso.
          </p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-6 text-center text-sm text-slate-500">
            Buscando recursos pendientes...
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {!loading &&
        !error &&
        reservations.length ===
          0 ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-800">
            No hay recursos pendientes de liberación manual.
          </div>
        ) : null}

        {!loading &&
        reservations.length >
          0 ? (
          <div className="space-y-2">
            {reservations.map(
              (reservation) => {
                const pending =
                  pendingKey ===
                  `release-resource-${reservation.id}`;

                return (
                  <div
                    key={
                      reservation.id
                    }
                    className="rounded-xl border border-neutral-200 bg-white p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">
                          {
                            reservation.resourceName
                          }
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {formatQuantity(
                            reservation.quantity
                          )}

                          {reservation.unit
                            ? ` ${reservation.unit}`
                            : ""}

                          {" · "}

                          {formatDateTime(
                            reservation.startsAt
                          )}

                          {" → "}

                          {formatDateTime(
                            reservation.endsAt
                          )}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={
                          pendingKey !==
                            null
                        }
                        onClick={() =>
                          onRelease(
                            reservation
                          )
                        }
                        className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-emerald-800 px-3 text-xs font-medium text-white transition hover:bg-emerald-900 disabled:opacity-50"
                      >
                        {pending
                          ? "Liberando..."
                          : "Liberar"}
                      </button>
                    </div>
                  </div>
                );
              }
            )}
          </div>
        ) : null}

        <div className="flex justify-end border-t border-neutral-200 pt-4">
          <button
            type="button"
            disabled={
              pendingKey !==
              null
            }
            onClick={
              onClose
            }
            className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-slate-700 disabled:opacity-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </Modal>
  );
}

function ConfirmOperationDialog({
  availability,
  loading,
  error,
  pending,
  onClose,
  onConfirm,
}: {
  availability:
    OperationAvailability | null;
  loading: boolean;
  error:
    string | null;
  pending: boolean;
  onClose:
    () => void;
  onConfirm:
    () => void;
}) {
  const confirmationBlocked =
    Boolean(
      availability?.hasShortages ||
        availability?.requiresProductSchedule ||
        availability?.requiresResourceSchedule ||
        availability?.hasMissingSources
    );

  return (
    <Modal
      title="Confirmar operación"
      onClose={
        onClose
      }
    >
      <div className="space-y-5">
        <div>
          <p className="text-sm text-slate-700">
            Revisá la disponibilidad antes de confirmar.
            Al confirmar, la operación pasará a
            <strong> Planificada</strong> y se generarán
            las reservas correspondientes.
          </p>

          <p className="mt-2 text-xs text-slate-500">
            La confirmación reserva capacidad real. Si existe un faltante,
            primero debe resolverse el stock, el horario o el subalquiler correspondiente.
          </p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-6 text-center text-sm text-slate-500">
            Calculando disponibilidad...
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {!loading &&
        availability ? (
          <>
            <AvailabilitySection
              title="Productos"
              emptyText="No hay productos con necesidades operativas."
            >
              {availability.products.map(
                (item, index) => (
                  <ProductAvailabilityRow
                    key={`${item.sourceCatalogItemId ?? item.name}-${index}`}
                    item={
                      item
                    }
                  />
                )
              )}
            </AvailabilitySection>

            <AvailabilitySection
              title="Recursos"
              emptyText="No hay recursos con necesidades operativas."
            >
              {availability.resources.map(
                (item, index) => (
                  <ResourceAvailabilityRow
                    key={`${item.sourceResourceId ?? item.name}-${index}`}
                    item={
                      item
                    }
                  />
                )
              )}
            </AvailabilitySection>

            {availability.hasShortages ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Hay faltantes de productos o recursos.
                La operación no puede confirmarse hasta resolver
                la disponibilidad necesaria.
              </div>
            ) : null}

            {availability.requiresProductSchedule ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                La operación utiliza productos retornables y necesita fecha y hora
                de inicio y fin antes de poder confirmarse.
              </div>
            ) : null}

            {availability.requiresResourceSchedule ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                La operación utiliza recursos y necesita fecha y hora
                de inicio y fin antes de poder confirmarse.
              </div>
            ) : null}

            {availability.hasMissingSources ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Hay elementos que perdieron su referencia al catálogo
                o al maestro de recursos. Corregilos antes de confirmar.
              </div>
            ) : null}
          </>
        ) : null}

        <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
          <button
            type="button"
            disabled={
              pending
            }
            onClick={
              onClose
            }
            className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-slate-700 disabled:opacity-50"
          >
            Volver
          </button>

          <button
            type="button"
            disabled={
              pending ||
              loading ||
              !availability ||
              confirmationBlocked
            }
            onClick={
              onConfirm
            }
            className="h-10 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:opacity-50"
          >
            {pending
              ? "Confirmando..."
              : "Confirmar operación"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function AvailabilitySection({
  title,
  emptyText,
  children,
}: {
  title: string;
  emptyText: string;
  children:
    React.ReactNode;
}) {
  const hasChildren =
    Array.isArray(children)
      ? children.length > 0
      : Boolean(children);

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </p>

      {hasChildren ? (
        <div className="space-y-2">
          {children}
        </div>
      ) : (
        <p className="text-sm text-slate-400">
          {emptyText}
        </p>
      )}
    </div>
  );
}

function ProductAvailabilityRow({
  item,
}: {
  item:
    ProductAvailability;
}) {
  if (
    item.state ===
    "NOT_TRACKED"
  ) {
    return (
      <AvailabilityBaseRow
        name={
          item.name
        }
        badge="Sin control de stock"
        badgeClass="bg-neutral-100 text-slate-600"
      />
    );
  }

  if (
    item.state ===
    "SOURCE_MISSING"
  ) {
    return (
      <AvailabilityBaseRow
        name={
          item.name
        }
        badge="Referencia faltante"
        badgeClass="bg-red-50 text-red-700"
      />
    );
  }

  if (
    item.state ===
    "SCHEDULE_REQUIRED"
  ) {
    return (
      <AvailabilityBaseRow
        name={item.name}
        badge="Falta definir intervalo"
        badgeClass="bg-red-50 text-red-700"
      >
        <AvailabilityMetrics
          metrics={[
            ["Necesario", item.required],
            ["Físico", item.physicalStock],
          ]}
          unit={item.unit}
        />
      </AvailabilityBaseRow>
    );
  }

  return (
    <AvailabilityBaseRow
      name={
        item.name
      }
      badge={
        item.state ===
        "SHORTAGE"
          ? `Faltan ${formatQuantity(item.missing ?? 0)}`
          : "Disponible"
      }
      badgeClass={
        item.state ===
        "SHORTAGE"
          ? "bg-amber-50 text-amber-800"
          : "bg-emerald-50 text-emerald-800"
      }
    >
      <AvailabilityMetrics
        metrics={[
          ["Necesario", item.required],
          ["Físico", item.physicalStock],
          ...(item.subrentalAvailable && item.subrentalAvailable > 0
            ? [["Subalquiler", item.subrentalAvailable] as [string, number | null]]
            : []),
          ["Reservado", item.reserved],
          ["Disponible", item.available],
        ]}
        unit={
          item.unit
        }
      />
    </AvailabilityBaseRow>
  );
}

function ResourceAvailabilityRow({
  item,
}: {
  item:
    ResourceAvailability;
}) {
  if (
    item.state ===
    "SOURCE_MISSING"
  ) {
    return (
      <AvailabilityBaseRow
        name={
          item.name
        }
        badge="Referencia faltante"
        badgeClass="bg-red-50 text-red-700"
      />
    );
  }

  if (
    item.state ===
    "SCHEDULE_REQUIRED"
  ) {
    return (
      <AvailabilityBaseRow
        name={
          item.name
        }
        badge="Falta definir horario"
        badgeClass="bg-red-50 text-red-700"
      >
        <AvailabilityMetrics
          metrics={[
            ["Necesario", item.required],
            ["Total", item.totalQuantity],
          ]}
          unit={
            item.unit
          }
        />
      </AvailabilityBaseRow>
    );
  }

  return (
    <AvailabilityBaseRow
      name={
        item.name
      }
      badge={
        item.state ===
        "SHORTAGE"
          ? `Faltan ${formatQuantity(item.missing ?? 0)}`
          : "Disponible"
      }
      badgeClass={
        item.state ===
        "SHORTAGE"
          ? "bg-amber-50 text-amber-800"
          : "bg-emerald-50 text-emerald-800"
      }
    >
      <AvailabilityMetrics
        metrics={[
          ["Necesario", item.required],
          ["Total", item.totalQuantity],
          ["Reservado", item.reserved],
          ["Disponible", item.available],
        ]}
        unit={
          item.unit
        }
      />

      {item.releasePolicy ? (
        <p className="mt-2 text-[11px] text-slate-400">
          Liberación: {
            item.releasePolicy ===
            "AUTO"
              ? "automática"
              : "manual"
          }
        </p>
      ) : null}
    </AvailabilityBaseRow>
  );
}

function AvailabilityBaseRow({
  name,
  badge,
  badgeClass,
  children,
}: {
  name: string;
  badge: string;
  badgeClass: string;
  children?:
    React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 truncate text-sm font-medium text-slate-900">
          {name}
        </p>

        <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-medium ${badgeClass}`}>
          {badge}
        </span>
      </div>

      {children ? (
        <div className="mt-3">
          {children}
        </div>
      ) : null}
    </div>
  );
}

function AvailabilityMetrics({
  metrics,
  unit,
}: {
  metrics:
    [
      string,
      number | null,
    ][];
  unit:
    string | null;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {metrics.map(
        ([label, value]) => (
          <div
            key={
              label
            }
            className="rounded-lg bg-neutral-50 px-2.5 py-2"
          >
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
              {label}
            </p>

            <p className="mt-1 text-xs font-semibold text-slate-800">
              {value === null
                ? "—"
                : formatQuantity(value)}

              {value !== null &&
              unit
                ? ` ${unit}`
                : ""}
            </p>
          </div>
        )
      )}
    </div>
  );
}

function OperationInfoCard({
  operation,
}: {
  operation:
    OperationView;
}) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Info
          icon={
            <UserRound className="h-4 w-4" />
          }
          label="Cliente"
          value={
            operation.client
              ?.name ??
            "Sin cliente"
          }
        />

        <Info
          icon={
            <CalendarDays className="h-4 w-4" />
          }
          label="Inicio"
          value={
            formatDateTime(
              operation.startsAt
            )
          }
        />

        <Info
          icon={
            <CalendarDays className="h-4 w-4" />
          }
          label="Fin"
          value={
            formatDateTime(
              operation.endsAt
            )
          }
        />

        <Info
          icon={
            <MapPin className="h-4 w-4" />
          }
          label="Ubicación"
          value={
            operation.location ??
            "Sin ubicación"
          }
        />
      </div>

      {operation.internalNotes ? (
        <div className="mt-5 border-t border-neutral-200 pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Notas internas
          </p>

          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
            {
              operation.internalNotes
            }
          </p>
        </div>
      ) : null}
    </section>
  );
}

function Info({
  icon,
  label,
  value,
}: {
  icon:
    React.ReactNode;

  label:
    string;

  value:
    string;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-400">
        {icon}

        {label}
      </div>

      <p className="mt-2 text-sm font-medium text-slate-800">
        {value}
      </p>
    </div>
  );
}

function OperationGroupCard({
  group,
  editable,
  groups,
  items,
  pendingKey,
  onEditItem,
  onDeleteItem,
  onDeleteGroup,
  onItemQuantityChange,
  onGroupQuantityChange,
}: {
  group:
    OperationGroupView;

  editable:
    boolean;

  groups:
    OperationGroupView[];

  items:
    OperationItemView[];

  pendingKey:
    string | null;

  onEditItem:
    (
      item:
        OperationItemView
    ) => void;

  onDeleteItem:
    (
      item:
        OperationItemView
    ) => void;

  onDeleteGroup:
    (
      group:
        OperationGroupView
    ) => void;

  onItemQuantityChange:
    (
      item:
        OperationItemView,
      quantity:
        number
    ) => void;

  onGroupQuantityChange:
    (
      group:
        OperationGroupView,
      quantity:
        number
    ) => void;
}) {
  const [
    open,
    setOpen,
  ] =
    useState(true);

  const children =
    groups
      .filter(
        (candidate) =>
          candidate.parentGroupId ===
          group.id
      )
      .sort(
        (a, b) =>
          a.position -
          b.position
      );

  const groupItems =
    items
      .filter(
        (item) =>
          item.groupId ===
          group.id
      )
      .sort(
        (a, b) =>
          a.position -
          b.position
      );

  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50">
      <div className="flex items-center gap-3 p-4">
        <button
          type="button"
          onClick={() =>
            setOpen(
              (value) =>
                !value
            )
          }
          className="text-slate-400 hover:text-slate-700"
        >
          {open ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>

        <Boxes className="h-4 w-4 text-emerald-700" />

        <div className="min-w-0 flex-1">
          <p className="font-medium text-slate-900">
            {group.name}
          </p>

          {group.description ? (
            <p className="truncate text-xs text-slate-500">
              {
                group.description
              }
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <QuantityInput
            value={
              group.quantity
            }
            disabled={
              !editable ||
              pendingKey ===
              `group-${group.id}`
            }
            onChange={(
              quantity
            ) =>
              onGroupQuantityChange(
                group,
                quantity
              )
            }
          />

          <button
            type="button"
            disabled={
              !editable ||
              pendingKey ===
              `delete-group-${group.id}`
            }
            onClick={() =>
              onDeleteGroup(
                group
              )
            }
            className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {open ? (
        <div className="space-y-3 border-t border-neutral-200 p-3">
          {groupItems.map(
            (item) => (
              <OperationItemRow
                key={
                  item.id
                }
                item={
                  item
                }
                editable={
                  editable
                }
                pendingKey={
                  pendingKey
                }
                onEdit={() =>
                  onEditItem(
                    item
                  )
                }
                onDelete={() =>
                  onDeleteItem(
                    item
                  )
                }
                onQuantityChange={(
                  quantity
                ) =>
                  onItemQuantityChange(
                    item,
                    quantity
                  )
                }
              />
            )
          )}

          {children.map(
            (child) => (
              <div
                key={
                  child.id
                }
                className="ml-4"
              >
                <OperationGroupCard
                  group={
                    child
                  }
                  editable={
                    editable
                  }
                  groups={
                    groups
                  }
                  items={
                    items
                  }
                  pendingKey={
                    pendingKey
                  }
                  onEditItem={
                    onEditItem
                  }
                  onDeleteItem={
                    onDeleteItem
                  }
                  onDeleteGroup={
                    onDeleteGroup
                  }
                  onItemQuantityChange={
                    onItemQuantityChange
                  }
                  onGroupQuantityChange={
                    onGroupQuantityChange
                  }
                />
              </div>
            )
          )}

          {groupItems.length ===
            0 &&
          children.length ===
            0 ? (
            <p className="px-3 py-2 text-xs text-slate-400">
              Grupo vacío.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function OperationItemRow({
  item,
  editable,
  pendingKey,
  onEdit,
  onDelete,
  onQuantityChange,
}: {
  item:
    OperationItemView;

  editable:
    boolean;

  pendingKey:
    string | null;

  onEdit:
    () => void;

  onDelete:
    () => void;

  onQuantityChange:
    (
      quantity:
        number
    ) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-slate-600">
        {item.type ===
        "PRODUCT" ? (
          <Package className="h-4 w-4" />
        ) : item.type ===
          "SERVICE" ? (
          <Wrench className="h-4 w-4" />
        ) : (
          <Users className="h-4 w-4" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">
          {item.name}
        </p>

        <p className="text-xs text-slate-500">
          {item.type ===
          "PRODUCT"
            ? "Producto"
            : item.type ===
                "SERVICE"
              ? "Servicio"
              : "Recurso"}

          {item.unit
            ? ` · ${item.unit}`
            : ""}
        </p>
      </div>

      <QuantityInput
        value={
          item.quantity
        }
        disabled={
          !editable ||
          pendingKey ===
          `item-${item.id}`
        }
        onChange={
          onQuantityChange
        }
      />

      <button
        type="button"
        disabled={
          !editable
        }
        onClick={
          onEdit
        }
        className="rounded-lg p-2 text-slate-400 transition hover:bg-neutral-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Edit3 className="h-4 w-4" />
      </button>

      <button
        type="button"
        disabled={
          !editable ||
          pendingKey ===
          `delete-item-${item.id}`
        }
        onClick={
          onDelete
        }
        className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

function QuantityInput({
  value,
  disabled,
  onChange,
}: {
  value:
    number;

  disabled?:
    boolean;

  onChange:
    (
      quantity:
        number
    ) => void;
}) {
  const [
    localValue,
    setLocalValue,
  ] =
    useState(
      String(value)
    );

  return (
    <input
      type="number"
      min="0.001"
      step="0.001"
      disabled={
        disabled
      }
      value={
        localValue
      }
      onChange={(
        event
      ) =>
        setLocalValue(
          event.target
            .value
        )
      }
      onBlur={() => {
        const parsed =
          Number(
            localValue
          );

        if (
          Number.isFinite(
            parsed
          ) &&
          parsed > 0
        ) {
          onChange(
            parsed
          );
        } else {
          setLocalValue(
            String(
              value
            )
          );
        }
      }}
      className="h-9 w-20 rounded-lg border border-neutral-300 bg-white px-2 text-right text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100 disabled:bg-neutral-50 disabled:text-slate-900 disabled:opacity-100"
    />
  );
}

function RequirementsCard({
  requirements,
}: {
  requirements:
    Requirements;
}) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="border-b border-neutral-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-emerald-700" />

          <h2 className="font-semibold text-slate-950">
            Necesidades
          </h2>
        </div>

        <p className="mt-1 text-sm text-slate-500">
          Consolidado real
          necesario para ejecutar
          la operación.
        </p>
      </div>

      <div className="space-y-5 p-5">
        <RequirementSection
          title="Productos"
          items={
            requirements.products
          }
          emptyText="Sin productos"
        />

        <RequirementSection
          title="Servicios"
          items={
            requirements.services
          }
          emptyText="Sin servicios"
        />

        <RequirementSection
          title="Recursos"
          items={
            requirements.resources
          }
          emptyText="Sin recursos"
        />

        <div className="border-t border-neutral-200 pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Costo estimado
          </p>

          <p className="mt-1 text-xl font-semibold text-slate-950">
            {formatMoney(
              requirements.estimatedCost
            )}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Basado en los costos
            registrados al momento
            de incorporar los
            ítems.
          </p>
        </div>
      </div>
    </section>
  );
}

function RequirementSection({
  title,
  items,
  emptyText,
}: {
  title:
    string;

  items:
    Requirement[];

  emptyText:
    string;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </p>

      {items.length ===
      0 ? (
        <p className="text-sm text-slate-400">
          {emptyText}
        </p>
      ) : (
        <div className="space-y-2">
          {items.map(
            (
              item,
              index
            ) => (
              <div
                key={`${item.type}-${item.sourceCatalogItemId ?? item.sourceResourceId ?? item.name}-${index}`}
                className="flex items-center justify-between gap-4 text-sm"
              >
                <span className="min-w-0 truncate text-slate-700">
                  {
                    item.name
                  }
                </span>

                <span className="shrink-0 font-medium text-slate-950">
                  {formatQuantity(
                    item.quantity
                  )}

                  {item.unit
                    ? ` ${item.unit}`
                    : ""}
                </span>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

function AddOptionRow({
  icon,
  name,
  description,
  meta,
  pending,
  onAdd,
}: {
  icon:
    React.ReactNode;

  name:
    string;

  description?:
    string | null;

  meta?:
    string;

  pending:
    boolean;

  onAdd:
    () => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-neutral-200 px-3 py-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-slate-600">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-slate-900">
            {name}
          </p>

          {meta ? (
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] text-slate-500">
              {meta}
            </span>
          ) : null}
        </div>

        {description ? (
          <p className="truncate text-xs text-slate-500">
            {description}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        disabled={
          pending
        }
        onClick={
          onAdd
        }
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-800 px-3 text-xs font-medium text-white transition hover:bg-emerald-900 disabled:opacity-50"
      >
        <Plus className="h-3.5 w-3.5" />

        {pending
          ? "Agregando..."
          : "Agregar"}
      </button>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active:
    boolean;

  onClick:
    () => void;

  children:
    React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={
        onClick
      }
      className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
        active
          ? "bg-white text-slate-950 shadow-sm"
          : "text-slate-500 hover:text-slate-800"
      }`}
    >
      {children}
    </button>
  );
}

function EmptySearch() {
  return (
    <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-slate-400">
      No se encontraron
      resultados.
    </div>
  );
}

function EditOperationDialog({
  operation,
  clients,
  onClose,
}: {
  operation:
    OperationView;

  clients:
    ClientOption[];

  onClose:
    () => void;
}) {
  const router =
    useRouter();

  const [
    pending,
    setPending,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState<
      string | null
    >(null);

  const [
    name,
    setName,
  ] =
    useState(
      operation.name
    );

  const [
    description,
    setDescription,
  ] =
    useState(
      operation.description ??
        ""
    );

  const [
    clientId,
    setClientId,
  ] =
    useState(
      operation.client
        ?.id ??
        ""
    );

  const [
    type,
    setType,
  ] =
    useState<
      OperationType
    >(
      operation.type
    );

  const [
    startsAt,
    setStartsAt,
  ] =
    useState(
      toDateTimeLocal(
        operation.startsAt
      )
    );

  const [
    endsAt,
    setEndsAt,
  ] =
    useState(
      toDateTimeLocal(
        operation.endsAt
      )
    );

  const [deliveryAt, setDeliveryAt] = useState(toDateTimeLocal(operation.deliveryAt));
  const [pickupAt, setPickupAt] = useState(toDateTimeLocal(operation.pickupAt));
  const [responsibleName, setResponsibleName] = useState(operation.responsibleName ?? "");
  const [carrierOptions, setCarrierOptions] = useState<Array<{ id: string; name: string; vehicles: Array<{ id: string; name: string; plate: string | null }> }>>([]);
  const [carrierId, setCarrierId] = useState(operation.carrierId ?? "");
  const [vehicleId, setVehicleId] = useState(operation.vehicleId ?? "");
  const [pickupCarrierId, setPickupCarrierId] = useState(operation.pickupCarrierId ?? "");
  const [pickupVehicleId, setPickupVehicleId] = useState(operation.pickupVehicleId ?? "");

  useEffect(() => {
    void fetch("/api/carriers/options", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("No se pudieron cargar transportistas.")))
      .then((data) => setCarrierOptions(data.carriers ?? []))
      .catch(() => setCarrierOptions([]));
  }, []);

  const [
    location,
    setLocation,
  ] =
    useState(
      operation.location ??
        ""
    );

  const [
    internalNotes,
    setInternalNotes,
  ] =
    useState(
      operation.internalNotes ??
        ""
    );

  async function handleSave() {
    if (
      !name.trim()
    ) {
      setError(
        "El nombre es obligatorio."
      );

      return;
    }

    setPending(true);
    setError(null);

    try {
      const response =
        await fetch(
          `/api/operations/${operation.id}`,
          {
            method:
              "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                name,

                description:
                  description ||
                  null,

                clientId:
                  clientId ||
                  null,

                type,

                startsAt:
                  startsAt ||
                  null,

                endsAt:
                  endsAt ||
                  null,

                deliveryAt:
                  deliveryAt ||
                  null,

                pickupAt:
                  pickupAt ||
                  null,

                responsibleName:
                  responsibleName.trim() ||
                  null,

                carrierId: carrierId || null,
                vehicleId: vehicleId || null,
                pickupCarrierId: pickupCarrierId || null,
                pickupVehicleId: pickupVehicleId || null,

                location:
                  location ||
                  null,

                internalNotes:
                  internalNotes ||
                  null,
              }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo actualizar la operación."
        );
      }

      router.refresh();
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      title="Editar operación"
      onClose={
        onClose
      }
    >
      <div className="space-y-4">
        <Field
          label="Nombre"
          required
        >
          <input
            value={
              name
            }
            onChange={(
              event
            ) =>
              setName(
                event.target
                  .value
              )
            }
            className={
              inputClass
            }
          />
        </Field>

        <Field label="Descripción">
          <textarea
            rows={3}
            value={
              description
            }
            onChange={(
              event
            ) =>
              setDescription(
                event.target
                  .value
              )
            }
            className={
              textareaClass
            }
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Tipo">
            <select
              value={
                type
              }
              onChange={(
                event
              ) =>
                setType(
                  event.target
                    .value as OperationType
                )
              }
              className={
                inputClass
              }
            >
              {typeOptions.map(
                (
                  option
                ) => (
                  <option
                    key={
                      option.value
                    }
                    value={
                      option.value
                    }
                  >
                    {
                      option.label
                    }
                  </option>
                )
              )}
            </select>
          </Field>

          <Field label="Cliente">
            <select
              value={
                clientId
              }
              onChange={(
                event
              ) =>
                setClientId(
                  event.target
                    .value
                )
              }
              className={
                inputClass
              }
            >
              <option value="">
                Sin cliente
              </option>

              {clients.map(
                (
                  client
                ) => (
                  <option
                    key={
                      client.id
                    }
                    value={
                      client.id
                    }
                  >
                    {
                      client.name
                    }
                  </option>
                )
              )}
            </select>
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Inicio">
            <input
              type="datetime-local"
              value={
                startsAt
              }
              onChange={(
                event
              ) =>
                setStartsAt(
                  event.target
                    .value
                )
              }
              className={
                inputClass
              }
            />
          </Field>

          <Field label="Fin">
            <input
              type="datetime-local"
              value={
                endsAt
              }
              onChange={(
                event
              ) =>
                setEndsAt(
                  event.target
                    .value
                )
              }
              className={
                inputClass
              }
            />
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Entrega planificada">
            <input
              type="datetime-local"
              value={deliveryAt}
              onChange={(event) => setDeliveryAt(event.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Retiro planificado">
            <input
              type="datetime-local"
              value={pickupAt}
              onChange={(event) => setPickupAt(event.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Responsable">
          <input
            value={responsibleName}
            onChange={(event) => setResponsibleName(event.target.value)}
            placeholder="Responsable operativo"
            className={inputClass}
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Transportista entrega / operación">
            <select value={carrierId} onChange={(event) => { setCarrierId(event.target.value); setVehicleId(""); }} className={inputClass}>
              <option value="">Sin transportista</option>
              {carrierOptions.map((carrier) => <option key={carrier.id} value={carrier.id}>{carrier.name}</option>)}
            </select>
          </Field>
          <Field label="Vehículo entrega / operación">
            <select value={vehicleId} onChange={(event) => setVehicleId(event.target.value)} className={inputClass}>
              <option value="">Sin vehículo</option>
              {(carrierOptions.find((carrier) => carrier.id === carrierId)?.vehicles ?? []).map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}{vehicle.plate ? ` · ${vehicle.plate}` : ""}</option>)}
            </select>
          </Field>
          <Field label="Transportista retiro">
            <select value={pickupCarrierId} onChange={(event) => { setPickupCarrierId(event.target.value); setPickupVehicleId(""); }} className={inputClass}>
              <option value="">Usar general / sin transportista</option>
              {carrierOptions.map((carrier) => <option key={carrier.id} value={carrier.id}>{carrier.name}</option>)}
            </select>
          </Field>
          <Field label="Vehículo retiro">
            <select value={pickupVehicleId} onChange={(event) => setPickupVehicleId(event.target.value)} className={inputClass}>
              <option value="">Usar general / sin vehículo</option>
              {(carrierOptions.find((carrier) => carrier.id === pickupCarrierId)?.vehicles ?? []).map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}{vehicle.plate ? ` · ${vehicle.plate}` : ""}</option>)}
            </select>
          </Field>
        </div>

        <Field label="Ubicación">
          <input
            value={
              location
            }
            onChange={(
              event
            ) =>
              setLocation(
                event.target
                  .value
              )
            }
            className={
              inputClass
            }
          />
        </Field>

        <Field label="Notas internas">
          <textarea
            rows={3}
            value={
              internalNotes
            }
            onChange={(
              event
            ) =>
              setInternalNotes(
                event.target
                  .value
              )
            }
            className={
              textareaClass
            }
          />
        </Field>

        {error ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
          <button
            type="button"
            disabled={
              pending
            }
            onClick={
              onClose
            }
            className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-slate-700"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={
              pending
            }
            onClick={
              handleSave
            }
            className="h-10 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending
              ? "Guardando..."
              : "Guardar cambios"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function EditOperationItemDialog({
  operationId,
  item,
  onClose,
}: {
  operationId:
    string;

  item:
    OperationItemView;

  onClose:
    () => void;
}) {
  const router =
    useRouter();

  const [
    pending,
    setPending,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState<
      string | null
    >(null);

  const [
    name,
    setName,
  ] =
    useState(
      item.name
    );

  const [
    description,
    setDescription,
  ] =
    useState(
      item.description ??
        ""
    );

  const [
    unit,
    setUnit,
  ] =
    useState(
      item.unit ??
        ""
    );

  const [
    quantity,
    setQuantity,
  ] =
    useState(
      String(
        item.quantity
      )
    );

  const [
    unitCost,
    setUnitCost,
  ] =
    useState(
      String(
        item.unitCost
      )
    );

  async function handleSave() {
    const parsedQuantity =
      Number(
        quantity
      );

    const parsedCost =
      Number(
        unitCost
      );

    if (
      !name.trim()
    ) {
      setError(
        "El nombre es obligatorio."
      );

      return;
    }

    if (
      !Number.isFinite(
        parsedQuantity
      ) ||
      parsedQuantity <= 0
    ) {
      setError(
        "La cantidad debe ser mayor a cero."
      );

      return;
    }

    if (
      !Number.isFinite(
        parsedCost
      ) ||
      parsedCost < 0
    ) {
      setError(
        "El costo no puede ser negativo."
      );

      return;
    }

    setPending(true);
    setError(null);

    try {
      const response =
        await fetch(
          `/api/operations/${operationId}/items/${item.id}`,
          {
            method:
              "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                name,

                description:
                  description ||
                  null,

                unit:
                  unit ||
                  null,

                quantity:
                  parsedQuantity,

                unitCost:
                  parsedCost,

                position:
                  item.position,
              }),
          }
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "No se pudo actualizar el ítem."
        );
      }

      router.refresh();
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Ocurrió un error inesperado."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      title="Editar ítem"
      onClose={
        onClose
      }
    >
      <div className="space-y-4">
        <Field
          label="Nombre"
          required
        >
          <input
            value={
              name
            }
            onChange={(
              event
            ) =>
              setName(
                event.target
                  .value
              )
            }
            className={
              inputClass
            }
          />
        </Field>

        <Field label="Descripción">
          <textarea
            rows={3}
            value={
              description
            }
            onChange={(
              event
            ) =>
              setDescription(
                event.target
                  .value
              )
            }
            className={
              textareaClass
            }
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Unidad">
            <input
              value={
                unit
              }
              onChange={(
                event
              ) =>
                setUnit(
                  event.target
                    .value
                )
              }
              className={
                inputClass
              }
            />
          </Field>

          <Field label="Cantidad">
            <input
              type="number"
              min="0.001"
              step="0.001"
              value={
                quantity
              }
              onChange={(
                event
              ) =>
                setQuantity(
                  event.target
                    .value
                )
              }
              className={
                inputClass
              }
            />
          </Field>

          <Field label="Costo unitario">
            <input
              type="number"
              min="0"
              step="0.01"
              value={
                unitCost
              }
              onChange={(
                event
              ) =>
                setUnitCost(
                  event.target
                    .value
                )
              }
              className={
                inputClass
              }
            />
          </Field>
        </div>

        {error ? (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
          <button
            type="button"
            disabled={
              pending
            }
            onClick={
              onClose
            }
            className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-slate-700"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={
              pending
            }
            onClick={
              handleSave
            }
            className="h-10 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white disabled:opacity-50"
          >
            {pending
              ? "Guardando..."
              : "Guardar cambios"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title:
    string;

  onClose:
    () => void;

  children:
    React.ReactNode;
}) {
  const { handleBackdropMouseDown } = useModalDismiss({
    onClose,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={handleBackdropMouseDown}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
          <h2 className="text-lg font-semibold text-slate-950">
            {title}
          </h2>

          <button
            type="button"
            onClick={
              onClose
            }
            className="text-sm text-slate-500 hover:text-slate-900"
          >
            Cerrar
          </button>
        </div>

        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label:
    string;

  required?:
    boolean;

  children:
    React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}

        {required ? (
          <span className="text-red-500">
            {" "}
            *
          </span>
        ) : null}
      </span>

      {children}
    </label>
  );
}

function formatDateTime(
  value:
    | string
    | null
) {
  if (!value) {
    return "Sin definir";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "Sin definir";
  }

  return new Intl.DateTimeFormat(
    "es-AR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  ).format(date);
}

function toDateTimeLocal(
  value:
    | string
    | null
) {
  if (!value) {
    return "";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "";
  }

  const pad = (
    number:
      number
  ) =>
    String(number).padStart(
      2,
      "0"
    );

  return `${date.getFullYear()}-${pad(
    date.getMonth() + 1
  )}-${pad(
    date.getDate()
  )}T${pad(
    date.getHours()
  )}:${pad(
    date.getMinutes()
  )}`;
}

function formatQuantity(
  value:
    number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits:
        3,
    }
  ).format(value);
}

function formatMoney(
  value:
    number
) {
  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits:
        2,
    }
  ).format(value);
}

const inputClass =
  "h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100";

const textareaClass =
  "w-full resize-none rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100";