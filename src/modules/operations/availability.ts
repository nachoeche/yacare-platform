import { Prisma } from "@/generated/prisma/client";

import {
  prisma,
} from "@/lib/prisma";

import {
  calculateOperationRequirements,
} from "./calculations";

export type ProductAvailabilityState =
  | "AVAILABLE"
  | "SHORTAGE"
  | "SCHEDULE_REQUIRED"
  | "NOT_TRACKED"
  | "SOURCE_MISSING";

export type ResourceAvailabilityState =
  | "AVAILABLE"
  | "SHORTAGE"
  | "SCHEDULE_REQUIRED"
  | "SOURCE_MISSING";

export type ProductAvailability = {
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

  warehouseStock?:
    | number
    | null;

  allocatedToOperation?:
    | number
    | null;

  outside?:
    | number
    | null;

  pendingInspection?:
    | number
    | null;

  outOfService?:
    | number
    | null;

  subrentalAvailable?: number;

  missing:
    | number
    | null;

  state:
    ProductAvailabilityState;
};

export type ResourceAvailability = {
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
    ResourceAvailabilityState;
};

export type OperationAvailabilitySummary = {
  products:
    ProductAvailability[];

  resources:
    ResourceAvailability[];

  hasShortages: boolean;

  requiresProductSchedule:
    boolean;

  requiresResourceSchedule:
    boolean;

  hasMissingSources:
    boolean;
};

export async function calculateOperationAvailability(
  companyId: string,
  operationId: string,
  tx?: Prisma.TransactionClient
): Promise<OperationAvailabilitySummary> {
  const db = tx ?? prisma;

  const operation =
    await db.operation.findFirst({
      where: {
        id:
          operationId,

        companyId,
      },

      select: {
        id: true,
        startsAt: true,
        endsAt: true,
      },
    });

  if (!operation) {
    throw new Error(
      "La operación no existe."
    );
  }

  const requirements =
    await calculateOperationRequirements(
      companyId,
      operationId,
      tx
    );

  const productIds =
    Array.from(
      new Set(
        requirements.products
          .map(
            (requirement) =>
              requirement.sourceCatalogItemId
          )
          .filter(
            (
              id
            ): id is string =>
              Boolean(id)
          )
      )
    );

  const resourceIds =
    Array.from(
      new Set(
        requirements.resources
          .map(
            (requirement) =>
              requirement.sourceResourceId
          )
          .filter(
            (
              id
            ): id is string =>
              Boolean(id)
          )
      )
    );

  const [
    catalogItems,
    stockMovements,
    productReservations,
    returnableBalances,
    subrentals,
    resources,
    resourceReservations,
  ] =
    await Promise.all([
      productIds.length >
      0
        ? db.catalogItem.findMany({
            where: {
              companyId,

              id: {
                in:
                  productIds,
              },
            },

            select: {
              id: true,
            },
          })
        : Promise.resolve(
            []
          ),

      productIds.length >
      0
        ? db.stockMovement.findMany({
            where: {
              companyId,

              catalogItemId: {
                in:
                  productIds,
              },
            },

            select: {
              catalogItemId:
                true,

              type:
                true,

              quantity:
                true,
            },
          })
        : Promise.resolve(
            []
          ),

      productIds.length >
      0
        ? db.productReservation.findMany({
            where: {
              companyId,

              catalogItemId: {
                in:
                  productIds,
              },

              status:
                "RESERVED",

              operationId: {
                not:
                  operationId,
              },
            },

            select: {
              operationId:
                true,

              catalogItemId:
                true,

              quantity:
                true,

              startsAt:
                true,

              endsAt:
                true,
            },
          })
        : Promise.resolve(
            []
          ),

      productIds.length > 0
        ? db.returnableInventoryBalance.findMany({
            where: {
              companyId,
              catalogItemId: { in: productIds },
            },
            select: {
              catalogItemId: true,
              state: true,
              quantity: true,
            },
          })
        : Promise.resolve([]),

      productIds.length > 0 && operation.startsAt && operation.endsAt
        ? db.subrental.findMany({
            where: {
              companyId,
              catalogItemId: { in: productIds },
              status: "CONFIRMED",
              startsAt: { lt: operation.endsAt },
              endsAt: { gt: operation.startsAt },
              OR: [
                { operationId: null },
                { operationId },
              ],
            },
            select: {
              catalogItemId: true,
              quantity: true,
            },
          })
        : Promise.resolve([]),

      resourceIds.length >
      0
        ? db.resource.findMany({
            where: {
              companyId,

              id: {
                in:
                  resourceIds,
              },
            },

            select: {
              id: true,

              totalQuantity:
                true,

              releasePolicy:
                true,
            },
          })
        : Promise.resolve(
            []
          ),

      resourceIds.length >
      0
        ? db.resourceReservation.findMany({
            where: {
              companyId,

              resourceId: {
                in:
                  resourceIds,
              },

              operationId: {
                not:
                  operationId,
              },

              status: {
                in: [
                  "RESERVED",
                  "PENDING_RELEASE",
                ],
              },
            },

            select: {
              resourceId:
                true,

              quantity:
                true,

              startsAt:
                true,

              endsAt:
                true,

              status:
                true,
            },
          })
        : Promise.resolve(
            []
          ),
    ]);

  const returnableReservationOperationIds =
    Array.from(
      new Set(
        productReservations.map(
          (reservation) =>
            reservation.operationId
        )
      )
    );

  if (
    operationId &&
    !returnableReservationOperationIds.includes(operationId)
  ) {
    returnableReservationOperationIds.push(operationId);
  }

  const returnableMovements =
    productIds.length > 0 &&
    returnableReservationOperationIds.length > 0
      ? await db.returnableInventoryMovement.findMany({
          where: {
            companyId,
            catalogItemId: { in: productIds },
            operationId: { in: returnableReservationOperationIds },
          },
          select: {
            operationId: true,
            catalogItemId: true,
            quantity: true,
            fromState: true,
            toState: true,
          },
        })
      : [];

  const returnResolutionRows =
    returnableReservationOperationIds.length > 0
      ? await db.returnRecordItem.findMany({
          where: {
            catalogItemId: { in: productIds },
            returnRecord: {
              companyId,
              operationId: { in: returnableReservationOperationIds },
            },
          },
          select: {
            catalogItemId: true,
            returnedOkQuantity: true,
            damagedQuantity: true,
            lostQuantity: true,
            returnRecord: { select: { operationId: true } },
          },
        })
      : [];

  const returnResolvedMap = new Map<string, number>();

  for (const row of returnResolutionRows) {
    const key = `${row.returnRecord.operationId}:${row.catalogItemId}`;
    returnResolvedMap.set(
      key,
      (returnResolvedMap.get(key) ?? 0) +
        Number(row.returnedOkQuantity) +
        Number(row.damagedQuantity) +
        Number(row.lostQuantity)
    );
  }

  const catalogItemMap =
    new Map(
      catalogItems.map(
        (item) => [
          item.id,
          item,
        ]
      )
    );

  const resourceMap =
    new Map(
      resources.map(
        (resource) => [
          resource.id,
          resource,
        ]
      )
    );

  const physicalStockMap =
    new Map<
      string,
      number
    >();

  for (
    const movement
    of stockMovements
  ) {
    const current =
      physicalStockMap.get(
        movement.catalogItemId
      ) ?? 0;

    const quantity =
      Number(
        movement.quantity
      );

    physicalStockMap.set(
      movement.catalogItemId,
      current + quantity
    );
  }

  const returnableStateMap =
    new Map<
      string,
      Record<string, number>
    >();

  for (const balance of returnableBalances) {
    const states =
      returnableStateMap.get(
        balance.catalogItemId
      ) ?? {};

    states[balance.state] =
      Number(balance.quantity);

    returnableStateMap.set(
      balance.catalogItemId,
      states
    );
  }

  const returnableOperationStateMap =
    new Map<
      string,
      Record<string, number>
    >();

  for (const movement of returnableMovements) {
    if (!movement.operationId) {
      continue;
    }

    const key =
      `${movement.operationId}:${movement.catalogItemId}`;

    const states =
      returnableOperationStateMap.get(key) ?? {};

    const quantity =
      Number(movement.quantity);

    if (movement.fromState) {
      states[movement.fromState] =
        (states[movement.fromState] ?? 0) - quantity;
    }

    if (movement.toState) {
      states[movement.toState] =
        (states[movement.toState] ?? 0) + quantity;
    }

    returnableOperationStateMap.set(
      key,
      states
    );
  }

  const consumableReservedMap =
    new Map<string, number>();

  for (const reservation of productReservations) {
    const current =
      consumableReservedMap.get(
        reservation.catalogItemId
      ) ?? 0;

    consumableReservedMap.set(
      reservation.catalogItemId,
      current + Number(reservation.quantity)
    );
  }

  const resourceReservedMap =
    new Map<
      string,
      number
    >();

  const hasSchedule =
    operation.startsAt !==
      null &&
    operation.endsAt !==
      null;

  if (hasSchedule) {
    for (
      const reservation
      of resourceReservations
    ) {
      const blocks =
        reservation.status ===
        "PENDING_RELEASE"
          ? true
          : datesOverlap(
              reservation.startsAt,
              reservation.endsAt,
              operation.startsAt!,
              operation.endsAt!
            );

      if (!blocks) {
        continue;
      }

      const current =
        resourceReservedMap.get(
          reservation.resourceId
        ) ?? 0;

      resourceReservedMap.set(
        reservation.resourceId,
        current +
          Number(
            reservation.quantity
          )
      );
    }
  }

  const subrentalAvailableMap = new Map<string, number>();

  for (const subrental of subrentals) {
    const current = subrentalAvailableMap.get(subrental.catalogItemId) ?? 0;
    subrentalAvailableMap.set(
      subrental.catalogItemId,
      current + Number(subrental.quantity)
    );
  }

  const products:
    ProductAvailability[] =
      requirements.products.map(
        (
          requirement
        ) => {
          const catalogItemId =
            requirement.sourceCatalogItemId;

          if (
            !catalogItemId
          ) {
            return {
              type:
                "PRODUCT",

              sourceCatalogItemId:
                null,

              name:
                requirement.name,

              unit:
                requirement.unit,

              required:
                requirement.quantity,

              trackStock:
                false,

              physicalStock:
                null,

              reserved:
                null,

              available:
                null,

              missing:
                null,

              state:
                "SOURCE_MISSING",
            };
          }

          const catalogItem =
            catalogItemMap.get(
              catalogItemId
            );

          if (
            !catalogItem
          ) {
            return {
              type:
                "PRODUCT",

              sourceCatalogItemId:
                catalogItemId,

              name:
                requirement.name,

              unit:
                requirement.unit,

              required:
                requirement.quantity,

              trackStock:
                false,

              physicalStock:
                null,

              reserved:
                null,

              available:
                null,

              missing:
                null,

              state:
                "SOURCE_MISSING",
            };
          }

          if (
            requirement.operationalTypeSnapshot === "NON_STOCK" ||
            requirement.operationalTypeSnapshot === null
          ) {
            return {
              type:
                "PRODUCT",

              sourceCatalogItemId:
                catalogItemId,

              name:
                requirement.name,

              unit:
                requirement.unit,

              required:
                requirement.quantity,

              trackStock:
                false,

              physicalStock:
                null,

              reserved:
                null,

              available:
                null,

              missing:
                null,

              state:
                "NOT_TRACKED",
            };
          }

          const physicalStock =
            physicalStockMap.get(
              catalogItemId
            ) ?? 0;

          if (
            requirement.operationalTypeSnapshot ===
              "RETURNABLE"
          ) {
            if (!hasSchedule) {
              return {
                type: "PRODUCT",
                sourceCatalogItemId: catalogItemId,
                name: requirement.name,
                unit: requirement.unit,
                required: requirement.quantity,
                trackStock: true,
                physicalStock,
                reserved: null,
                available: null,
                missing: null,
                state: "SCHEDULE_REQUIRED",
              };
            }

            const states =
              returnableStateMap.get(catalogItemId) ?? {};

            const warehouseStock =
              states.WAREHOUSE ?? 0;

            const outside =
              states.DELIVERED ?? 0;

            const pendingInspection =
              states.RETURNED ?? 0;

            const outOfService =
              (states.DAMAGED ?? 0) +
              (states.IN_REPAIR ?? 0) +
              (states.LOST ?? 0);

            const ownStates =
              returnableOperationStateMap.get(
                `${operationId}:${catalogItemId}`
              ) ?? {};

            const allocatedToOperation =
              Math.max(
                (ownStates.PREPARED ?? 0) +
                  (ownStates.DELIVERED ?? 0),
                0
              );

            let reserved = 0;

            for (const reservation of productReservations) {
              if (
                reservation.catalogItemId !== catalogItemId
              ) {
                continue;
              }

              const overlaps =
                !reservation.startsAt ||
                !reservation.endsAt ||
                datesOverlap(
                  reservation.startsAt,
                  reservation.endsAt,
                  operation.startsAt!,
                  operation.endsAt!
                );

              if (!overlaps) {
                continue;
              }

              const reservationStates =
                returnableOperationStateMap.get(
                  `${reservation.operationId}:${catalogItemId}`
                ) ?? {};

              const physicallyAllocated =
                Math.max(
                  (reservationStates.PREPARED ?? 0) +
                    (reservationStates.DELIVERED ?? 0),
                  0
                );

              const resolved =
                returnResolvedMap.get(
                  `${reservation.operationId}:${catalogItemId}`
                ) ?? 0;

              reserved += Math.max(
                Number(reservation.quantity) -
                  physicallyAllocated -
                  resolved,
                0
              );
            }

            const subrentalAvailable =
              subrentalAvailableMap.get(catalogItemId) ?? 0;

            const available =
              Math.max(
                warehouseStock +
                  allocatedToOperation +
                  subrentalAvailable -
                  reserved,
                0
              );

            const missing =
              Math.max(
                requirement.quantity - available,
                0
              );

            return {
              type: "PRODUCT",
              sourceCatalogItemId: catalogItemId,
              name: requirement.name,
              unit: requirement.unit,
              required: requirement.quantity,
              trackStock: true,
              physicalStock,
              reserved,
              available,
              warehouseStock,
              allocatedToOperation,
              outside,
              pendingInspection,
              outOfService,
              subrentalAvailable,
              missing,
              state:
                missing > 0
                  ? "SHORTAGE"
                  : "AVAILABLE",
            };
          }

          const reserved =
            consumableReservedMap.get(
              catalogItemId
            ) ?? 0;

          const available =
            Math.max(
              physicalStock - reserved,
              0
            );

          const missing =
            Math.max(
              requirement.quantity - available,
              0
            );

          return {
            type: "PRODUCT",
            sourceCatalogItemId: catalogItemId,
            name: requirement.name,
            unit: requirement.unit,
            required: requirement.quantity,
            trackStock: true,
            physicalStock,
            reserved,
            available,
            missing,
            state:
              missing > 0
                ? "SHORTAGE"
                : "AVAILABLE",
          };
        }
      );

  const resourcesAvailability:
    ResourceAvailability[] =
      requirements.resources.map(
        (
          requirement
        ) => {
          const resourceId =
            requirement.sourceResourceId;

          if (
            !resourceId
          ) {
            return {
              type:
                "RESOURCE",

              sourceResourceId:
                null,

              name:
                requirement.name,

              unit:
                requirement.unit,

              required:
                requirement.quantity,

              totalQuantity:
                null,

              reserved:
                null,

              available:
                null,

              missing:
                null,

              releasePolicy:
                null,

              state:
                "SOURCE_MISSING",
            };
          }

          const resource =
            resourceMap.get(
              resourceId
            );

          if (!resource) {
            return {
              type:
                "RESOURCE",

              sourceResourceId:
                resourceId,

              name:
                requirement.name,

              unit:
                requirement.unit,

              required:
                requirement.quantity,

              totalQuantity:
                null,

              reserved:
                null,

              available:
                null,

              missing:
                null,

              releasePolicy:
                null,

              state:
                "SOURCE_MISSING",
            };
          }

          const totalQuantity =
            Number(
              resource.totalQuantity
            );

          if (!hasSchedule) {
            return {
              type:
                "RESOURCE",

              sourceResourceId:
                resourceId,

              name:
                requirement.name,

              unit:
                requirement.unit,

              required:
                requirement.quantity,

              totalQuantity,

              reserved:
                null,

              available:
                null,

              missing:
                null,

              releasePolicy:
                resource.releasePolicy,

              state:
                "SCHEDULE_REQUIRED",
            };
          }

          const reserved =
            resourceReservedMap.get(
              resourceId
            ) ?? 0;

          const available =
            Math.max(
              totalQuantity -
                reserved,
              0
            );

          const missing =
            Math.max(
              requirement.quantity -
                available,
              0
            );

          return {
            type:
              "RESOURCE",

            sourceResourceId:
              resourceId,

            name:
              requirement.name,

            unit:
              requirement.unit,

            required:
              requirement.quantity,

            totalQuantity,

            reserved,

            available,

            missing,

            releasePolicy:
              resource.releasePolicy,

            state:
              missing > 0
                ? "SHORTAGE"
                : "AVAILABLE",
          };
        }
      );

  return {
    products,

    resources:
      resourcesAvailability,

    hasShortages:
      products.some(
        (item) =>
          item.state ===
          "SHORTAGE"
      ) ||
      resourcesAvailability.some(
        (item) =>
          item.state ===
          "SHORTAGE"
      ),

    requiresProductSchedule:
      products.some(
        (item) =>
          item.state ===
          "SCHEDULE_REQUIRED"
      ),

    requiresResourceSchedule:
      resourcesAvailability.some(
        (item) =>
          item.state ===
          "SCHEDULE_REQUIRED"
      ),

    hasMissingSources:
      products.some(
        (item) =>
          item.state ===
          "SOURCE_MISSING"
      ) ||
      resourcesAvailability.some(
        (item) =>
          item.state ===
          "SOURCE_MISSING"
      ),
  };
}

function datesOverlap(
  existingStartsAt: Date,
  existingEndsAt: Date,
  requestedStartsAt: Date,
  requestedEndsAt: Date
) {
  return (
    existingStartsAt <
      requestedEndsAt &&
    existingEndsAt >
      requestedStartsAt
  );
}