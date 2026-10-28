import {
  Prisma,
} from "@/generated/prisma/client";

import {
  prisma,
} from "@/lib/prisma";

import {
  calculateOperationRequirements,
} from "./calculations";

import {
  calculateOperationAvailability,
} from "./availability";

import {
  hasOpenReturnableDispatch,
  hasOutstandingReturnablePhysicalFlow,
} from "@/modules/returnable-inventory/service";

export type ProductReservationPlanItem = {
  catalogItemId: string;
  quantity: number;
  operationalType: "CONSUMABLE" | "RETURNABLE";
  startsAt: Date | null;
  endsAt: Date | null;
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
  operationId: string,
  tx?: Prisma.TransactionClient
): Promise<OperationReservationPlan> {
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
      ? await db.catalogItem.findMany({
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
              catalogItemMap.has(catalogItemId) &&
              (requirement.operationalTypeSnapshot === "CONSUMABLE" ||
                requirement.operationalTypeSnapshot === "RETURNABLE")
            );
          }
        )
        .map(
          (requirement) => {
            const operationalType =
              requirement.operationalTypeSnapshot as
                | "CONSUMABLE"
                | "RETURNABLE";

            if (
              operationalType === "RETURNABLE" &&
              (!operation.startsAt || !operation.endsAt)
            ) {
              throw new Error(
                "La operación debe tener fecha y hora de inicio y fin para reservar productos retornables."
              );
            }

            return {
              catalogItemId:
                requirement.sourceCatalogItemId as string,

              quantity:
                requirement.quantity,

              operationalType,

              startsAt:
                operationalType === "RETURNABLE"
                  ? operation.startsAt
                  : null,

              endsAt:
                operationalType === "RETURNABLE"
                  ? operation.endsAt
                  : null,
            };
          }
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
      ? await db.resource.findMany({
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
  await lockReservationCapacity(tx, plan);
  await assertReservationCapacity(tx, plan);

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
   * La capacidad ya fue validada dentro de la misma
   * transacción y bajo locks PostgreSQL por ítem.
   */
  for (
    const item
    of plan.products
  ) {
    const existingReservation =
      await tx.productReservation.findUnique({
        where: {
          operationId_catalogItemId: {
            operationId:
              plan.operationId,

            catalogItemId:
              item.catalogItemId,
          },
        },

        select: {
          id: true,
          status: true,
        },
      });

    if (
      existingReservation &&
      existingReservation.status !==
        "RESERVED"
    ) {
      throw new Error(
        "No se puede volver a reservar un producto cuya reserva ya fue cerrada."
      );
    }

    if (existingReservation) {
      await tx.productReservation.update({
        where: {
          id:
            existingReservation.id,
        },

        data: {
          quantity:
            new Prisma.Decimal(
              item.quantity
            ),

          startsAt:
            item.startsAt,

          endsAt:
            item.endsAt,
        },
      });

      continue;
    }

    await tx.productReservation.create({
      data: {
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

        startsAt:
          item.startsAt,

        endsAt:
          item.endsAt,

        status:
          "RESERVED",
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
    const existingReservation =
      await tx.resourceReservation.findUnique({
        where: {
          operationId_resourceId: {
            operationId:
              plan.operationId,

            resourceId:
              item.resourceId,
          },
        },

        select: {
          id: true,
          status: true,
        },
      });

    if (
      existingReservation &&
      existingReservation.status !==
        "RESERVED"
    ) {
      throw new Error(
        "No se puede volver a reservar un recurso cuya reserva ya fue cerrada."
      );
    }

    if (existingReservation) {
      await tx.resourceReservation.update({
        where: {
          id:
            existingReservation.id,
        },

        data: {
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
        },
      });

      continue;
    }

    await tx.resourceReservation.create({
      data: {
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
    });
  }

  return {
    productReservations:
      plan.products.length,

    resourceReservations:
      plan.resources.length,
  };
}

async function lockReservationCapacity(
  tx: Prisma.TransactionClient,
  plan: OperationReservationPlan
) {
  const keys = [
    ...plan.products.map(
      (item) =>
        `product:${plan.companyId}:${item.catalogItemId}`
    ),
    ...plan.resources.map(
      (item) =>
        `resource:${plan.companyId}:${item.resourceId}`
    ),
  ].sort();

  for (const key of Array.from(new Set(keys))) {
    await tx.$queryRaw`
      SELECT pg_advisory_xact_lock(
        hashtextextended(${key}, 0)
      )
    `;
  }
}

async function assertReservationCapacity(
  tx: Prisma.TransactionClient,
  plan: OperationReservationPlan
) {
  const availability =
    await calculateOperationAvailability(
      plan.companyId,
      plan.operationId,
      tx
    );

  if (availability.requiresProductSchedule) {
    throw new Error(
      "La operación debe tener fecha y hora de inicio y fin para reservar productos retornables."
    );
  }

  if (availability.requiresResourceSchedule) {
    throw new Error(
      "La operación debe tener fecha y hora de inicio y fin para reservar recursos."
    );
  }

  if (availability.hasMissingSources) {
    throw new Error(
      "Hay elementos sin referencia válida al catálogo o al maestro de recursos."
    );
  }

  const productShortages =
    availability.products.filter(
      (item) => item.state === "SHORTAGE"
    );

  const resourceShortages =
    availability.resources.filter(
      (item) => item.state === "SHORTAGE"
    );

  if (
    productShortages.length > 0 ||
    resourceShortages.length > 0
  ) {
    const details = [
      ...productShortages.map(
        (item) =>
          `${item.name}: faltan ${item.missing ?? 0}`
      ),
      ...resourceShortages.map(
        (item) =>
          `${item.name}: faltan ${item.missing ?? 0}`
      ),
    ].join(", ");

    throw new Error(
      `No hay disponibilidad suficiente para confirmar la operación. ${details}`
    );
  }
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
  return prisma.$transaction(
    async (tx) => {
      const plan =
        await buildOperationReservationPlan(
          companyId,
          operationId,
          tx
        );

      return applyOperationReservationPlan(
        tx,
        plan
      );
    }
  );
}

export type OperationReservationLifecycleResult = {
  consumedProducts: number;
  releasedReturnableProducts: number;
  releasedResources: number;
  pendingReleaseResources: number;
  cancelledProducts: number;
  cancelledResources: number;
};

/**
 * Cierra las reservas de una operación completada.
 *
 * Productos consumibles:
 * RESERVED -> CONSUMED + StockMovement OUT.
 *
 * Productos retornables:
 * RESERVED -> RELEASED sin descontar stock físico.
 *
 * Recursos:
 * AUTO   -> RELEASED.
 * MANUAL -> PENDING_RELEASE.
 *
 * Los movimientos OUT se guardan como cantidades
 * negativas. Esto mantiene la convención actual del
 * módulo de catálogo, donde el stock físico es la suma
 * algebraica de StockMovement.quantity.
 */
export async function completeOperationReservations(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string,
  operationName: string,
  completedAt: Date = new Date()
): Promise<OperationReservationLifecycleResult> {
  const productReservations =
    await tx.productReservation.findMany({
      where: {
        companyId,
        operationId,
        status: "RESERVED",
      },

      select: {
        id: true,
        catalogItemId: true,
        quantity: true,
      },
    });

  const operationProductItems =
    await tx.operationItem.findMany({
      where: {
        operationId,
        type: "PRODUCT",
        sourceCatalogItemId: {
          in: productReservations.map((reservation) => reservation.catalogItemId),
        },
      },
      select: {
        sourceCatalogItemId: true,
        operationalTypeSnapshot: true,
      },
    });

  const behaviorByCatalogItem = new Map<string, "CONSUMABLE" | "RETURNABLE">();

  for (const item of operationProductItems) {
    if (!item.sourceCatalogItemId) continue;

    if (
      item.operationalTypeSnapshot !== "CONSUMABLE" &&
      item.operationalTypeSnapshot !== "RETURNABLE"
    ) {
      continue;
    }

    const existing = behaviorByCatalogItem.get(item.sourceCatalogItemId);

    if (existing && existing !== item.operationalTypeSnapshot) {
      throw new Error(
        "La operación contiene el mismo producto con comportamientos operativos incompatibles."
      );
    }

    behaviorByCatalogItem.set(
      item.sourceCatalogItemId,
      item.operationalTypeSnapshot
    );
  }

  let consumedProducts = 0;
  let releasedReturnableProducts = 0;

  for (const reservation of productReservations) {
    const operationalType = behaviorByCatalogItem.get(reservation.catalogItemId);

    if (!operationalType) {
      throw new Error(
        "No se pudo determinar el comportamiento operativo de un producto reservado."
      );
    }

    if (operationalType === "RETURNABLE") {
      const outstandingPhysicalFlow =
        await hasOpenReturnableDispatch(
          tx,
          companyId,
          operationId,
          reservation.catalogItemId
        );

      const delivered = await tx.deliveryNoteItem.aggregate({
        where: {
          catalogItemId: reservation.catalogItemId,
          operationalTypeSnapshot: "RETURNABLE",
          deliveryNote: {
            companyId,
            operationId,
            status: "DELIVERED",
          },
        },
        _sum: {
          ownedDeliveredQuantity: true,
          externalDeliveredQuantity: true,
        },
      });

      const resolved = await tx.returnRecordItem.aggregate({
        where: {
          catalogItemId: reservation.catalogItemId,
          returnRecord: { companyId, operationId },
        },
        _sum: {
          returnedOkQuantity: true,
          damagedQuantity: true,
          lostQuantity: true,
        },
      });

      const deliveredQuantity =
        Number(delivered._sum.ownedDeliveredQuantity ?? 0) +
        Number(delivered._sum.externalDeliveredQuantity ?? 0);
      const resolvedQuantity =
        Number(resolved._sum.returnedOkQuantity ?? 0) +
        Number(resolved._sum.damagedQuantity ?? 0) +
        Number(resolved._sum.lostQuantity ?? 0);
      const outstandingReturns =
        deliveredQuantity - resolvedQuantity > 0.000001;

      if (!outstandingPhysicalFlow && !outstandingReturns) {
        await tx.productReservation.update({
          where: { id: reservation.id },
          data: {
            status: "RELEASED",
            releasedAt: completedAt,
            consumedAt: null,
          },
        });

        releasedReturnableProducts += 1;
      }

      continue;
    }

    const delivered = await tx.deliveryNoteItem.aggregate({
      where: {
        catalogItemId: reservation.catalogItemId,
        deliveryNote: {
          companyId,
          operationId,
          status: "DELIVERED",
        },
      },
      _sum: { deliveredQuantity: true },
    });

    const deliveredQuantity = Number(delivered._sum.deliveredQuantity ?? 0);
    const remainingQuantity = Math.max(0, Number(reservation.quantity) - deliveredQuantity);

    if (remainingQuantity > 0.000001) {
      await tx.stockMovement.create({
        data: {
          companyId,
          catalogItemId: reservation.catalogItemId,
          type: "OUT",
          quantity: new Prisma.Decimal(remainingQuantity).negated(),
          note: `Consumo automático - Operación: ${operationName}`,
        },
      });
    }

    await tx.productReservation.update({
      where: { id: reservation.id },
      data: {
        status: "CONSUMED",
        consumedAt: completedAt,
        releasedAt: null,
      },
    });

    consumedProducts += 1;
  }

  const autoResources =
    await tx.resourceReservation.updateMany({
      where: {
        companyId,
        operationId,
        status:
          "RESERVED",
        releasePolicy:
          "AUTO",
      },

      data: {
        status:
          "RELEASED",

        releasedAt:
          completedAt,
      },
    });

  const manualResources =
    await tx.resourceReservation.updateMany({
      where: {
        companyId,
        operationId,
        status:
          "RESERVED",
        releasePolicy:
          "MANUAL",
      },

      data: {
        status:
          "PENDING_RELEASE",

        releasedAt:
          null,
      },
    });

  return {
    consumedProducts,

    releasedReturnableProducts,

    releasedResources:
      autoResources.count,

    pendingReleaseResources:
      manualResources.count,

    cancelledProducts: 0,
    cancelledResources: 0,
  };
}

/**
 * Cancela las reservas todavía activas de una operación.
 *
 * Una reserva ya consumida o liberada es histórica y no
 * se modifica desde este flujo.
 */
export async function cancelOperationReservations(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string,
  cancelledAt: Date = new Date()
): Promise<OperationReservationLifecycleResult> {
  const hasPhysicalReturnables =
    await hasOutstandingReturnablePhysicalFlow(
      tx,
      companyId,
      operationId
    );

  if (hasPhysicalReturnables) {
    throw new Error(
      "No se puede cancelar la operación mientras existan retornables preparados, entregados o devueltos pendientes de reingreso."
    );
  }
  const products =
    await tx.productReservation.updateMany({
      where: {
        companyId,
        operationId,
        status:
          "RESERVED",
      },

      data: {
        status:
          "CANCELLED",

        releasedAt:
          cancelledAt,
      },
    });

  const resources =
    await tx.resourceReservation.updateMany({
      where: {
        companyId,
        operationId,
        status: {
          in: [
            "RESERVED",
            "PENDING_RELEASE",
          ],
        },
      },

      data: {
        status:
          "CANCELLED",

        releasedAt:
          cancelledAt,
      },
    });

  return {
    consumedProducts: 0,
    releasedReturnableProducts: 0,
    releasedResources: 0,
    pendingReleaseResources: 0,

    cancelledProducts:
      products.count,

    cancelledResources:
      resources.count,
  };
}

export type PendingManualResourceReservation = {
  id: string;
  resourceId: string;
  resourceName: string;
  quantity: number;
  unit: string | null;
  startsAt: Date;
  endsAt: Date;
};

export async function getPendingManualResourceReservations(
  companyId: string,
  operationId: string
): Promise<PendingManualResourceReservation[]> {
  const reservations =
    await prisma.resourceReservation.findMany({
      where: {
        companyId,
        operationId,
        status: "PENDING_RELEASE",
        releasePolicy: "MANUAL",
      },
      include: {
        resource: {
          select: {
            name: true,
            unit: true,
          },
        },
      },
      orderBy: [
        { endsAt: "asc" },
        { resource: { name: "asc" } },
      ],
    });

  return reservations.map(
    (reservation) => ({
      id: reservation.id,
      resourceId: reservation.resourceId,
      resourceName: reservation.resource.name,
      quantity: Number(reservation.quantity),
      unit: reservation.resource.unit,
      startsAt: reservation.startsAt,
      endsAt: reservation.endsAt,
    })
  );
}

export async function releaseManualResourceReservation(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string,
  reservationId: string,
  releasedAt: Date = new Date()
) {
  const reservation =
    await tx.resourceReservation.findFirst({
      where: {
        id: reservationId,
        companyId,
        operationId,
        status: "PENDING_RELEASE",
        releasePolicy: "MANUAL",
      },
      select: {
        id: true,
        resourceId: true,
      },
    });

  if (!reservation) {
    throw new Error(
      "La reserva no existe, no pertenece a esta operación o ya fue liberada."
    );
  }

  return tx.resourceReservation.update({
    where: {
      id: reservation.id,
    },
    data: {
      status: "RELEASED",
      releasedAt,
    },
    select: {
      id: true,
      resourceId: true,
      status: true,
      releasedAt: true,
    },
  });
}

