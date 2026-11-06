import { Prisma, ReturnInventorySource } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { applyReturnableStockAction } from "@/modules/returnable-inventory/service";

type Db = Prisma.TransactionClient | typeof prisma;
const EPSILON = 0.000001;

function toNumber(value: Prisma.Decimal | number | null | undefined) {
  return Number(value ?? 0);
}

async function operationDeliveredRows(db: Db, companyId: string, operationId?: string) {
  return db.deliveryNoteItem.findMany({
    where: {
      operationalTypeSnapshot: "RETURNABLE",
      deliveryNote: {
        companyId,
        status: "DELIVERED",
        ...(operationId ? { operationId } : {}),
      },
    },
    select: {
      catalogItemId: true,
      nameSnapshot: true,
      unitSnapshot: true,
      ownedDeliveredQuantity: true,
      externalDeliveredQuantity: true,
      deliveryNote: {
        select: {
          operationId: true,
          operation: {
            select: {
              id: true,
              name: true,
              status: true,
              startsAt: true,
              endsAt: true,
              client: { select: { name: true } },
            },
          },
        },
      },
    },
  });
}

async function returnedRows(db: Db, companyId: string, operationId?: string) {
  return db.returnRecordItem.findMany({
    where: {
      returnRecord: {
        companyId,
        ...(operationId ? { operationId } : {}),
      },
    },
    select: {
      catalogItemId: true,
      source: true,
      returnedOkQuantity: true,
      damagedQuantity: true,
      lostQuantity: true,
      returnRecord: { select: { operationId: true } },
    },
  });
}

export async function getReturnOverview(companyId: string, db: Db = prisma) {
  const [delivered, returned, records, balances] = await Promise.all([
    operationDeliveredRows(db, companyId),
    returnedRows(db, companyId),
    db.returnRecord.findMany({
      where: { companyId },
      include: { operation: { select: { id: true, name: true } }, items: true },
      orderBy: [{ returnedAt: "desc" }, { createdAt: "desc" }],
      take: 100,
    }),
    db.returnableInventoryBalance.findMany({
      where: {
        companyId,
        state: { in: ["DAMAGED", "IN_REPAIR", "LOST"] },
        quantity: { gt: 0 },
      },
      include: { catalogItem: { select: { id: true, name: true, unit: true } } },
      orderBy: [{ state: "asc" }, { catalogItem: { name: "asc" } }],
    }),
  ]);

  type Bucket = {
    operation: (typeof delivered)[number]["deliveryNote"]["operation"];
    products: Map<string, {
      catalogItemId: string;
      name: string;
      unit: string | null;
      ownedDelivered: number;
      externalDelivered: number;
      ownedResolved: number;
      externalResolved: number;
    }>;
  };

  const operations = new Map<string, Bucket>();
  for (const row of delivered) {
    if (!row.catalogItemId) continue;
    const operation = row.deliveryNote.operation;
    const bucket = operations.get(operation.id) ?? { operation, products: new Map() };
    const product = bucket.products.get(row.catalogItemId) ?? {
      catalogItemId: row.catalogItemId,
      name: row.nameSnapshot,
      unit: row.unitSnapshot,
      ownedDelivered: 0,
      externalDelivered: 0,
      ownedResolved: 0,
      externalResolved: 0,
    };
    product.ownedDelivered += toNumber(row.ownedDeliveredQuantity);
    product.externalDelivered += toNumber(row.externalDeliveredQuantity);
    bucket.products.set(row.catalogItemId, product);
    operations.set(operation.id, bucket);
  }

  for (const row of returned) {
    const bucket = operations.get(row.returnRecord.operationId);
    if (!bucket) continue;
    const product = bucket.products.get(row.catalogItemId);
    if (!product) continue;
    const resolved = toNumber(row.returnedOkQuantity) + toNumber(row.damagedQuantity) + toNumber(row.lostQuantity);
    if (row.source === "OWNED") product.ownedResolved += resolved;
    else product.externalResolved += resolved;
  }

  const operationList = Array.from(operations.values()).map((bucket) => {
    const products = Array.from(bucket.products.values()).map((product) => {
      const ownedPending = Math.max(0, product.ownedDelivered - product.ownedResolved);
      const externalPending = Math.max(0, product.externalDelivered - product.externalResolved);
      return { ...product, ownedPending, externalPending, pending: ownedPending + externalPending };
    });
    return {
      ...bucket.operation,
      products,
      pending: products.reduce((sum, product) => sum + product.pending, 0),
    };
  }).filter((operation) => operation.products.some((product) => product.ownedDelivered + product.externalDelivered > EPSILON));

  return {
    operations: operationList,
    records: records.map((record) => ({
      ...record,
      items: record.items.map((item) => ({
        ...item,
        returnedOkQuantity: toNumber(item.returnedOkQuantity),
        damagedQuantity: toNumber(item.damagedQuantity),
        lostQuantity: toNumber(item.lostQuantity),
      })),
    })),
    inventory: balances.map((row) => ({
      catalogItemId: row.catalogItemId,
      name: row.catalogItem.name,
      unit: row.catalogItem.unit,
      state: row.state,
      quantity: toNumber(row.quantity),
    })),
  };
}

async function changeBalance(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string,
  state: "WAREHOUSE" | "DELIVERED" | "RETURNED" | "DAMAGED" | "LOST",
  delta: number
) {
  if (Math.abs(delta) <= EPSILON) return;
  const row = await tx.returnableInventoryBalance.findUnique({
    where: { catalogItemId_state: { catalogItemId, state } },
  });
  if (row && row.companyId !== companyId) throw new Error("El inventario físico no pertenece a la empresa activa.");
  const next = toNumber(row?.quantity) + delta;
  if (next < -EPSILON) throw new Error(`No hay cantidad suficiente en ${state}.`);
  await tx.returnableInventoryBalance.upsert({
    where: { catalogItemId_state: { catalogItemId, state } },
    create: { companyId, catalogItemId, state, quantity: Math.max(0, next) },
    update: { quantity: Math.max(0, next) },
  });
}

async function movement(input: {
  tx: Prisma.TransactionClient;
  companyId: string;
  operationId: string;
  catalogItemId: string;
  type: "RETURN" | "DAMAGED_RETURN" | "LOSS" | "ADJUSTMENT";
  quantity: number;
  fromState: "DELIVERED" | "RETURNED";
  toState: "RETURNED" | "WAREHOUSE" | "DAMAGED" | "LOST";
  note: string;
  returnRecordId: string;
}) {
  if (input.quantity <= EPSILON) return;
  await changeBalance(input.tx, input.companyId, input.catalogItemId, input.fromState, -input.quantity);
  await changeBalance(input.tx, input.companyId, input.catalogItemId, input.toState, input.quantity);
  await input.tx.returnableInventoryMovement.create({
    data: {
      companyId: input.companyId,
      operationId: input.operationId,
      catalogItemId: input.catalogItemId,
      type: input.type,
      quantity: input.quantity,
      fromState: input.fromState,
      toState: input.toState,
      note: input.note,
      metadata: { source: "returns", returnRecordId: input.returnRecordId },
    },
  });
}

async function releaseReservationIfResolved(
  tx: Prisma.TransactionClient,
  companyId: string,
  operationId: string,
  catalogItemId: string
) {
  const delivered = await operationDeliveredRows(tx, companyId, operationId);
  const returned = await returnedRows(tx, companyId, operationId);
  let totalDelivered = 0;
  let totalResolved = 0;
  for (const row of delivered) {
    if (row.catalogItemId !== catalogItemId) continue;
    totalDelivered += toNumber(row.ownedDeliveredQuantity) + toNumber(row.externalDeliveredQuantity);
  }
  for (const row of returned) {
    if (row.catalogItemId !== catalogItemId) continue;
    totalResolved += toNumber(row.returnedOkQuantity) + toNumber(row.damagedQuantity) + toNumber(row.lostQuantity);
  }
  if (totalDelivered - totalResolved > EPSILON) return;

  const movementRows = await tx.returnableInventoryMovement.findMany({
    where: { companyId, operationId, catalogItemId },
    select: { quantity: true, fromState: true, toState: true },
  });
  let prepared = 0;
  let physicallyDelivered = 0;
  for (const row of movementRows) {
    const quantity = toNumber(row.quantity);
    if (row.fromState === "PREPARED") prepared -= quantity;
    if (row.toState === "PREPARED") prepared += quantity;
    if (row.fromState === "DELIVERED") physicallyDelivered -= quantity;
    if (row.toState === "DELIVERED") physicallyDelivered += quantity;
  }
  if (prepared + physicallyDelivered > EPSILON) return;

  await tx.productReservation.updateMany({
    where: { companyId, operationId, catalogItemId, status: "RESERVED" },
    data: { status: "RELEASED", releasedAt: new Date(), consumedAt: null },
  });
}

export async function registerReturn(input: {
  companyId: string;
  operationId: string;
  responsibleName: string;
  returnedAt?: Date;
  notes?: string | null;
  items: Array<{
    catalogItemId: string;
    source: ReturnInventorySource;
    returnedOkQuantity: number;
    damagedQuantity: number;
    lostQuantity: number;
  }>;
}) {
  const responsibleName = input.responsibleName.trim();
  if (!responsibleName) throw new Error("Debe indicar el responsable de la devolución.");
  if (!input.items.length) throw new Error("Debe registrar al menos una línea de devolución.");
  if (input.returnedAt && Number.isNaN(input.returnedAt.getTime())) throw new Error("La fecha de devolución no es válida.");

  return prisma.$transaction(async (tx) => {
    const operation = await tx.operation.findFirst({
      where: { id: input.operationId, companyId: input.companyId },
      select: { id: true, name: true, status: true },
    });
    if (!operation) throw new Error("La Operación no existe o no pertenece a la empresa activa.");
    if (operation.status === "CANCELLED") throw new Error("No se pueden registrar devoluciones sobre una Operación cancelada.");

    const productIds = Array.from(new Set(input.items.map((item) => item.catalogItemId))).sort();
    for (const catalogItemId of productIds) {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`product:${input.companyId}:${catalogItemId}`}, 0))`;
    }

    const overview = await getReturnOverview(input.companyId, tx);
    const currentOperation = overview.operations.find((item) => item.id === input.operationId);
    if (!currentOperation) throw new Error("La Operación no posee entregas retornables confirmadas.");

    const catalogItems = await tx.catalogItem.findMany({
      where: { companyId: input.companyId, id: { in: productIds }, operationalType: "RETURNABLE" },
      select: { id: true, name: true, unit: true },
    });
    const itemMap = new Map(catalogItems.map((item) => [item.id, item]));

    for (const item of input.items) {
      const quantities = [item.returnedOkQuantity, item.damagedQuantity, item.lostQuantity];
      if (quantities.some((value) => !Number.isFinite(value) || value < 0)) throw new Error("Las cantidades deben ser mayores o iguales a cero.");
      const total = quantities.reduce((sum, value) => sum + value, 0);
      if (total <= EPSILON) throw new Error("Cada línea debe registrar al menos una cantidad.");
      const pendingProduct = currentOperation.products.find((product) => product.catalogItemId === item.catalogItemId);
      if (!pendingProduct || !itemMap.has(item.catalogItemId)) throw new Error("Uno de los productos no pertenece a una entrega retornable válida.");
      const pending = item.source === "OWNED" ? pendingProduct.ownedPending : pendingProduct.externalPending;
      if (total > pending + EPSILON) throw new Error(`La devolución de ${pendingProduct.name} supera la cantidad pendiente (${pending}).`);
    }

    const record = await tx.returnRecord.create({
      data: {
        companyId: input.companyId,
        operationId: input.operationId,
        responsibleName,
        returnedAt: input.returnedAt ?? new Date(),
        notes: input.notes?.trim() || null,
      },
    });

    for (const item of input.items) {
      const catalog = itemMap.get(item.catalogItemId)!;
      await tx.returnRecordItem.create({
        data: {
          returnRecordId: record.id,
          catalogItemId: item.catalogItemId,
          source: item.source,
          nameSnapshot: catalog.name,
          unitSnapshot: catalog.unit,
          returnedOkQuantity: item.returnedOkQuantity,
          damagedQuantity: item.damagedQuantity,
          lostQuantity: item.lostQuantity,
        },
      });

      if (item.source === "OWNED") {
        if (item.returnedOkQuantity > EPSILON) {
          await movement({ tx, companyId: input.companyId, operationId: input.operationId, catalogItemId: item.catalogItemId, type: "RETURN", quantity: item.returnedOkQuantity, fromState: "DELIVERED", toState: "RETURNED", note: "Devolución OK pendiente de reingreso", returnRecordId: record.id });
          await movement({ tx, companyId: input.companyId, operationId: input.operationId, catalogItemId: item.catalogItemId, type: "ADJUSTMENT", quantity: item.returnedOkQuantity, fromState: "RETURNED", toState: "WAREHOUSE", note: "Devolución OK reingresada al depósito", returnRecordId: record.id });
        }
        if (item.damagedQuantity > EPSILON) {
          await movement({ tx, companyId: input.companyId, operationId: input.operationId, catalogItemId: item.catalogItemId, type: "DAMAGED_RETURN", quantity: item.damagedQuantity, fromState: "DELIVERED", toState: "DAMAGED", note: "Devolución con daño", returnRecordId: record.id });
        }
        if (item.lostQuantity > EPSILON) {
          await movement({ tx, companyId: input.companyId, operationId: input.operationId, catalogItemId: item.catalogItemId, type: "LOSS", quantity: item.lostQuantity, fromState: "DELIVERED", toState: "LOST", note: "Pérdida registrada al cerrar devolución", returnRecordId: record.id });
        }
      }
    }

    for (const catalogItemId of productIds) {
      await releaseReservationIfResolved(tx, input.companyId, input.operationId, catalogItemId);
    }

    return tx.returnRecord.findUnique({ where: { id: record.id }, include: { items: true } });
  });
}

export async function applyReturnInventoryAction(input: {
  companyId: string;
  catalogItemId: string;
  action: "REPAIR_START" | "REPAIR_COMPLETE" | "WRITE_OFF_LOST";
  quantity: number;
  note?: string;
}) {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) throw new Error("La cantidad debe ser mayor a cero.");
  if (input.action === "REPAIR_START") {
    return applyReturnableStockAction({ companyId: input.companyId, catalogItemId: input.catalogItemId, action: "REPAIR_START", quantity: input.quantity, note: input.note });
  }
  if (input.action === "REPAIR_COMPLETE") {
    return applyReturnableStockAction({ companyId: input.companyId, catalogItemId: input.catalogItemId, action: "REPAIR_COMPLETE", quantity: input.quantity, note: input.note });
  }
  return applyReturnableStockAction({ companyId: input.companyId, catalogItemId: input.catalogItemId, action: "WRITE_OFF", quantity: input.quantity, sourceState: "LOST", note: input.note ?? "Baja por pérdida confirmada" });
}
