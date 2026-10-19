import { prisma } from "@/lib/prisma";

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

export async function registerStockMovement(
  companyId: string,
  itemId: string,
  input: {
    type: "IN" | "OUT" | "ADJUSTMENT";
    quantity: number;
    note?: string;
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

  let signedQuantity = input.quantity;

  if (input.type === "IN") {
    signedQuantity = Math.abs(input.quantity);
  }

  if (input.type === "OUT") {
    signedQuantity = -Math.abs(input.quantity);
  }

  if (signedQuantity === 0) {
    throw new Error("Movement quantity cannot be zero");
  }

  return prisma.stockMovement.create({
    data: {
      companyId,
      catalogItemId: itemId,
      type: input.type,
      quantity: signedQuantity,
      note: input.note?.trim() || null,
    },
  });
}
