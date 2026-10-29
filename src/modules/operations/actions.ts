import { validateCarrierVehicle } from "@/modules/carriers/service";

import {
  OperationOrigin,
  OperationStatus,
  OperationType,
  Prisma,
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


async function resolveResponsibleEmployee(companyId: string, employeeId?: string | null) {
  if (!employeeId) return null;
  const employee = await prisma.employee.findFirst({
    where: { id: employeeId, companyId },
    select: { id: true, name: true, status: true },
  });
  if (!employee) throw new Error("El empleado responsable no pertenece a la empresa activa.");
  if (employee.status !== "ACTIVE") throw new Error("El empleado responsable debe estar activo.");
  return employee;
}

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
  validateAgendaDates(input);
  if (input.clientId) {
    await assertClientBelongsToCompany(
      companyId,
      input.clientId
    );
  }
  const responsibleEmployee = await resolveResponsibleEmployee(companyId, input.responsibleEmployeeId);
  const deliveryAssignment = await validateCarrierVehicle(companyId, input.carrierId, input.vehicleId);
  const pickupAssignment = await validateCarrierVehicle(companyId, input.pickupCarrierId, input.pickupVehicleId);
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
      deliveryAt:
        parseOptionalDate(
          input.deliveryAt
        ),
      pickupAt:
        parseOptionalDate(
          input.pickupAt
        ),
      responsibleEmployeeId: responsibleEmployee?.id ?? null,
      responsibleName: responsibleEmployee?.name ?? normalizeOptionalText(
        input.responsibleName
      ),
      carrierId: deliveryAssignment.carrier?.id ?? null,
      vehicleId: deliveryAssignment.vehicle?.id ?? null,
      pickupCarrierId: pickupAssignment.carrier?.id ?? null,
      pickupVehicleId: pickupAssignment.vehicle?.id ?? null,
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
  validateAgendaDates(input);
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
  const responsibleEmployee = await resolveResponsibleEmployee(companyId, input.responsibleEmployeeId);
  const deliveryAssignment = await validateCarrierVehicle(companyId, input.carrierId, input.vehicleId);
  const pickupAssignment = await validateCarrierVehicle(companyId, input.pickupCarrierId, input.pickupVehicleId);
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
            deliveryAt:
              parseOptionalDate(
                input.deliveryAt
              ),
            pickupAt:
              parseOptionalDate(
                input.pickupAt
              ),
            responsibleEmployeeId: responsibleEmployee?.id ?? null,
            responsibleName: responsibleEmployee?.name ?? normalizeOptionalText(
              input.responsibleName
            ),
            carrierId: deliveryAssignment.carrier?.id ?? null,
            vehicleId: deliveryAssignment.vehicle?.id ?? null,
            pickupCarrierId: pickupAssignment.carrier?.id ?? null,
            pickupVehicleId: pickupAssignment.vehicle?.id ?? null,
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
  validateAgendaDates(input);

  const editContext =
    await getOperationEditContext(
      companyId,
      operationId
    );

  if (input.clientId) {
    await assertClientBelongsToCompany(
      companyId,
      input.clientId
    );
  }
  const responsibleEmployee = await resolveResponsibleEmployee(companyId, input.responsibleEmployeeId);
  const deliveryAssignment = await validateCarrierVehicle(companyId, input.carrierId, input.vehicleId);
  const pickupAssignment = await validateCarrierVehicle(companyId, input.pickupCarrierId, input.pickupVehicleId);

  return prisma.$transaction(
    async (tx) => {
      const operation =
        await tx.operation.update({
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
            deliveryAt:
              parseOptionalDate(
                input.deliveryAt
              ),
            pickupAt:
              parseOptionalDate(
                input.pickupAt
              ),
            responsibleEmployeeId: responsibleEmployee?.id ?? null,
            responsibleName: responsibleEmployee?.name ?? normalizeOptionalText(
              input.responsibleName
            ),
            carrierId: deliveryAssignment.carrier?.id ?? null,
            vehicleId: deliveryAssignment.vehicle?.id ?? null,
            pickupCarrierId: pickupAssignment.carrier?.id ?? null,
            pickupVehicleId: pickupAssignment.vehicle?.id ?? null,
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

      await syncReservationsAfterEdit(
        tx,
        companyId,
        operationId,
        editContext.confirmedAt
      );

      return operation;
    }
  );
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
        const activeDeliveryNotes = await tx.deliveryNote.count({
          where: {
            companyId,
            operationId,
            status: { in: ["ISSUED", "DELIVERED"] },
          },
        });
        if (activeDeliveryNotes > 0) {
          throw new Error(
            "La Operación tiene remitos activos o entregas confirmadas. Anule los remitos pendientes o registre el flujo físico correspondiente antes de cancelar."
          );
        }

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
   * Productos consumibles:
   * RESERVED -> CONSUMED + StockMovement OUT.
   *
   * Productos retornables:
   * RESERVED -> RELEASED sin consumo físico.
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
        const pendingDeliveryNotes = await tx.deliveryNote.count({
          where: {
            companyId,
            operationId,
            status: "ISSUED",
          },
        });
        if (pendingDeliveryNotes > 0) {
          throw new Error(
            "La Operación tiene remitos emitidos pendientes de entrega o anulación."
          );
        }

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
  const confirmedAt =
    new Date();
  return prisma.$transaction(
    async (tx) => {
      const reservationPlan =
        await buildOperationReservationPlan(
          companyId,
          operationId,
          tx
        );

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

  const editContext =
    await getOperationEditContext(
      companyId,
      operationId
    );

  return prisma.$transaction(
    async (tx) => {
      await assertGroupBelongsToOperation(
        operationId,
        input.groupId,
        tx
      );

      const catalogItem =
        await tx.catalogItem.findFirst({
          where: {
            id: input.catalogItemId,
            companyId,
            isActive: true,
          },
        });

      if (!catalogItem) {
        throw new Error(
          "El producto o servicio no existe o no pertenece a la empresa activa."
        );
      }

      const item =
        await tx.operationItem.create({
          data: {
            operationId,
            groupId:
              input.groupId ??
              null,
            sourceCatalogItemId:
              catalogItem.id,
            type:
              catalogItem.type,
            operationalTypeSnapshot:
              catalogItem.type === "PRODUCT"
                ? catalogItem.operationalType
                : null,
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
                input.groupId,
                tx
              ),
          },
        });

      await syncReservationsAfterEdit(
        tx,
        companyId,
        operationId,
        editContext.confirmedAt
      );

      return item;
    }
  );
}

export async function addResourceToOperation(
  companyId: string,
  operationId: string,
  input: AddOperationResourceInput
) {
  validatePositiveQuantity(
    input.quantity
  );

  const editContext =
    await getOperationEditContext(
      companyId,
      operationId
    );

  return prisma.$transaction(
    async (tx) => {
      await assertGroupBelongsToOperation(
        operationId,
        input.groupId,
        tx
      );

      const resource =
        await tx.resource.findFirst({
          where: {
            id: input.resourceId,
            companyId,
            isActive: true,
          },
        });

      if (!resource) {
        throw new Error(
          "El recurso no existe o no pertenece a la empresa activa."
        );
      }

      const item =
        await tx.operationItem.create({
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
                input.groupId,
                tx
              ),
          },
        });

      await syncReservationsAfterEdit(
        tx,
        companyId,
        operationId,
        editContext.confirmedAt
      );

      return item;
    }
  );
}

export async function addPackToOperation(
  companyId: string,
  operationId: string,
  input: AddPackToOperationInput
) {
  validatePositiveQuantity(
    input.quantity
  );

  const editContext =
    await getOperationEditContext(
      companyId,
      operationId
    );

  return prisma.$transaction(
    async (tx) => {
      await assertGroupBelongsToOperation(
        operationId,
        input.parentGroupId,
        tx
      );

      const group =
        await createPackOperationSnapshot({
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
        });

      await syncReservationsAfterEdit(
        tx,
        companyId,
        operationId,
        editContext.confirmedAt
      );

      return group;
    }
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

  const editContext =
    await getOperationEditContext(
      companyId,
      operationId
    );

  return prisma.$transaction(
    async (tx) => {
      const item =
        await tx.operationItem.findFirst({
          where: {
            id: itemId,
            operationId,
          },
        });

      if (!item) {
        throw new Error(
          "El ítem no pertenece a la operación."
        );
      }

      const updatedItem =
        await tx.operationItem.update({
          where: {
            id: itemId,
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

      await syncReservationsAfterEdit(
        tx,
        companyId,
        operationId,
        editContext.confirmedAt
      );

      return updatedItem;
    }
  );
}

export async function deleteOperationItem(
  companyId: string,
  operationId: string,
  itemId: string
) {
  const editContext =
    await getOperationEditContext(
      companyId,
      operationId
    );

  return prisma.$transaction(
    async (tx) => {
      const item =
        await tx.operationItem.findFirst({
          where: {
            id: itemId,
            operationId,
          },
        });

      if (!item) {
        throw new Error(
          "El ítem no pertenece a la operación."
        );
      }

      const deletedItem =
        await tx.operationItem.delete({
          where: {
            id: itemId,
          },
        });

      await syncReservationsAfterEdit(
        tx,
        companyId,
        operationId,
        editContext.confirmedAt
      );

      return deletedItem;
    }
  );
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

  const editContext =
    await getOperationEditContext(
      companyId,
      operationId
    );

  return prisma.$transaction(
    async (tx) => {
      const group =
        await tx.operationGroup.findFirst({
          where: {
            id: groupId,
            operationId,
          },
        });

      if (!group) {
        throw new Error(
          "El grupo no pertenece a la operación."
        );
      }

      const updatedGroup =
        await tx.operationGroup.update({
          where: {
            id: groupId,
          },
          data: {
            quantity:
              input.quantity,
            position:
              input.position,
          },
        });

      await syncReservationsAfterEdit(
        tx,
        companyId,
        operationId,
        editContext.confirmedAt
      );

      return updatedGroup;
    }
  );
}

export async function deleteOperationGroup(
  companyId: string,
  operationId: string,
  groupId: string
) {
  const editContext =
    await getOperationEditContext(
      companyId,
      operationId
    );

  return prisma.$transaction(
    async (tx) => {
      const group =
        await tx.operationGroup.findFirst({
          where: {
            id: groupId,
            operationId,
          },
        });

      if (!group) {
        throw new Error(
          "El grupo no pertenece a la operación."
        );
      }

      const deletedGroup =
        await tx.operationGroup.delete({
          where: {
            id: groupId,
          },
        });

      await syncReservationsAfterEdit(
        tx,
        companyId,
        operationId,
        editContext.confirmedAt
      );

      return deletedGroup;
    }
  );
}

async function getOperationEditContext(
  companyId: string,
  operationId: string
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
        confirmedAt: true,
      },
    });

  if (!operation) {
    throw new Error(
      "La operación no existe o no pertenece a la empresa activa."
    );
  }

  if (
    operation.status ===
      OperationStatus.COMPLETED
  ) {
    throw new Error(
      "Una operación completada no puede modificarse."
    );
  }

  if (
    operation.status ===
      OperationStatus.CANCELLED
  ) {
    throw new Error(
      "Una operación cancelada no puede modificarse."
    );
  }

  return operation;
}

async function syncReservationsAfterEdit(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string,
  confirmedAt: Date | null
) {
  if (!confirmedAt) {
    return;
  }

  const plan =
    await buildOperationReservationPlan(
      companyId,
      operationId,
      tx
    );

  await applyOperationReservationPlan(
    tx,
    plan
  );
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
  groupId?: string | null,
  tx?: Prisma.TransactionClient
) {
  if (!groupId) {
    return;
  }

  const db = tx ?? prisma;

  const group =
    await db.operationGroup.findFirst({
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
  groupId?: string | null,
  tx?: Prisma.TransactionClient
) {
  const db = tx ?? prisma;

  const lastItem =
    await db.operationItem.findFirst({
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

function validateAgendaDates(input: {
  startsAt?: string | null;
  endsAt?: string | null;
  deliveryAt?: string | null;
  pickupAt?: string | null;
}) {
  const startsAt = parseOptionalDate(input.startsAt);
  const endsAt = parseOptionalDate(input.endsAt);
  const deliveryAt = parseOptionalDate(input.deliveryAt);
  const pickupAt = parseOptionalDate(input.pickupAt);

  if (deliveryAt && pickupAt && pickupAt < deliveryAt) {
    throw new Error("La fecha de retiro no puede ser anterior a la entrega planificada.");
  }
  if (startsAt && pickupAt && pickupAt < startsAt) {
    throw new Error("La fecha de retiro no puede ser anterior al inicio de la Operación.");
  }
  if (endsAt && deliveryAt && deliveryAt > endsAt) {
    throw new Error("La entrega planificada no puede ser posterior al fin de la Operación.");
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
    end <= start
  ) {
    throw new Error(
      "La fecha de fin debe ser posterior a la fecha de inicio."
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
export async function deleteDraftOperation(
  companyId: string,
  operationId: string
) {
  const operation = await prisma.operation.findFirst({
    where: { id: operationId, companyId },
    select: {
      id: true,
      status: true,
      confirmedAt: true,
      _count: {
        select: {
          productReservations: true,
          resourceReservations: true,
        },
      },
    },
  });

  if (!operation) {
    throw new Error("Operación no encontrada.");
  }

  if (
    operation.status !== OperationStatus.DRAFT ||
    operation.confirmedAt !== null ||
    operation._count.productReservations > 0 ||
    operation._count.resourceReservations > 0
  ) {
    throw new Error(
      "Solo se pueden eliminar operaciones en borrador que nunca fueron confirmadas. Las operaciones con historial deben conservarse."
    );
  }

  return prisma.operation.delete({
    where: { id: operationId, companyId },
  });
}
