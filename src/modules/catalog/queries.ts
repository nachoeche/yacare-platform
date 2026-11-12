import { prisma } from "@/lib/prisma";
import { cache } from "react";

export async function getCatalogItems(companyId: string) {
  const [items, stockTotals] = await Promise.all([
    prisma.catalogItem.findMany({
      where: {
        companyId,
      },
      include: {
        category: true,
        _count: {
          select: {
            stockMovements: true,
            packItems: true,
            quoteItems: true,
            operationItems: true,
            productReservations: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    }),

    prisma.stockMovement.groupBy({
      by: ["catalogItemId"],
      where: {
        companyId,
      },
      _sum: {
        quantity: true,
      },
    }),
  ]);

  const stockByItem = new Map(
    stockTotals.map((stock) => [
      stock.catalogItemId,
      stock._sum.quantity ?? 0,
    ])
  );

  return items.map((item) => ({
    ...item,
    currentStock: stockByItem.get(item.id) ?? 0,
  }));
}

export const getCategories = cache(async (companyId: string) => {
  return prisma.category.findMany({
    where: {
      companyId,
    },
    orderBy: {
      name: "asc",
    },
  });
});