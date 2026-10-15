import {
  OperationOrigin,
  OperationStatus,
  OperationType,
} from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import {
  createOperationFromQuoteSnapshot,
  createPackOperationSnapshot,
} from "./snapshot";

import {
  applyOperationReservationPlan,
  buildOperationReservationPlan,
  cancelOperationReservations,
  completeOperationReservations,
  releaseManualResourceReservation,
} from "./reservations";

import type {
  AddOperationCatalogItemInput,
  AddOperationResourceInput,
  AddPackToOperationInput,
  CreateManualOperationInput,
  CreateOperationFromQuoteInput,
  OperationStatusValue,
  UpdateOperationGroupInput,
  UpdateOperationInput,
  UpdateOperationItemInput,
} from "./types";

export async function createManualOperation(
  companyId: string,
  input: CreateManualOperationInput
) {
  validateOperationName(
    input.name
  );
  validateDates(
    input.startsAt,
    input.endsAt
  );
  if (input.clientId) {
    await assertClientBelongsToCompany(
      companyId,
      input.clientId
    );
  }
  return prisma.operation.create({
    data: {
      companyId,
      clientId:
        input.clientId ??
        null,
      name:
        input.name.trim(),
      description:
        normalizeOptionalText(
          input.description
        ),
      type:
        input.type as OperationType,
      origin:
        OperationOrigin.MANUAL,
      status:
        OperationStatus.DRAFT,
      startsAt:
        parseOptionalDate(
          input.startsAt
        ),
      endsAt:
        parseOptionalDate(
          input.endsAt
        ),
      location:
        normalizeOptionalText(
          input.location
        ),
      internalNotes:
        normalizeOptionalText(
          input.internalNotes
        ),
    },
  });
}

export async function createOperationFromQuote(
  companyId: string,
  input: CreateOperationFromQuoteInput
) {
  validateDates(
    input.startsAt,
    input.endsAt
  );
  const quote =
    await prisma.quote.findFirst({
      where: {
        id:
          input.quoteId,
        companyId,
      },
      include: {
        client: true,
      },
    });
  if (!quote) {
    throw new Error(
      "El presupuesto no existe o no pertenece a la empresa activa."
    );
  }
  if (
    quote.status !==
    "ACCEPTED"
  ) {
    throw new Error(
      "Sólo se pueden generar operaciones desde presupuestos aceptados."
    );
  }
  const operationName =
    input.name?.trim() ||
    quote.title;
  return prisma.$transaction(
    async (tx) => {
      const operation =
        await tx.operation.create({
          data: {
            companyId,
            quoteId:
              quote.id,
            clientId:
              quote.clientId,
            name:
              operationName,
            description:
              quote.description,
            type:
              input.type as OperationType,
            origin:
              OperationOrigin.QUOTE,
            status:
              OperationStatus.DRAFT,
            startsAt:
              parseOptionalDate(
                input.startsAt
              ),
            endsAt:
              parseOptionalDate(
                input.endsAt
              ),
            location:
              normalizeOptionalText(
                input.location
              ),
            internalNotes:
              normalizeOptionalText(
                input.internalNotes
              ),
          },
        });
      await createOperationFromQuoteSnapshot({
        tx,
        companyId,
        quoteId:
          quote.id,
        operationId:
          operation.id,
      });
      return operation;
    }
  );
}

export async function updateOperation(
  companyId: string,
  operationId: string,
  input: UpdateOperationInput
) {
  validateOperationName(
    input.name
  );
  validateDates(
    input.startsAt,
    input.endsAt
  );
  await assertOperationBelongsToCompany(
    companyId,
    operationId
  );
  if (input.clientId) {
    await assertClientBelongsToCompany(
      companyId,
      input.clientId
    );
  }
  return prisma.operation.update({
    where: {
      id: operationId,
    },
    data: {
      clientId:
        input.clientId ??
        null,
      name:
        input.name.trim(),
      description:
        normalizeOptionalText(
          input.description
        ),
      type:
        input.type as OperationType,
      startsAt:
        parseOptionalDate(
          input.startsAt
        ),
      endsAt:
        parseOptionalDate(
          input.endsAt
        ),
      location:
        normalizeOptionalText(
          input.location
        ),
      internalNotes:
        normalizeOptionalText(
          input.internalNotes
        ),
    },
  });
}

export async function updateOperationStatus(
  companyId: string,
  operationId: string,
  status: OperationStatusValue
) {
  const operation =
    await prisma.operation.findFirst({
      where: {
        id:
          operationId,
        companyId,
      },
      select: {
        id: true,
        name: true,
        status: true,
        confirmedAt: true,
      },
    });
  if (!operation) {
    throw new Error(
      "La operación no existe o no pertenece a la empresa activa."
    );
  }
  const nextStatus =
    status as OperationStatus;
  /*
   * Repetir el mismo estado es idempotente.
   *
   * Esto es especialmente importante para COMPLETED:
   * evita generar movimientos OUT duplicados si el cliente
   * repite accidentalmente la misma petición.
   */
  if (
    operation.status ===
      nextStatus
  ) {
    return operation;
  }
  if (
    operation.status ===
      OperationStatus.COMPLETED
  ) {
    throw new Error(
      "Una operación completada no puede cambiar de estado. Para revertir consumos deberá existir un flujo específico de reversión."
    );
  }
  if (
    operation.status ===
      OperationStatus.CANCELLED
  ) {
    throw new Error(
      "Una operación cancelada no puede volver a un estado operativo."
    );
  }
  if (
    !operation.confirmedAt &&
    nextStatus !==
      OperationStatus.DRAFT &&
    nextStatus !==
      OperationStatus.CANCELLED
  ) {
    throw new Error(
      "La operación debe confirmarse antes de avanzar a un estado operativo."
    );
  }
  if (
    operation.confirmedAt &&
    nextStatus ===
      OperationStatus.DRAFT
  ) {
    throw new Error(
      "Una operación confirmada no puede volver al estado borrador."
    );
  }
  /*
   * CANCELLED
   *
   * La cancelación y el cierre de reservas ocurren dentro
   * de la misma transacción que cambia el estado.
   *
   * Si la operación todavía estaba en DRAFT, simplemente no
   * habrá reservas activas para cancelar.
   */
  if (
    nextStatus ===
      OperationStatus.CANCELLED
  ) {
    const cancelledAt =
      new Date();
    return prisma.$transaction(
      async (tx) => {
        await cancelOperationReservations(
          tx,
          companyId,
          operationId,
          cancelledAt
        );
        return tx.operation.update({
          where: {
            id:
              operationId,
          },
          data: {
            status:
              OperationStatus.CANCELLED,
          },
        });
      }
    );
  }
  /*
   * COMPLETED
   *
   * Productos:
   * RESERVED -> CONSUMED
   * + StockMovement OUT.
   *
   * Recursos:
   * AUTO   -> RELEASED
   * MANUAL -> PENDING_RELEASE
   *
   * Todo sucede en la misma transacción que cambia el estado
   * para evitar cierres parciales.
   */
  if (
    nextStatus ===
      OperationStatus.COMPLETED
  ) {
    const completedAt =
      new Date();
    return prisma.$transaction(
      async (tx) => {
        await completeOperationReservations(
          tx,
          companyId,
          operationId,
          operation.name,
          completedAt
        );
        return tx.operation.update({
          where: {
            id:
              operationId,
          },
          data: {
            status:
              OperationStatus.COMPLETED,
          },
        });
      }
    );
  }
  return prisma.operation.update({
    where: {
      id:
        operationId,
    },
    data: {
      status:
        nextStatus,
    },
  });
}

export async function releaseOperationResource(
  companyId: string,
  operationId: string,
  reservationId: string
) {
  const operation =
    await prisma.operation.findFirst({
      where: {
        id: operationId,
        companyId,
      },
      select: {
        id: true,
        status: true,
      },
    });

  if (!operation) {
    throw new Error(
      "La operación no existe o no pertenece a la empresa activa."
    );
  }

  if (
    operation.status !==
    OperationStatus.COMPLETED
  ) {
    throw new Error(
      "Los recursos pendientes de liberación manual sólo pueden liberarse cuando la operación está completada."
    );
  }

  if (!reservationId.trim()) {
    throw new Error(
      "La reserva del recurso es obligatoria."
    );
  }

  return prisma.$transaction(
    async (tx) =>
      releaseManualResourceReservation(
        tx,
        companyId,
        operationId,
        reservationId,
        new Date()
      )
  );
}

export async function confirmOperation(
  companyId: string,
  operationId: string
) {
  const operation =
    await prisma.operation.findFirst({
      where: {
        id:
          operationId,
        companyId,
      },
      select: {
        id: true,
        status: true,
        confirmedAt: true,
      },
    });
  if (!operation) {
    throw new Error(
      "La operación no existe o no pertenece a la empresa activa."
    );
  }
  if (
    operation.confirmedAt
  ) {
    throw new Error(
      "La operación ya fue confirmada."
    );
  }
  if (
    operation.status !==
    OperationStatus.DRAFT
  ) {
    throw new Error(
      "Sólo se pueden confirmar operaciones en estado borrador."
    );
  }
  const reservationPlan =
    await buildOperationReservationPlan(
      companyId,
      operationId
    );
  const confirmedAt =
    new Date();
  return prisma.$transaction(
    async (tx) => {
      const reservations =
        await applyOperationReservationPlan(
          tx,
          reservationPlan
        );
      const confirmedOperation =
        await tx.operation.update({
          where: {
            id:
              operationId,
          },
          data: {
            status:
              OperationStatus.PLANNED,
            confirmedAt,
          },
        });
      return {
        operation:
          confirmedOperation,
        reservations,
      };
    }
  );
}

export async function addCatalogItemToOperation(
  companyId: string,
  operationId: string,
  input: AddOperationCatalogItemInput
) {
  validatePositiveQuantity(
    input.quantity
  );
  await assertOperationBelongsToCompany(
    companyId,
    operationId
  );
  await assertGroupBelongsToOperation(
    operationId,
    input.groupId
  );
  const catalogItem =
    await prisma.catalogItem.findFirst({
      where: {
        id:
          input.catalogItemId,
        companyId,
        isActive:
          true,
      },
    });
  if (!catalogItem) {
    throw new Error(
      "El producto o servicio no existe o no pertenece a la empresa activa."
    );
  }
  return prisma.operationItem.create({
    data: {
      operationId,
      groupId:
        input.groupId ??
        null,
      sourceCatalogItemId:
        catalogItem.id,
      type:
        catalogItem.type,
      name:
        catalogItem.name,
      description:
        catalogItem.description,
      unit:
        catalogItem.unit,
      quantity:
        input.quantity,
      unitCost:
        catalogItem.cost ??
        0,
      position:
        await getNextItemPosition(
          operationId,
          input.groupId
        ),
    },
  });
}

export async function addResourceToOperation(
  companyId: string,
  operationId: string,
  input: AddOperationResourceInput
) {
  validatePositiveQuantity(
    input.quantity
  );
  await assertOperationBelongsToCompany(
    companyId,
    operationId
  );
  await assertGroupBelongsToOperation(
    operationId,
    input.groupId
  );
  const resource =
    await prisma.resource.findFirst({
      where: {
        id:
          input.resourceId,
        companyId,
        isActive:
          true,
      },
    });
  if (!resource) {
    throw new Error(
      "El recurso no existe o no pertenece a la empresa activa."
    );
  }
  return prisma.operationItem.create({
    data: {
      operationId,
      groupId:
        input.groupId ??
        null,
      sourceResourceId:
        resource.id,
      type:
        "RESOURCE",
      name:
        resource.name,
      description:
        resource.description,
      unit:
        resource.unit,
      quantity:
        input.quantity,
      unitCost:
        resource.cost ??
        0,
      position:
        await getNextItemPosition(
          operationId,
          input.groupId
        ),
    },
  });
}

export async function addPackToOperation(
  companyId: string,
  operationId: string,
  input: AddPackToOperationInput
) {
  validatePositiveQuantity(
    input.quantity
  );
  await assertOperationBelongsToCompany(
    companyId,
    operationId
  );
  await assertGroupBelongsToOperation(
    operationId,
    input.parentGroupId
  );
  return prisma.$transaction(
    async (tx) =>
      createPackOperationSnapshot({
        tx,
        companyId,
        operationId,
        packId:
          input.packId,
        quantity:
          input.quantity,
        parentGroupId:
          input.parentGroupId ??
          null,
      })
  );
}

export async function updateOperationItem(
  companyId: string,
  operationId: string,
  itemId: string,
  input: UpdateOperationItemInput
) {
  validateOperationName(
    input.name
  );
  validatePositiveQuantity(
    input.quantity
  );
  if (
    !Number.isFinite(
      input.unitCost
    ) ||
    input.unitCost < 0
  ) {
    throw new Error(
      "El costo unitario debe ser mayor o igual a cero."
    );
  }
  await assertOperationBelongsToCompany(
    companyId,
    operationId
  );
  const item =
    await prisma.operationItem.findFirst({
      where: {
        id:
          itemId,
        operationId,
      },
    });
  if (!item) {
    throw new Error(
      "El ítem no pertenece a la operación."
    );
  }
  return prisma.operationItem.update({
    where: {
      id:
        itemId,
    },
    data: {
      name:
        input.name.trim(),
      description:
        normalizeOptionalText(
          input.description
        ),
      unit:
        normalizeOptionalText(
          input.unit
        ),
      quantity:
        input.quantity,
      unitCost:
        input.unitCost,
      position:
        input.position,
    },
  });
}

export async function deleteOperationItem(
  companyId: string,
  operationId: string,
  itemId: string
) {
  await assertOperationBelongsToCompany(
    companyId,
    operationId
  );
  const item =
    await prisma.operationItem.findFirst({
      where: {
        id:
          itemId,
        operationId,
      },
    });
  if (!item) {
    throw new Error(
      "El ítem no pertenece a la operación."
    );
  }
  return prisma.operationItem.delete({
    where: {
      id:
        itemId,
    },
  });
}

export async function updateOperationGroup(
  companyId: string,
  operationId: string,
  groupId: string,
  input: UpdateOperationGroupInput
) {
  validatePositiveQuantity(
    input.quantity
  );
  await assertOperationBelongsToCompany(
    companyId,
    operationId
  );
  const group =
    await prisma.operationGroup.findFirst({
      where: {
        id:
          groupId,
        operationId,
      },
    });
  if (!group) {
    throw new Error(
      "El grupo no pertenece a la operación."
    );
  }
  return prisma.operationGroup.update({
    where: {
      id:
        groupId,
    },
    data: {
      quantity:
        input.quantity,
      position:
        input.position,
    },
  });
}

export async function deleteOperationGroup(
  companyId: string,
  operationId: string,
  groupId: string
) {
  await assertOperationBelongsToCompany(
    companyId,
    operationId
  );
  const group =
    await prisma.operationGroup.findFirst({
      where: {
        id:
          groupId,
        operationId,
      },
    });
  if (!group) {
    throw new Error(
      "El grupo no pertenece a la operación."
    );
  }
  return prisma.operationGroup.delete({
    where: {
      id:
        groupId,
    },
  });
}

async function assertOperationBelongsToCompany(
  companyId: string,
  operationId: string
) {
  const operation =
    await prisma.operation.findFirst({
      where: {
        id:
          operationId,
        companyId,
      },
      select: {
        id: true,
      },
    });
  if (!operation) {
    throw new Error(
      "La operación no existe o no pertenece a la empresa activa."
    );
  }
}

async function assertClientBelongsToCompany(
  companyId: string,
  clientId: string
) {
  const client =
    await prisma.client.findFirst({
      where: {
        id:
          clientId,
        companyId,
      },
      select: {
        id: true,
      },
    });
  if (!client) {
    throw new Error(
      "El cliente no existe o no pertenece a la empresa activa."
    );
  }
}

async function assertGroupBelongsToOperation(
  operationId: string,
  groupId?: string | null
) {
  if (!groupId) {
    return;
  }
  const group =
    await prisma.operationGroup.findFirst({
      where: {
        id:
          groupId,
        operationId,
      },
      select: {
        id: true,
      },
    });
  if (!group) {
    throw new Error(
      "El grupo seleccionado no pertenece a la operación."
    );
  }
}

async function getNextItemPosition(
  operationId: string,
  groupId?: string | null
) {
  const lastItem =
    await prisma.operationItem.findFirst({
      where: {
        operationId,
        groupId:
          groupId ??
          null,
      },
      orderBy: {
        position:
          "desc",
      },
      select: {
        position:
          true,
      },
    });
  return (
    lastItem?.position ??
    -1
  ) + 1;
}

function validateOperationName(
  value: string
) {
  if (!value.trim()) {
    throw new Error(
      "El nombre es obligatorio."
    );
  }
}

function validatePositiveQuantity(
  value: number
) {
  if (
    !Number.isFinite(
      value
    ) ||
    value <= 0
  ) {
    throw new Error(
      "La cantidad debe ser mayor a cero."
    );
  }
}

function validateDates(
  startsAt?:
    | string
    | null,
  endsAt?:
    | string
    | null
) {
  const start =
    parseOptionalDate(
      startsAt
    );
  const end =
    parseOptionalDate(
      endsAt
    );
  if (
    start &&
    end &&
    end < start
  ) {
    throw new Error(
      "La fecha de fin no puede ser anterior a la fecha de inicio."
    );
  }
}

function parseOptionalDate(
  value?:
    | string
    | null
) {
  if (!value) {
    return null;
  }
  const parsed =
    new Date(value);
  if (
    Number.isNaN(
      parsed.getTime()
    )
  ) {
    throw new Error(
      "La fecha ingresada no es válida."
    );
  }
  return parsed;
}

function normalizeOptionalText(
  value?:
    | string
    | null
) {
  const normalized =
    value?.trim();
  return normalized
    ? normalized
    : null;
}