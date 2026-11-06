import { captureBrandingSnapshot } from "@/modules/company-settings/branding";
import { DeliveryNoteStatus, OperationStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { calculateOperationRequirements } from "@/modules/operations/calculations";
import { validateCarrierVehicle } from "@/modules/carriers/service";

type Db = Prisma.TransactionClient | typeof prisma;

const EPSILON = 0.000001;

function toNumber(value: Prisma.Decimal | number | null | undefined) {
  return Number(value ?? 0);
}

function formatDeliveryNoteNumber(sequenceNumber: number) {
  return `R-${String(sequenceNumber).padStart(8, "0")}`;
}

async function getOperation(db: Db, companyId: string, operationId: string) {
  const operation = await db.operation.findFirst({
    where: { id: operationId, companyId },
    select: {
      id: true,
      name: true,
      status: true,
      confirmedAt: true,
      logisticsStatus: true,
      startsAt: true,
      endsAt: true,
      client: { select: { id: true, name: true } },
    },
  });

  if (!operation) throw new Error("La Operación no existe o no pertenece a la empresa activa.");
  return operation;
}

function assertOperationCanDispatch(operation: { status: OperationStatus; confirmedAt: Date | null }) {
  if (!operation.confirmedAt || operation.status === OperationStatus.DRAFT) {
    throw new Error("La Operación debe estar confirmada antes de generar un remito.");
  }
  if (operation.status === OperationStatus.CANCELLED) {
    throw new Error("No se puede generar ni confirmar una entrega para una Operación cancelada.");
  }
  if (operation.status === OperationStatus.COMPLETED) {
    throw new Error("La Operación ya está completada y no admite nuevas entregas.");
  }
}

export async function listDeliveryNotes(companyId: string) {
  const notes = await prisma.deliveryNote.findMany({
    where: { companyId },
    include: {
      operation: { select: { id: true, name: true, startsAt: true, client: { select: { name: true } } } },
      items: true,
      delivery: { include: { carrier: true, vehicle: true } },
      carrier: true,
      vehicle: true,
    },
    orderBy: [{ issuedAt: "desc" }, { sequenceNumber: "desc" }],
  });

  return notes.map((note) => ({
    ...note,
    items: note.items.map((item) => ({
      ...item,
      quantity: toNumber(item.quantity),
      deliveredQuantity: toNumber(item.deliveredQuantity),
      ownedDeliveredQuantity: toNumber(item.ownedDeliveredQuantity),
      externalDeliveredQuantity: toNumber(item.externalDeliveredQuantity),
    })),
  }));
}

export async function getDeliveryNote(companyId: string, id: string) {
  const note = await prisma.deliveryNote.findFirst({
    where: { id, companyId },
    include: {
      operation: {
        select: {
          id: true,
          name: true,
          location: true,
          startsAt: true,
          endsAt: true,
          client: { select: { name: true, address: true, city: true } },
        },
      },
      items: { orderBy: { createdAt: "asc" } },
      delivery: { include: { carrier: true, vehicle: true } },
      carrier: true,
      vehicle: true,
    },
  });
  if (!note) throw new Error("El remito no existe o no pertenece a la empresa activa.");
  return note;
}

async function committedQuantityByProduct(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string
) {
  const notes = await tx.deliveryNote.findMany({
    where: {
      companyId,
      operationId,
      status: { in: [DeliveryNoteStatus.ISSUED, DeliveryNoteStatus.DELIVERED] },
    },
    include: { items: true },
  });

  const totals = new Map<string, number>();
  for (const note of notes) {
    for (const item of note.items) {
      if (!item.catalogItemId) continue;
      const quantity = note.status === DeliveryNoteStatus.DELIVERED
        ? toNumber(item.deliveredQuantity)
        : toNumber(item.quantity);
      totals.set(item.catalogItemId, (totals.get(item.catalogItemId) ?? 0) + quantity);
    }
  }
  return totals;
}

export async function createDeliveryNote(input: {
  companyId: string;
  operationId: string;
  carrierName?: string | null;
  carrierId?: string | null;
  vehicleId?: string | null;
  notes?: string | null;
}) {
  return prisma.$transaction(async (tx) => {
    const operation = await getOperation(tx, input.companyId, input.operationId);
    const assignment = await validateCarrierVehicle(input.companyId, input.carrierId, input.vehicleId);
    assertOperationCanDispatch(operation);

    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`delivery-note:${input.companyId}`}, 0))`;

    const requirements = await calculateOperationRequirements(input.companyId, input.operationId, tx);
    const preparedRows = await tx.logisticsPreparationItem.findMany({
      where: { companyId: input.companyId, operationId: input.operationId },
    });
    const prepared = new Map(preparedRows.map((row) => [row.catalogItemId, toNumber(row.preparedQuantity)]));
    const committed = await committedQuantityByProduct(tx, input.companyId, input.operationId);

    const catalogIds = requirements.products
      .map((product) => product.sourceCatalogItemId)
      .filter((id): id is string => Boolean(id));
    const catalogItems = await tx.catalogItem.findMany({
      where: { companyId: input.companyId, id: { in: catalogIds } },
      select: { id: true, operationalType: true },
    });
    const operationalType = new Map(catalogItems.map((item) => [item.id, item.operationalType]));

    const items = requirements.products
      .filter((product) => product.sourceCatalogItemId)
      .map((product) => {
        const catalogItemId = product.sourceCatalogItemId!;
        const preparedQuantity = Math.min(prepared.get(catalogItemId) ?? 0, product.quantity);
        const alreadyCommitted = committed.get(catalogItemId) ?? 0;
        const available = Math.max(0, preparedQuantity - alreadyCommitted);
        return {
          catalogItemId,
          nameSnapshot: product.name,
          unitSnapshot: product.unit,
          operationalTypeSnapshot: operationalType.get(catalogItemId) ?? null,
          quantity: available,
        };
      })
      .filter((item) => item.quantity > EPSILON);

    if (items.length === 0) {
      throw new Error("No hay cantidades preparadas pendientes de remitir para esta Operación.");
    }

    const last = await tx.deliveryNote.aggregate({
      where: { companyId: input.companyId },
      _max: { sequenceNumber: true },
    });
    const sequenceNumber = (last._max.sequenceNumber ?? 0) + 1;

    const issuedNote = await tx.deliveryNote.create({
      data: {
        companyId: input.companyId,
        operationId: input.operationId,
        sequenceNumber,
        number: formatDeliveryNoteNumber(sequenceNumber),
        status: DeliveryNoteStatus.ISSUED,
        carrierName: assignment.carrier?.name ?? (input.carrierName?.trim() || null),
        carrierId: assignment.carrier?.id ?? null,
        vehicleId: assignment.vehicle?.id ?? null,
        notes: input.notes?.trim() || null,
        items: {
          create: items.map((item) => ({
            ...item,
            deliveredQuantity: item.quantity,
          })),
        },
      },
      include: { items: true, operation: { select: { id: true, name: true } } },
    });
    await captureBrandingSnapshot(tx, input.companyId, "DELIVERY_NOTE", issuedNote.id);
    return issuedNote;
  });
}

export async function updateDeliveryNote(input: {
  companyId: string;
  id: string;
  carrierName?: string | null;
  carrierId?: string | null;
  vehicleId?: string | null;
  notes?: string | null;
  items?: Array<{ id: string; deliveredQuantity: number }>;
}) {
  return prisma.$transaction(async (tx) => {
    const note = await tx.deliveryNote.findFirst({
      where: { id: input.id, companyId: input.companyId },
      include: { items: true },
    });
    if (!note) throw new Error("El remito no existe.");
    if (note.status !== DeliveryNoteStatus.ISSUED) {
      throw new Error("Solo se pueden editar remitos emitidos y todavía no entregados.");
    }

    if (input.items) {
      const currentById = new Map(note.items.map((item) => [item.id, item]));
      for (const update of input.items) {
        const current = currentById.get(update.id);
        if (!current) throw new Error("Uno de los ítems no pertenece al remito.");
        if (!Number.isFinite(update.deliveredQuantity) || update.deliveredQuantity < 0) {
          throw new Error("La cantidad entregada debe ser mayor o igual a cero.");
        }
        if (update.deliveredQuantity > toNumber(current.quantity) + EPSILON) {
          throw new Error("La cantidad entregada no puede superar la cantidad del remito.");
        }
        await tx.deliveryNoteItem.update({
          where: { id: update.id },
          data: { deliveredQuantity: update.deliveredQuantity },
        });
      }
    }

    return tx.deliveryNote.update({
      where: { id: input.id },
      data: {
        ...(input.carrierName !== undefined ? { carrierName: input.carrierName?.trim() || null } : {}),
        ...(input.notes !== undefined ? { notes: input.notes?.trim() || null } : {}),
      },
      include: { items: true, delivery: true },
    });
  });
}

async function getOperationPreparedQuantity(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string,
  catalogItemId: string
) {
  const movements = await tx.returnableInventoryMovement.findMany({
    where: { companyId, operationId, catalogItemId },
    select: { quantity: true, fromState: true, toState: true },
  });
  let prepared = 0;
  for (const movement of movements) {
    const quantity = toNumber(movement.quantity);
    if (movement.fromState === "PREPARED") prepared -= quantity;
    if (movement.toState === "PREPARED") prepared += quantity;
  }
  return Math.max(0, prepared);
}

async function changeReturnableBalance(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string,
  state: "WAREHOUSE" | "PREPARED" | "DELIVERED",
  delta: number
) {
  const row = await tx.returnableInventoryBalance.findUnique({
    where: { catalogItemId_state: { catalogItemId, state } },
  });
  if (row && row.companyId !== companyId) throw new Error("El inventario físico no pertenece a la empresa activa.");
  const current = toNumber(row?.quantity);
  const next = current + delta;
  if (next < -EPSILON) throw new Error(`No hay cantidad suficiente en ${state}.`);
  await tx.returnableInventoryBalance.upsert({
    where: { catalogItemId_state: { catalogItemId, state } },
    create: { companyId, catalogItemId, state, quantity: Math.max(0, next) },
    update: { quantity: Math.max(0, next) },
  });
}

async function moveOwnedReturnableDelivery(input: {
  tx: Prisma.TransactionClient;
  companyId: string;
  operationId: string;
  catalogItemId: string;
  quantity: number;
  deliveryNoteNumber: string;
}) {
  const { tx, companyId, operationId, catalogItemId, quantity, deliveryNoteNumber } = input;
  if (quantity <= EPSILON) return;

  const opPrepared = await getOperationPreparedQuantity(tx, companyId, operationId, catalogItemId);
  const warehouse = await tx.returnableInventoryBalance.findUnique({
    where: { catalogItemId_state: { catalogItemId, state: "WAREHOUSE" } },
  });
  if (warehouse && warehouse.companyId !== companyId) throw new Error("El inventario físico no pertenece a la empresa activa.");
  const warehouseQuantity = toNumber(warehouse?.quantity);
  if (opPrepared + warehouseQuantity + EPSILON < quantity) {
    throw new Error("No hay inventario propio suficiente para confirmar la parte propia de la entrega.");
  }

  const missingPrepared = Math.max(0, quantity - opPrepared);
  if (missingPrepared > EPSILON) {
    await changeReturnableBalance(tx, companyId, catalogItemId, "WAREHOUSE", -missingPrepared);
    await changeReturnableBalance(tx, companyId, catalogItemId, "PREPARED", missingPrepared);
    await tx.returnableInventoryMovement.create({
      data: {
        companyId,
        catalogItemId,
        operationId,
        type: "ADJUSTMENT",
        quantity: missingPrepared,
        fromState: "WAREHOUSE",
        toState: "PREPARED",
        note: `Preparación automática al confirmar ${deliveryNoteNumber}`,
        metadata: { source: "delivery-note", deliveryNoteNumber, lifecycleAction: "PREPARE" },
      },
    });
  }

  await changeReturnableBalance(tx, companyId, catalogItemId, "PREPARED", -quantity);
  await changeReturnableBalance(tx, companyId, catalogItemId, "DELIVERED", quantity);
  await tx.returnableInventoryMovement.create({
    data: {
      companyId,
      catalogItemId,
      operationId,
      type: "DELIVERY",
      quantity,
      fromState: "PREPARED",
      toState: "DELIVERED",
      note: `Entrega confirmada por ${deliveryNoteNumber}`,
      metadata: { source: "delivery-note", deliveryNoteNumber },
    },
  });
}

async function confirmedSubrentalCapacity(
  tx: Prisma.TransactionClient,
  companyId: string,
  operation: { id: string; startsAt: Date | null; endsAt: Date | null },
  catalogItemId: string
) {
  if (!operation.startsAt || !operation.endsAt) return 0;
  const result = await tx.subrental.aggregate({
    where: {
      companyId,
      catalogItemId,
      status: "CONFIRMED",
      OR: [{ operationId: null }, { operationId: operation.id }],
      startsAt: { lt: operation.endsAt },
      endsAt: { gt: operation.startsAt },
    },
    _sum: { quantity: true },
  });
  return toNumber(result._sum.quantity);
}

export async function confirmDelivery(input: {
  companyId: string;
  id: string;
  responsibleName: string;
  deliveredAt?: Date;
  carrierName?: string | null;
  carrierId?: string | null;
  vehicleId?: string | null;
  notes?: string | null;
}) {
  const responsibleName = input.responsibleName.trim();
  if (!responsibleName) throw new Error("Debe indicar el responsable de la entrega.");
  if (input.deliveredAt && Number.isNaN(input.deliveredAt.getTime())) {
    throw new Error("La fecha de entrega no es válida.");
  }

  const assignment = await validateCarrierVehicle(input.companyId, input.carrierId, input.vehicleId);
  return prisma.$transaction(async (tx) => {
    const note = await tx.deliveryNote.findFirst({
      where: { id: input.id, companyId: input.companyId },
      include: { items: true, operation: { select: { id: true, status: true, confirmedAt: true, startsAt: true, endsAt: true } } },
    });
    if (!note) throw new Error("El remito no existe.");
    if (note.status !== DeliveryNoteStatus.ISSUED) throw new Error("El remito no está disponible para confirmar entrega.");
    assertOperationCanDispatch(note.operation);

    const itemsToDeliver = note.items.filter((item) => toNumber(item.deliveredQuantity) > EPSILON);
    if (itemsToDeliver.length === 0) throw new Error("Debe registrar al menos una cantidad entregada.");

    const sortedCatalogIds = itemsToDeliver
      .map((item) => item.catalogItemId)
      .filter((id): id is string => Boolean(id))
      .sort();
    for (const catalogItemId of sortedCatalogIds) {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`product:${input.companyId}:${catalogItemId}`}, 0))`;
    }

    for (const item of itemsToDeliver) {
      if (!item.catalogItemId) continue;
      const quantity = toNumber(item.deliveredQuantity);

      if (item.operationalTypeSnapshot === "CONSUMABLE") {
        const stock = await tx.stockMovement.aggregate({
          where: { companyId: input.companyId, catalogItemId: item.catalogItemId },
          _sum: { quantity: true },
        });
        if (toNumber(stock._sum.quantity) + EPSILON < quantity) {
          throw new Error(`No hay stock físico suficiente para entregar ${item.nameSnapshot}.`);
        }
        await tx.stockMovement.create({
          data: {
            companyId: input.companyId,
            catalogItemId: item.catalogItemId,
            type: "OUT",
            quantity: new Prisma.Decimal(quantity).negated(),
            note: `Entrega ${note.number} - Operación`,
          },
        });
        await tx.deliveryNoteItem.update({
          where: { id: item.id },
          data: { ownedDeliveredQuantity: quantity, externalDeliveredQuantity: 0 },
        });
        continue;
      }

      if (item.operationalTypeSnapshot === "RETURNABLE") {
        const prepared = await getOperationPreparedQuantity(tx, input.companyId, note.operationId, item.catalogItemId);
        const warehouseRow = await tx.returnableInventoryBalance.findUnique({
          where: { catalogItemId_state: { catalogItemId: item.catalogItemId, state: "WAREHOUSE" } },
        });
        const ownedAvailable = prepared + toNumber(warehouseRow?.quantity);
        const externalCapacity = await confirmedSubrentalCapacity(tx, input.companyId, note.operation, item.catalogItemId);
        const externalAlreadyDelivered = await tx.deliveryNoteItem.aggregate({
          where: {
            catalogItemId: item.catalogItemId,
            deliveryNote: {
              companyId: input.companyId,
              operationId: note.operationId,
              status: "DELIVERED",
            },
          },
          _sum: { externalDeliveredQuantity: true },
        });
        const externalRemaining = Math.max(0, externalCapacity - toNumber(externalAlreadyDelivered._sum.externalDeliveredQuantity));
        const ownedQuantity = Math.min(quantity, ownedAvailable);
        const externalQuantity = Math.max(0, quantity - ownedQuantity);

        if (externalQuantity > externalRemaining + EPSILON) {
          throw new Error(`La entrega de ${item.nameSnapshot} supera el inventario propio y el subalquiler confirmado disponible.`);
        }

        await moveOwnedReturnableDelivery({
          tx,
          companyId: input.companyId,
          operationId: note.operationId,
          catalogItemId: item.catalogItemId,
          quantity: ownedQuantity,
          deliveryNoteNumber: note.number,
        });

        await tx.deliveryNoteItem.update({
          where: { id: item.id },
          data: {
            ownedDeliveredQuantity: ownedQuantity,
            externalDeliveredQuantity: externalQuantity,
          },
        });
      }
    }

    const delivery = await tx.delivery.create({
      data: {
        companyId: input.companyId,
        operationId: note.operationId,
        deliveryNoteId: note.id,
        deliveredAt: input.deliveredAt ?? new Date(),
        responsibleName,
        carrierName: assignment.carrier?.name ?? (input.carrierName?.trim() || note.carrierName || null),
        carrierId: assignment.carrier?.id ?? note.carrierId,
        vehicleId: assignment.vehicle?.id ?? note.vehicleId,
        notes: input.notes?.trim() || null,
      },
    });

    const updated = await tx.deliveryNote.update({
      where: { id: note.id },
      data: {
        status: DeliveryNoteStatus.DELIVERED,
        carrierName: assignment.carrier?.name ?? (input.carrierName?.trim() || note.carrierName || null),
        carrierId: assignment.carrier?.id ?? note.carrierId,
        vehicleId: assignment.vehicle?.id ?? note.vehicleId,
      },
      include: { items: true, delivery: true, operation: { select: { id: true, name: true } } },
    });

    return { delivery, deliveryNote: updated };
  });
}

export async function voidDeliveryNote(companyId: string, id: string, reason: string) {
  const normalized = reason.trim();
  if (!normalized) throw new Error("Debe indicar el motivo de anulación.");

  return prisma.$transaction(async (tx) => {
    const note = await tx.deliveryNote.findFirst({
      where: { id, companyId },
      include: { delivery: true },
    });
    if (!note) throw new Error("El remito no existe.");
    if (note.delivery || note.status === DeliveryNoteStatus.DELIVERED) {
      throw new Error("Un remito con entrega confirmada no puede anularse. La corrección física debe registrarse mediante devolución.");
    }
    if (note.status === DeliveryNoteStatus.VOIDED) return note;

    return tx.deliveryNote.update({
      where: { id },
      data: { status: DeliveryNoteStatus.VOIDED, voidedAt: new Date(), voidReason: normalized },
    });
  });
}
