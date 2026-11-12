import { prisma } from "@/lib/prisma";
import { pageQuery } from "@/lib/server-pagination";

export type StockManagementStatus =
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "SHORTAGE";

export async function getStockManagementItems(
  companyId: string,
  page?: number,
  q = "",
  category = "",
  operational = ""
) {
  const items = await prisma.catalogItem.findMany({
    where: {
      companyId,
      type: "PRODUCT",
      trackStock: true,
      ...(q ? { OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { sku: { contains: q, mode: "insensitive" as const } },
        { category: { name: { contains: q, mode: "insensitive" as const } } },
      ] } : {}),
      ...(category ? { categoryId: category } : {}),
      ...(operational ? { operationalType: operational as import("@/generated/prisma/client").CatalogOperationalType } : {}),
    },
    include: {
      category: true,
    },
    orderBy: [
      { isActive: "desc" },
      { name: "asc" },
      { id: "asc" },
    ],
    ...(page ? pageQuery(page) : {}),
  });

  if (items.length === 0) {
    return [];
  }

  const itemIds = items.map((item) => item.id);

  const [movementTotals, reservations, returnableBalances] = await Promise.all([
    prisma.stockMovement.groupBy({
      by: ["catalogItemId"],
      where: {
        companyId,
        catalogItemId: {
          in: itemIds,
        },
      },
      _sum: {
        quantity: true,
      },
    }),

    prisma.productReservation.findMany({
      where: {
        companyId,
        catalogItemId: {
          in: itemIds,
        },
        status: "RESERVED",
      },
      select: {
        operationId: true,
        catalogItemId: true,
        quantity: true,
      },
    }),

    prisma.returnableInventoryBalance.findMany({
      where: {
        companyId,
        catalogItemId: { in: itemIds },
      },
      select: {
        catalogItemId: true,
        state: true,
        quantity: true,
      },
    }),
  ]);

  const reservationOperationIds =
    Array.from(
      new Set(
        reservations.map(
          (reservation) => reservation.operationId
        )
      )
    );

  const returnableOperationMovements =
    reservationOperationIds.length > 0
      ? await prisma.returnableInventoryMovement.findMany({
          where: {
            companyId,
            catalogItemId: { in: itemIds },
            operationId: { in: reservationOperationIds },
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

  const physicalByItem = new Map<string, number>();

  for (const movement of movementTotals) {
    physicalByItem.set(
      movement.catalogItemId,
      Number(movement._sum.quantity ?? 0)
    );
  }

  const returnableOperationStateMap =
    new Map<string, Record<string, number>>();

  for (const movement of returnableOperationMovements) {
    if (!movement.operationId) continue;

    const key =
      `${movement.operationId}:${movement.catalogItemId}`;
    const states =
      returnableOperationStateMap.get(key) ?? {};
    const quantity = Number(movement.quantity);

    if (movement.fromState) {
      states[movement.fromState] =
        (states[movement.fromState] ?? 0) - quantity;
    }

    if (movement.toState) {
      states[movement.toState] =
        (states[movement.toState] ?? 0) + quantity;
    }

    returnableOperationStateMap.set(key, states);
  }

  const reservedByItem = new Map<string, number>();

  for (const reservation of reservations) {
    const states =
      returnableOperationStateMap.get(
        `${reservation.operationId}:${reservation.catalogItemId}`
      ) ?? {};

    const allocated =
      Math.max(
        (states.PREPARED ?? 0) +
          (states.DELIVERED ?? 0),
        0
      );

    const item = items.find(
      (candidate) =>
        candidate.id === reservation.catalogItemId
    );

    const quantity =
      item?.operationalType === "RETURNABLE"
        ? Math.max(
            Number(reservation.quantity) - allocated,
            0
          )
        : Number(reservation.quantity);

    const current =
      reservedByItem.get(reservation.catalogItemId) ?? 0;

    reservedByItem.set(
      reservation.catalogItemId,
      current + quantity
    );
  }

  const returnableByItem = new Map<
    string,
    Record<string, number>
  >();

  for (const balance of returnableBalances) {
    const current = returnableByItem.get(balance.catalogItemId) ?? {};
    current[balance.state] = Number(balance.quantity);
    returnableByItem.set(balance.catalogItemId, current);
  }

  return items.map((item) => {
    const physicalStock = physicalByItem.get(item.id) ?? 0;
    const reserved = reservedByItem.get(item.id) ?? 0;
    const returnableStates = item.operationalType === "RETURNABLE"
      ? {
          warehouse: returnableByItem.get(item.id)?.WAREHOUSE ?? 0,
          prepared: returnableByItem.get(item.id)?.PREPARED ?? 0,
          delivered: returnableByItem.get(item.id)?.DELIVERED ?? 0,
          returned: returnableByItem.get(item.id)?.RETURNED ?? 0,
          damaged: returnableByItem.get(item.id)?.DAMAGED ?? 0,
          inRepair: returnableByItem.get(item.id)?.IN_REPAIR ?? 0,
          lost: returnableByItem.get(item.id)?.LOST ?? 0,
          writtenOff: returnableByItem.get(item.id)?.WRITTEN_OFF ?? 0,
        }
      : null;

    const serviceableStock = returnableStates
      ? returnableStates.warehouse
      : physicalStock;

    const available = serviceableStock - reserved;
    const minStock =
      item.minStock === null ? null : Number(item.minStock);

    let status: StockManagementStatus;

    if (available < 0) {
      status = "SHORTAGE";
    } else if (available === 0) {
      status = "OUT_OF_STOCK";
    } else if (
      minStock !== null &&
      available <= minStock
    ) {
      status = "LOW_STOCK";
    } else {
      status = "IN_STOCK";
    }

    return {
      id: item.id,
      name: item.name,
      description: item.description,
      sku: item.sku,
      unit: item.unit,
      cost: item.cost === null ? null : Number(item.cost),
      price: item.price === null ? null : Number(item.price),
      minStock,
      operationalType: item.operationalType,
      isActive: item.isActive,
      category: item.category
        ? {
            id: item.category.id,
            name: item.category.name,
            slug: item.category.slug,
          }
        : null,
      physicalStock,
      serviceableStock,
      returnableStates,
      reserved,
      available,
      missing: available < 0 ? Math.abs(available) : 0,
      status,
    };
  });
}

export async function getStockItemMovements(
  companyId: string,
  itemId: string,
  limit = 50
) {
  const item = await prisma.catalogItem.findFirst({
    where: {
      id: itemId,
      companyId,
      type: "PRODUCT",
      trackStock: true,
    },
    select: {
      id: true,
      name: true,
      unit: true,
    },
  });

  if (!item) {
    throw new Error("Stock item not found");
  }

  const movements = await prisma.stockMovement.findMany({
    where: {
      companyId,
      catalogItemId: itemId,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: Math.min(Math.max(limit, 1), 200),
  });

  return {
    item,
    movements: movements.map((movement) => ({
      id: movement.id,
      type: movement.type,
      quantity: Number(movement.quantity),
      note: movement.note,
      createdAt: movement.createdAt,
    })),
  };
}
