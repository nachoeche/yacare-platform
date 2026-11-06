import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  applyReturnableStockDelta,
  registerReturnablePurchase,
} from "@/modules/returnable-inventory/service";

export async function updateStockManagementItem(
  companyId: string,
  itemId: string,
  input: {
    cost?: number | null;
    price?: number | null;
    minStock?: number | null;
  }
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
    },
  });

  if (!item) {
    throw new Error("Stock item not found");
  }

  return prisma.catalogItem.update({
    where: {
      id: itemId,
      companyId,
    },
    data: {
      ...(input.cost !== undefined
        ? { cost: input.cost }
        : {}),
      ...(input.price !== undefined
        ? { price: input.price }
        : {}),
      ...(input.minStock !== undefined
        ? { minStock: input.minStock }
        : {}),
    },
  });
}

export async function adjustStockToTarget(
  companyId: string,
  itemId: string,
  targetStock: number,
  note?: string
) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.catalogItem.findFirst({
      where: {
        id: itemId,
        companyId,
        type: "PRODUCT",
        trackStock: true,
      },
      select: {
        id: true,
        operationalType: true,
      },
    });

    if (!item) {
      throw new Error("Stock item not found");
    }

    const result = await tx.stockMovement.aggregate({
      where: {
        companyId,
        catalogItemId: itemId,
      },
      _sum: {
        quantity: true,
      },
    });

    const previousStock = Number(
      result._sum.quantity ?? 0
    );

    const difference = targetStock - previousStock;

    if (difference === 0) {
      return {
        previousStock,
        currentStock: targetStock,
        difference: 0,
        movementId: null,
      };
    }

    if (item.operationalType === "RETURNABLE") {
      await applyReturnableStockDelta(
        tx,
        companyId,
        itemId,
        difference,
        note?.trim() ||
          `Ajuste manual de stock: ${previousStock} -> ${targetStock}`
      );
    }

    const movement = await tx.stockMovement.create({
      data: {
        companyId,
        catalogItemId: itemId,
        type: "ADJUSTMENT",
        quantity: difference,
        note:
          note?.trim() ||
          `Ajuste manual de stock: ${previousStock} -> ${targetStock}`,
      },
    });

    return {
      previousStock,
      currentStock: targetStock,
      difference,
      movementId: movement.id,
    };
  });
}

export async function registerStockMovementInTransaction(
  tx: Prisma.TransactionClient,
  companyId: string,
  itemId: string,
  input: {
    type: "IN" | "OUT" | "ADJUSTMENT";
    quantity: number;
    note?: string;
  }
) {
  const item = await tx.catalogItem.findFirst({
    where: {
      id: itemId,
      companyId,
      type: "PRODUCT",
      trackStock: true,
    },
    select: {
      id: true,
      operationalType: true,
    },
  });

  if (!item) {
    throw new Error("Stock item not found");
  }

  let signedQuantity = input.quantity;

  if (input.type === "IN") signedQuantity = Math.abs(input.quantity);
  if (input.type === "OUT") signedQuantity = -Math.abs(input.quantity);
  if (signedQuantity === 0) throw new Error("Movement quantity cannot be zero");

  const note = input.note?.trim() || null;

  if (item.operationalType === "RETURNABLE") {
    if (input.type === "IN") {
      await registerReturnablePurchase(
        tx,
        companyId,
        itemId,
        Math.abs(input.quantity),
        note ?? undefined
      );
    } else {
      await applyReturnableStockDelta(
        tx,
        companyId,
        itemId,
        signedQuantity,
        note ?? undefined
      );
    }
  }

  return tx.stockMovement.create({
    data: {
      companyId,
      catalogItemId: itemId,
      type: input.type,
      quantity: signedQuantity,
      note,
    },
  });
}

export async function registerStockMovement(
  companyId: string,
  itemId: string,
  input: {
    type: "IN" | "OUT" | "ADJUSTMENT";
    quantity: number;
    note?: string;
  }
) {
  return prisma.$transaction((tx) =>
    registerStockMovementInTransaction(tx, companyId, itemId, input)
  );
}

