import {
  prisma,
} from "@/lib/prisma";

import {
  calculateOperationRequirements,
} from "./calculations";

export type ProductAvailabilityState =
  | "AVAILABLE"
  | "SHORTAGE"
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

  requiresResourceSchedule:
    boolean;

  hasMissingSources:
    boolean;
};

export async function calculateOperationAvailability(
  companyId: string,
  operationId: string
): Promise<OperationAvailabilitySummary> {
  const operation =
    await prisma.operation.findFirst({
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
      operationId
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
    resources,
    resourceReservations,
  ] =
    await Promise.all([
      productIds.length >
      0
        ? prisma.catalogItem.findMany({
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
        ? prisma.stockMovement.findMany({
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
        ? prisma.productReservation.findMany({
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
              catalogItemId:
                true,

              quantity:
                true,
            },
          })
        : Promise.resolve(
            []
          ),

      productIds.length > 0
        ? prisma.returnableInventoryBalance.findMany({
            where: {
              companyId,
              catalogItemId: { in: productIds },
              state: { in: ["WAREHOUSE", "PREPARED", "DELIVERED"] },
            },
            select: {
              catalogItemId: true,
              quantity: true,
            },
          })
        : Promise.resolve([]),

      resourceIds.length >
      0
        ? prisma.resource.findMany({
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
        ? prisma.resourceReservation.findMany({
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

  const returnableServiceableMap =
    new Map<string, number>();

  for (const balance of returnableBalances) {
    const current = returnableServiceableMap.get(balance.catalogItemId) ?? 0;
    returnableServiceableMap.set(
      balance.catalogItemId,
      current + Number(balance.quantity)
    );
  }

  const productReservedMap =
    new Map<
      string,
      number
    >();

  for (
    const reservation
    of productReservations
  ) {
    const current =
      productReservedMap.get(
        reservation.catalogItemId
      ) ?? 0;

    productReservedMap.set(
      reservation.catalogItemId,
      current +
        Number(
          reservation.quantity
        )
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

          const reserved =
            productReservedMap.get(
              catalogItemId
            ) ?? 0;

          const serviceableStock =
            requirement.operationalTypeSnapshot === "RETURNABLE"
              ? returnableServiceableMap.get(catalogItemId) ?? 0
              : physicalStock;

          const available =
            Math.max(
              serviceableStock -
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
              true,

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