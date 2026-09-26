import {
  Prisma,
} from "@/generated/prisma/client";

import {
  prisma,
} from "@/lib/prisma";

import {
  calculateOperationRequirements,
} from "./calculations";

export type ProductReservationPlanItem = {
  catalogItemId: string;
  quantity: number;
};

export type ResourceReservationPlanItem = {
  resourceId: string;
  quantity: number;

  startsAt: Date;
  endsAt: Date;

  releasePolicy:
    | "AUTO"
    | "MANUAL";
};

export type OperationReservationPlan = {
  companyId: string;
  operationId: string;

  products:
    ProductReservationPlanItem[];

  resources:
    ResourceReservationPlanItem[];
};

export type OperationReservationSyncResult = {
  productReservations: number;
  resourceReservations: number;
};

/**
 * Construye el plan de reservas que debería tener
 * una operación según sus necesidades actuales.
 *
 * Esta función NO modifica la base de datos.
 */
export async function buildOperationReservationPlan(
  companyId: string,
  operationId: string
): Promise<OperationReservationPlan> {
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

  /*
   * PRODUCTOS
   *
   * Para poder reservar un producto necesitamos
   * conservar la referencia al CatalogItem maestro.
   */
  const productRequirementsWithMissingSource =
    requirements.products.filter(
      (requirement) =>
        !requirement.sourceCatalogItemId
    );

  if (
    productRequirementsWithMissingSource.length >
    0
  ) {
    throw new Error(
      "Hay productos de la operación que ya no tienen un producto de catálogo asociado."
    );
  }

  const productIds =
    Array.from(
      new Set(
        requirements.products.map(
          (requirement) =>
            requirement.sourceCatalogItemId as string
        )
      )
    );

  const catalogItems =
    productIds.length > 0
      ? await prisma.catalogItem.findMany({
          where: {
            companyId,

            id: {
              in:
                productIds,
            },

            type:
              "PRODUCT",
          },

          select: {
            id: true,
            trackStock: true,
          },
        })
      : [];

  const catalogItemMap =
    new Map(
      catalogItems.map(
        (item) => [
          item.id,
          item,
        ]
      )
    );

  const missingCatalogItems =
    productIds.filter(
      (catalogItemId) =>
        !catalogItemMap.has(
          catalogItemId
        )
    );

  if (
    missingCatalogItems.length >
    0
  ) {
    throw new Error(
      "Hay productos de la operación que ya no existen o no pertenecen a esta empresa."
    );
  }

  const products:
    ProductReservationPlanItem[] =
      requirements.products
        .filter(
          (requirement) => {
            const catalogItemId =
              requirement.sourceCatalogItemId;

            if (
              !catalogItemId
            ) {
              return false;
            }

            return (
              catalogItemMap.get(
                catalogItemId
              )?.trackStock ===
              true
            );
          }
        )
        .map(
          (requirement) => ({
            catalogItemId:
              requirement.sourceCatalogItemId as string,

            quantity:
              requirement.quantity,
          })
        );

  /*
   * RECURSOS
   *
   * Todo recurso necesita una referencia al
   * Resource maestro.
   */
  const resourceRequirementsWithMissingSource =
    requirements.resources.filter(
      (requirement) =>
        !requirement.sourceResourceId
    );

  if (
    resourceRequirementsWithMissingSource.length >
    0
  ) {
    throw new Error(
      "Hay recursos de la operación que ya no tienen un recurso maestro asociado."
    );
  }

  /*
   * Si hay recursos, la operación debe tener
   * una ventana temporal.
   */
  if (
    requirements.resources.length >
      0 &&
    (
      !operation.startsAt ||
      !operation.endsAt
    )
  ) {
    throw new Error(
      "La operación debe tener fecha y hora de inicio y fin para reservar recursos."
    );
  }

  if (
    operation.startsAt &&
    operation.endsAt &&
    operation.endsAt <=
      operation.startsAt
  ) {
    throw new Error(
      "La fecha de fin de la operación debe ser posterior a la fecha de inicio."
    );
  }

  const resourceIds =
    Array.from(
      new Set(
        requirements.resources.map(
          (requirement) =>
            requirement.sourceResourceId as string
        )
      )
    );

  const resourcesMaster =
    resourceIds.length > 0
      ? await prisma.resource.findMany({
          where: {
            companyId,

            id: {
              in:
                resourceIds,
            },
          },

          select: {
            id: true,
            releasePolicy: true,
          },
        })
      : [];

  const resourceMap =
    new Map(
      resourcesMaster.map(
        (resource) => [
          resource.id,
          resource,
        ]
      )
    );

  const missingResources =
    resourceIds.filter(
      (resourceId) =>
        !resourceMap.has(
          resourceId
        )
    );

  if (
    missingResources.length >
    0
  ) {
    throw new Error(
      "Hay recursos de la operación que ya no existen o no pertenecen a esta empresa."
    );
  }

  const resources:
    ResourceReservationPlanItem[] =
      requirements.resources.map(
        (requirement) => {
          const resourceId =
            requirement.sourceResourceId as string;

          const resource =
            resourceMap.get(
              resourceId
            );

          if (!resource) {
            throw new Error(
              "No se pudo obtener uno de los recursos de la operación."
            );
          }

          if (
            !operation.startsAt ||
            !operation.endsAt
          ) {
            throw new Error(
              "La operación debe tener fecha y hora de inicio y fin para reservar recursos."
            );
          }

          return {
            resourceId,

            quantity:
              requirement.quantity,

            startsAt:
              operation.startsAt,

            endsAt:
              operation.endsAt,

            releasePolicy:
              resource.releasePolicy,
          };
        }
      );

  return {
    companyId,
    operationId,

    products,
    resources,
  };
}

/**
 * Aplica un plan de reservas utilizando una
 * transacción Prisma ya existente.
 *
 * La función es idempotente:
 * ejecutar nuevamente el mismo plan actualiza
 * las reservas existentes en vez de duplicarlas.
 */
export async function applyOperationReservationPlan(
  tx: Prisma.TransactionClient,
  plan: OperationReservationPlan
): Promise<OperationReservationSyncResult> {
  const desiredProductIds =
    plan.products.map(
      (item) =>
        item.catalogItemId
    );

  const desiredResourceIds =
    plan.resources.map(
      (item) =>
        item.resourceId
    );

  /*
   * Eliminar reservas activas que ya no formen
   * parte de la operación.
   *
   * No tocamos reservas históricas:
   * CONSUMED / RELEASED / CANCELLED.
   */
  await tx.productReservation.deleteMany({
    where: {
      companyId:
        plan.companyId,

      operationId:
        plan.operationId,

      status:
        "RESERVED",

      ...(desiredProductIds.length >
      0
        ? {
            catalogItemId: {
              notIn:
                desiredProductIds,
            },
          }
        : {}),
    },
  });

  await tx.resourceReservation.deleteMany({
    where: {
      companyId:
        plan.companyId,

      operationId:
        plan.operationId,

      status:
        "RESERVED",

      ...(desiredResourceIds.length >
      0
        ? {
            resourceId: {
              notIn:
                desiredResourceIds,
            },
          }
        : {}),
    },
  });

  /*
   * Productos.
   *
   * La cantidad reservada representa la necesidad
   * completa de la operación, incluso si hoy existe
   * un faltante físico.
   */
  for (
    const item
    of plan.products
  ) {
    await tx.productReservation.upsert({
      where: {
        operationId_catalogItemId: {
          operationId:
            plan.operationId,

          catalogItemId:
            item.catalogItemId,
        },
      },

      create: {
        companyId:
          plan.companyId,

        operationId:
          plan.operationId,

        catalogItemId:
          item.catalogItemId,

        quantity:
          new Prisma.Decimal(
            item.quantity
          ),

        status:
          "RESERVED",
      },

      update: {
        quantity:
          new Prisma.Decimal(
            item.quantity
          ),

        status:
          "RESERVED",

        consumedAt:
          null,

        releasedAt:
          null,
      },
    });
  }

  /*
   * Recursos.
   *
   * La política AUTO / MANUAL se copia a la
   * reserva como snapshot.
   */
  for (
    const item
    of plan.resources
  ) {
    await tx.resourceReservation.upsert({
      where: {
        operationId_resourceId: {
          operationId:
            plan.operationId,

          resourceId:
            item.resourceId,
        },
      },

      create: {
        companyId:
          plan.companyId,

        operationId:
          plan.operationId,

        resourceId:
          item.resourceId,

        quantity:
          new Prisma.Decimal(
            item.quantity
          ),

        startsAt:
          item.startsAt,

        endsAt:
          item.endsAt,

        releasePolicy:
          item.releasePolicy,

        status:
          "RESERVED",
      },

      update: {
        quantity:
          new Prisma.Decimal(
            item.quantity
          ),

        startsAt:
          item.startsAt,

        endsAt:
          item.endsAt,

        releasePolicy:
          item.releasePolicy,

        status:
          "RESERVED",

        releasedAt:
          null,
      },
    });
  }

  return {
    productReservations:
      plan.products.length,

    resourceReservations:
      plan.resources.length,
  };
}

/**
 * Sincroniza las reservas de una operación.
 *
 * Wrapper útil para llamadas independientes.
 *
 * Más adelante el flujo de confirmación utilizará
 * buildOperationReservationPlan()
 * +
 * applyOperationReservationPlan()
 *
 * dentro de la misma transacción que cambia
 * DRAFT → PLANNED.
 */
export async function syncOperationReservations(
  companyId: string,
  operationId: string
): Promise<OperationReservationSyncResult> {
  const plan =
    await buildOperationReservationPlan(
      companyId,
      operationId
    );

  return prisma.$transaction(
    async (tx) =>
      applyOperationReservationPlan(
        tx,
        plan
      )
  );
}