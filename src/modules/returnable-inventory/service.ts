import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const RETURNABLE_STATES = [
  "WAREHOUSE",
  "PREPARED",
  "DELIVERED",
  "RETURNED",
  "DAMAGED",
  "IN_REPAIR",
  "LOST",
  "WRITTEN_OFF",
] as const;

export type ReturnableState = (typeof RETURNABLE_STATES)[number];

export const RETURNABLE_OPERATION_ACTIONS = [
  "PREPARE",
  "DELIVER",
  "RETURN",
  "RESTOCK",
  "DAMAGED_RETURN",
  "LOSS",
] as const;

export type ReturnableOperationAction =
  (typeof RETURNABLE_OPERATION_ACTIONS)[number];

export const RETURNABLE_STOCK_ACTIONS = [
  "RESTOCK",
  "REPAIR_START",
  "REPAIR_COMPLETE",
  "WRITE_OFF",
] as const;

export type ReturnableStockAction =
  (typeof RETURNABLE_STOCK_ACTIONS)[number];

type Db = Prisma.TransactionClient | typeof prisma;

const ZERO_STATE_QUANTITIES: Record<ReturnableState, number> = {
  WAREHOUSE: 0,
  PREPARED: 0,
  DELIVERED: 0,
  RETURNED: 0,
  DAMAGED: 0,
  IN_REPAIR: 0,
  LOST: 0,
  WRITTEN_OFF: 0,
};

function cloneZeroStateQuantities() {
  return { ...ZERO_STATE_QUANTITIES };
}

function toNumber(value: Prisma.Decimal | number | null | undefined) {
  return Number(value ?? 0);
}

async function assertReturnableItem(
  db: Db,
  companyId: string,
  catalogItemId: string
) {
  const item = await db.catalogItem.findFirst({
    where: {
      id: catalogItemId,
      companyId,
      type: "PRODUCT",
      operationalType: "RETURNABLE",
      trackStock: true,
    },
    select: {
      id: true,
      name: true,
      unit: true,
    },
  });

  if (!item) {
    throw new Error("El producto no existe o no es retornable.");
  }

  return item;
}

async function getOwnedStock(
  db: Db,
  companyId: string,
  catalogItemId: string
) {
  const aggregate = await db.stockMovement.aggregate({
    where: { companyId, catalogItemId },
    _sum: { quantity: true },
  });

  return toNumber(aggregate._sum.quantity);
}

export async function initializeReturnableInventory(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string,
  quantity: number,
  note = "Stock inicial retornable"
) {
  if (quantity <= 0) return;

  await assertReturnableItem(tx, companyId, catalogItemId);

  const existing = await tx.returnableInventoryBalance.findFirst({
    where: { companyId, catalogItemId },
    select: { id: true },
  });

  if (existing) return;

  await tx.returnableInventoryBalance.create({
    data: {
      companyId,
      catalogItemId,
      state: "WAREHOUSE",
      quantity,
    },
  });

  await tx.returnableInventoryMovement.create({
    data: {
      companyId,
      catalogItemId,
      type: "INITIAL",
      quantity,
      toState: "WAREHOUSE",
      note,
      metadata: { source: "catalog" },
    },
  });
}

/**
 * Defensive lazy initializer. Existing data is backfilled by migration, but this
 * keeps the boundary safe for legacy databases and imported records.
 */
export async function ensureReturnableInventoryInitialized(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string
) {
  await assertReturnableItem(tx, companyId, catalogItemId);

  const count = await tx.returnableInventoryBalance.count({
    where: { companyId, catalogItemId },
  });

  if (count > 0) return;

  const ownedStock = await getOwnedStock(tx, companyId, catalogItemId);

  if (ownedStock > 0) {
    await tx.returnableInventoryBalance.create({
      data: {
        companyId,
        catalogItemId,
        state: "WAREHOUSE",
        quantity: ownedStock,
      },
    });

    await tx.returnableInventoryMovement.create({
      data: {
        companyId,
        catalogItemId,
        type: "INITIAL",
        quantity: ownedStock,
        toState: "WAREHOUSE",
        note: "Inicialización automática del inventario retornable",
        metadata: { source: "lazy-initializer" },
      },
    });
  }
}

async function getStateQuantity(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string,
  state: ReturnableState
) {
  const balance = await tx.returnableInventoryBalance.findUnique({
    where: {
      catalogItemId_state: { catalogItemId, state },
    },
    select: { companyId: true, quantity: true },
  });

  if (balance && balance.companyId !== companyId) {
    throw new Error("El balance retornable no pertenece a la empresa activa.");
  }

  return toNumber(balance?.quantity);
}

async function changeBalance(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string,
  state: ReturnableState,
  delta: number
) {
  if (delta === 0) return;

  const current = await getStateQuantity(
    tx,
    companyId,
    catalogItemId,
    state
  );

  const next = current + delta;

  if (next < -0.000001) {
    throw new Error(
      `No hay cantidad suficiente en el estado ${state} para completar el movimiento.`
    );
  }

  await tx.returnableInventoryBalance.upsert({
    where: {
      catalogItemId_state: { catalogItemId, state },
    },
    create: {
      companyId,
      catalogItemId,
      state,
      quantity: Math.max(0, next),
    },
    update: {
      quantity: Math.max(0, next),
    },
  });
}

async function transferState(input: {
  tx: Prisma.TransactionClient;
  companyId: string;
  catalogItemId: string;
  operationId?: string | null;
  type:
    | "INITIAL"
    | "PURCHASE"
    | "ADJUSTMENT"
    | "DELIVERY"
    | "RETURN"
    | "DAMAGED_RETURN"
    | "LOSS"
    | "REPAIR"
    | "WRITE_OFF";
  quantity: number;
  fromState?: ReturnableState | null;
  toState?: ReturnableState | null;
  note?: string | null;
  metadata?: Prisma.InputJsonValue;
}) {
  const {
    tx,
    companyId,
    catalogItemId,
    operationId = null,
    type,
    quantity,
    fromState = null,
    toState = null,
    note = null,
    metadata,
  } = input;

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("La cantidad debe ser mayor a cero.");
  }

  await ensureReturnableInventoryInitialized(tx, companyId, catalogItemId);

  if (fromState) {
    await changeBalance(tx, companyId, catalogItemId, fromState, -quantity);
  }

  if (toState) {
    await changeBalance(tx, companyId, catalogItemId, toState, quantity);
  }

  return tx.returnableInventoryMovement.create({
    data: {
      companyId,
      catalogItemId,
      operationId,
      type,
      quantity,
      fromState,
      toState,
      note,
      metadata,
    },
  });
}

export async function applyReturnableStockDelta(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string,
  delta: number,
  note?: string
) {
  if (delta === 0) return null;

  await ensureReturnableInventoryInitialized(tx, companyId, catalogItemId);

  if (delta > 0) {
    return transferState({
      tx,
      companyId,
      catalogItemId,
      type: "ADJUSTMENT",
      quantity: delta,
      toState: "WAREHOUSE",
      note: note ?? "Ajuste positivo de inventario retornable",
      metadata: { direction: "IN" },
    });
  }

  return transferState({
    tx,
    companyId,
    catalogItemId,
    type: "ADJUSTMENT",
    quantity: Math.abs(delta),
    fromState: "WAREHOUSE",
    note: note ?? "Ajuste negativo de inventario retornable",
    metadata: { direction: "OUT" },
  });
}

export async function registerReturnablePurchase(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string,
  quantity: number,
  note?: string
) {
  return transferState({
    tx,
    companyId,
    catalogItemId,
    type: "PURCHASE",
    quantity,
    toState: "WAREHOUSE",
    note: note ?? "Ingreso de inventario retornable",
  });
}

async function getOperationReturnableStateQuantities(
  db: Db,
  companyId: string,
  operationId: string,
  catalogItemId: string
) {
  const movements = await db.returnableInventoryMovement.findMany({
    where: { companyId, operationId, catalogItemId },
    select: {
      quantity: true,
      fromState: true,
      toState: true,
    },
  });

  const states = cloneZeroStateQuantities();

  for (const movement of movements) {
    const quantity = toNumber(movement.quantity);

    if (movement.fromState) states[movement.fromState] -= quantity;
    if (movement.toState) states[movement.toState] += quantity;
  }

  for (const state of RETURNABLE_STATES) {
    if (Math.abs(states[state]) < 0.000001) states[state] = 0;
  }

  return states;
}

async function assertOperationReservation(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string,
  catalogItemId: string,
  allowReleased = false
) {
  const reservation = await tx.productReservation.findFirst({
    where: {
      companyId,
      operationId,
      catalogItemId,
      ...(allowReleased
        ? { status: { in: ["RESERVED", "RELEASED"] } }
        : { status: "RESERVED" }),
    },
    select: {
      id: true,
      quantity: true,
      status: true,
    },
  });

  if (!reservation) {
    throw new Error(
      allowReleased
        ? "El producto no tiene una reserva asociada a esta operación."
        : "El producto no tiene una reserva activa en esta operación."
    );
  }

  return reservation;
}

async function releaseReservationIfPhysicallyResolved(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string,
  catalogItemId: string
) {
  const states = await getOperationReturnableStateQuantities(
    tx,
    companyId,
    operationId,
    catalogItemId
  );

  const unresolved = states.PREPARED + states.DELIVERED;

  if (unresolved > 0.000001) return false;

  const result = await tx.productReservation.updateMany({
    where: {
      companyId,
      operationId,
      catalogItemId,
      status: "RESERVED",
    },
    data: {
      status: "RELEASED",
      releasedAt: new Date(),
      consumedAt: null,
    },
  });

  return result.count > 0;
}

export async function hasOutstandingReturnablePhysicalFlow(
  db: Db,
  companyId: string,
  operationId: string,
  catalogItemId?: string
) {
  const movements = await db.returnableInventoryMovement.findMany({
    where: {
      companyId,
      operationId,
      ...(catalogItemId ? { catalogItemId } : {}),
    },
    select: {
      catalogItemId: true,
      quantity: true,
      fromState: true,
      toState: true,
    },
  });

  const byItem = new Map<string, Record<ReturnableState, number>>();

  for (const movement of movements) {
    const states = byItem.get(movement.catalogItemId) ?? cloneZeroStateQuantities();
    const quantity = toNumber(movement.quantity);
    if (movement.fromState) states[movement.fromState] -= quantity;
    if (movement.toState) states[movement.toState] += quantity;
    byItem.set(movement.catalogItemId, states);
  }

  for (const states of byItem.values()) {
    if (states.PREPARED + states.DELIVERED + states.RETURNED > 0.000001) {
      return true;
    }
  }

  return false;
}

export async function hasOpenReturnableDispatch(
  db: Db,
  companyId: string,
  operationId: string,
  catalogItemId?: string
) {
  const movements = await db.returnableInventoryMovement.findMany({
    where: {
      companyId,
      operationId,
      ...(catalogItemId ? { catalogItemId } : {}),
    },
    select: {
      catalogItemId: true,
      quantity: true,
      fromState: true,
      toState: true,
    },
  });

  const byItem = new Map<string, Record<ReturnableState, number>>();

  for (const movement of movements) {
    const states = byItem.get(movement.catalogItemId) ?? cloneZeroStateQuantities();
    const quantity = toNumber(movement.quantity);
    if (movement.fromState) states[movement.fromState] -= quantity;
    if (movement.toState) states[movement.toState] += quantity;
    byItem.set(movement.catalogItemId, states);
  }

  for (const states of byItem.values()) {
    if (states.PREPARED + states.DELIVERED > 0.000001) return true;
  }

  return false;
}

export async function applyOperationReturnableAction(input: {
  companyId: string;
  operationId: string;
  catalogItemId: string;
  action: ReturnableOperationAction;
  quantity: number;
  note?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const {
      companyId,
      operationId,
      catalogItemId,
      action,
      quantity,
      note,
    } = input;

    await assertReturnableItem(tx, companyId, catalogItemId);

    const operation = await tx.operation.findFirst({
      where: { id: operationId, companyId },
      select: { id: true, status: true, confirmedAt: true },
    });

    if (!operation) throw new Error("La operación no existe.");
    if (!operation.confirmedAt || operation.status === "DRAFT") {
      throw new Error("La operación debe estar confirmada antes de mover inventario físico.");
    }
    if (operation.status === "CANCELLED") {
      throw new Error("Una operación cancelada no puede mover inventario físico.");
    }

    if (
      operation.status === "COMPLETED" &&
      (action === "PREPARE" || action === "DELIVER")
    ) {
      throw new Error("Una operación completada no puede preparar ni entregar nuevas unidades.");
    }

    const reservation = await assertOperationReservation(
      tx,
      companyId,
      operationId,
      catalogItemId,
      action === "RESTOCK"
    );

    const opStates = await getOperationReturnableStateQuantities(
      tx,
      companyId,
      operationId,
      catalogItemId
    );

    if (action === "PREPARE") {
      const allocated = opStates.PREPARED + opStates.DELIVERED + opStates.RETURNED;
      const remaining = toNumber(reservation.quantity) - allocated;
      if (quantity > remaining + 0.000001) {
        throw new Error("La cantidad supera la reserva pendiente de preparar.");
      }

      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "ADJUSTMENT",
        quantity,
        fromState: "WAREHOUSE",
        toState: "PREPARED",
        note: note ?? "Preparación para operación",
        metadata: { lifecycleAction: "PREPARE" },
      });
    }

    if (action === "DELIVER") {
      if (quantity > opStates.PREPARED + 0.000001) {
        throw new Error("No hay suficiente cantidad preparada para entregar.");
      }

      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "DELIVERY",
        quantity,
        fromState: "PREPARED",
        toState: "DELIVERED",
        note: note ?? "Entrega de inventario retornable",
      });
    }

    if (action === "RETURN") {
      if (quantity > opStates.DELIVERED + 0.000001) {
        throw new Error("No hay suficiente cantidad entregada para devolver.");
      }

      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "RETURN",
        quantity,
        fromState: "DELIVERED",
        toState: "RETURNED",
        note: note ?? "Devolución pendiente de control",
      });

      await releaseReservationIfPhysicallyResolved(
        tx,
        companyId,
        operationId,
        catalogItemId
      );
    }

    if (action === "RESTOCK") {
      const sourceState: ReturnableState =
        opStates.RETURNED >= quantity ? "RETURNED" : "PREPARED";

      if (opStates[sourceState] + 0.000001 < quantity) {
        throw new Error(
          "No hay suficiente cantidad devuelta o preparada para reingresar al depósito."
        );
      }

      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "ADJUSTMENT",
        quantity,
        fromState: sourceState,
        toState: "WAREHOUSE",
        note:
          note ??
          (sourceState === "RETURNED"
            ? "Reingreso al depósito luego de devolución"
            : "Despreparación y reingreso al depósito"),
        metadata: { lifecycleAction: "RESTOCK", sourceState },
      });

      if (sourceState === "RETURNED") {
        await releaseReservationIfPhysicallyResolved(
          tx,
          companyId,
          operationId,
          catalogItemId
        );
      }
    }

    if (action === "DAMAGED_RETURN") {
      if (quantity > opStates.DELIVERED + 0.000001) {
        throw new Error("No hay suficiente cantidad entregada para registrar daño.");
      }

      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "DAMAGED_RETURN",
        quantity,
        fromState: "DELIVERED",
        toState: "DAMAGED",
        note: note ?? "Devolución con daño",
      });

      await releaseReservationIfPhysicallyResolved(
        tx,
        companyId,
        operationId,
        catalogItemId
      );
    }

    if (action === "LOSS") {
      const sourceState: ReturnableState =
        opStates.DELIVERED >= quantity ? "DELIVERED" : "PREPARED";

      if (toNumber(opStates[sourceState]) + 0.000001 < quantity) {
        throw new Error("No hay suficiente cantidad en preparación o entrega para registrar la pérdida.");
      }

      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "LOSS",
        quantity,
        fromState: sourceState,
        toState: "LOST",
        note: note ?? "Pérdida registrada en operación",
      });

      await releaseReservationIfPhysicallyResolved(
        tx,
        companyId,
        operationId,
        catalogItemId
      );
    }

    return getOperationReturnableLifecycle(companyId, operationId, tx);
  });
}

export async function applyReturnableStockAction(input: {
  companyId: string;
  catalogItemId: string;
  action: ReturnableStockAction;
  quantity: number;
  sourceState?: "DAMAGED" | "IN_REPAIR" | "LOST" | "RETURNED";
  operationId?: string | null;
  note?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const {
      companyId,
      catalogItemId,
      action,
      quantity,
      operationId = null,
      note,
    } = input;

    await assertReturnableItem(tx, companyId, catalogItemId);

    if (action === "RESTOCK") {
      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "ADJUSTMENT",
        quantity,
        fromState: "RETURNED",
        toState: "WAREHOUSE",
        note: note ?? "Reingreso al depósito luego de devolución",
        metadata: { lifecycleAction: "RESTOCK" },
      });

      if (operationId) {
        await releaseReservationIfPhysicallyResolved(
          tx,
          companyId,
          operationId,
          catalogItemId
        );
      }
    }

    if (action === "REPAIR_START") {
      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "REPAIR",
        quantity,
        fromState: "DAMAGED",
        toState: "IN_REPAIR",
        note: note ?? "Enviado a reparación",
        metadata: { lifecycleAction: "REPAIR_START" },
      });
    }

    if (action === "REPAIR_COMPLETE") {
      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "REPAIR",
        quantity,
        fromState: "IN_REPAIR",
        toState: "WAREHOUSE",
        note: note ?? "Reparación finalizada",
        metadata: { lifecycleAction: "REPAIR_COMPLETE" },
      });
    }

    if (action === "WRITE_OFF") {
      const sourceState = input.sourceState;
      if (!sourceState || sourceState === "RETURNED") {
        throw new Error("Seleccioná un estado válido para registrar la baja.");
      }

      await transferState({
        tx,
        companyId,
        catalogItemId,
        operationId,
        type: "WRITE_OFF",
        quantity,
        fromState: sourceState,
        toState: "WRITTEN_OFF",
        note: note ?? "Baja de inventario retornable",
      });

      await tx.stockMovement.create({
        data: {
          companyId,
          catalogItemId,
          type: "OUT",
          quantity: -Math.abs(quantity),
          note: note ?? `Baja de inventario retornable desde ${sourceState}`,
        },
      });
    }

    return getReturnableInventoryItem(companyId, catalogItemId, tx);
  });
}

export async function getReturnableInventoryItem(
  companyId: string,
  catalogItemId: string,
  db: Db = prisma
) {
  const item = await assertReturnableItem(db, companyId, catalogItemId);

  const [balances, reservations, movements] = await Promise.all([
    db.returnableInventoryBalance.findMany({
      where: { companyId, catalogItemId },
      select: { state: true, quantity: true },
    }),
    db.productReservation.findMany({
      where: { companyId, catalogItemId, status: "RESERVED" },
      select: { operationId: true, quantity: true },
    }),
    db.returnableInventoryMovement.findMany({
      where: { companyId, catalogItemId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        operationId: true,
        type: true,
        quantity: true,
        fromState: true,
        toState: true,
        note: true,
        createdAt: true,
      },
    }),
  ]);

  const states = cloneZeroStateQuantities();
  for (const balance of balances) states[balance.state] = toNumber(balance.quantity);

  const reservationOperationIds =
    Array.from(new Set(reservations.map((reservation) => reservation.operationId)));

  const allocationMovements =
    reservationOperationIds.length > 0
      ? await db.returnableInventoryMovement.findMany({
          where: {
            companyId,
            catalogItemId,
            operationId: { in: reservationOperationIds },
          },
          select: {
            operationId: true,
            quantity: true,
            fromState: true,
            toState: true,
          },
        })
      : [];

  const operationStates =
    new Map<string, Record<ReturnableState, number>>();

  for (const movement of allocationMovements) {
    if (!movement.operationId) continue;

    const current =
      operationStates.get(movement.operationId) ?? cloneZeroStateQuantities();
    const quantity = toNumber(movement.quantity);

    if (movement.fromState) current[movement.fromState] -= quantity;
    if (movement.toState) current[movement.toState] += quantity;

    operationStates.set(movement.operationId, current);
  }

  const returnRows =
    reservationOperationIds.length > 0
      ? await db.returnRecordItem.findMany({
          where: {
            catalogItemId,
            returnRecord: {
              companyId,
              operationId: { in: reservationOperationIds },
            },
          },
          select: {
            returnedOkQuantity: true,
            damagedQuantity: true,
            lostQuantity: true,
            returnRecord: { select: { operationId: true } },
          },
        })
      : [];

  const resolvedByOperation = new Map<string, number>();
  for (const row of returnRows) {
    const operationId = row.returnRecord.operationId;
    resolvedByOperation.set(
      operationId,
      (resolvedByOperation.get(operationId) ?? 0) +
        toNumber(row.returnedOkQuantity) +
        toNumber(row.damagedQuantity) +
        toNumber(row.lostQuantity)
    );
  }

  const reserved = reservations.reduce((sum, reservation) => {
    const allocated = operationStates.get(reservation.operationId);
    const physicallyAllocated = allocated
      ? Math.max(allocated.PREPARED + allocated.DELIVERED, 0)
      : 0;

    return (
      sum +
      Math.max(
        toNumber(reservation.quantity) -
          physicallyAllocated -
          (resolvedByOperation.get(reservation.operationId) ?? 0),
        0
      )
    );
  }, 0);

  const serviceable = states.WAREHOUSE;
  const available = Math.max(serviceable - reserved, 0);

  return {
    item,
    states,
    reserved,
    serviceable,
    available,
    movements: movements.map((movement) => ({
      ...movement,
      quantity: toNumber(movement.quantity),
    })),
  };
}

export async function getOperationReturnableLifecycle(
  companyId: string,
  operationId: string,
  db: Db = prisma
) {
  const operation = await db.operation.findFirst({
    where: { id: operationId, companyId },
    select: {
      id: true,
      name: true,
      status: true,
      confirmedAt: true,
    },
  });

  if (!operation) throw new Error("La operación no existe.");

  const reservations = await db.productReservation.findMany({
    where: {
      companyId,
      operationId,
      catalogItem: { operationalType: "RETURNABLE" },
    },
    include: {
      catalogItem: {
        select: { id: true, name: true, sku: true, unit: true },
      },
    },
  });

  const products = [];

  for (const reservation of reservations) {
    const [operationStates, global] = await Promise.all([
      getOperationReturnableStateQuantities(
        db,
        companyId,
        operationId,
        reservation.catalogItemId
      ),
      getReturnableInventoryItem(companyId, reservation.catalogItemId, db),
    ]);

    products.push({
      catalogItemId: reservation.catalogItemId,
      name: reservation.catalogItem.name,
      sku: reservation.catalogItem.sku,
      unit: reservation.catalogItem.unit,
      reservationStatus: reservation.status,
      reservedQuantity: toNumber(reservation.quantity),
      operationStates,
      globalStates: global.states,
    });
  }

  return { operation, products };
}
