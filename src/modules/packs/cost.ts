import { prisma } from "@/lib/prisma";

export type PackTotals = {
  cost: number;
  price: number;
  profit: number;
  marginPercentage: number;
};

export async function calculatePackTotals(
  companyId: string,
  packId: string
): Promise<PackTotals> {
  const totals =
    await calculatePackTotalsRecursive(
      companyId,
      packId,
      new Set<string>()
    );

  const profit =
    totals.price -
    totals.cost;

  const marginPercentage =
    totals.price > 0
      ? (profit / totals.price) *
        100
      : 0;

  return {
    cost: totals.cost,
    price: totals.price,
    profit,
    marginPercentage,
  };
}

async function calculatePackTotalsRecursive(
  companyId: string,
  packId: string,
  visited: Set<string>
): Promise<{
  cost: number;
  price: number;
}> {
  if (visited.has(packId)) {
    throw new Error(
      "Se detectó una referencia circular entre packs."
    );
  }

  visited.add(packId);

  const pack =
    await prisma.pack.findFirst({
      where: {
        id: packId,
        companyId,
      },

      include: {
        catalogItems: {
          include: {
            catalogItem: {
              select: {
                cost: true,
                price: true,
              },
            },
          },
        },

        resources: {
          include: {
            resource: {
              select: {
                cost: true,
                price: true,
              },
            },
          },
        },

        childPacks: {
          select: {
            childPackId: true,
            quantity: true,
          },
        },
      },
    });

  if (!pack) {
    throw new Error(
      "Pack no encontrado."
    );
  }

  let totalCost = 0;
  let totalPrice = 0;

  for (
    const item of
      pack.catalogItems
  ) {
    const quantity =
      Number(item.quantity);

    const cost =
      Number(
        item.catalogItem.cost ??
          0
      );

    const price =
      Number(
        item.catalogItem.price ??
          0
      );

    totalCost +=
      cost * quantity;

    totalPrice +=
      price * quantity;
  }

  for (
    const item of
      pack.resources
  ) {
    const quantity =
      Number(item.quantity);

    const cost =
      Number(
        item.resource.cost ??
          0
      );

    const price =
      Number(
        item.resource.price ??
          0
      );

    totalCost +=
      cost * quantity;

    totalPrice +=
      price * quantity;
  }

  for (
    const relation of
      pack.childPacks
  ) {
    const childTotals =
      await calculatePackTotalsRecursive(
        companyId,
        relation.childPackId,
        new Set(visited)
      );

    const quantity =
      Number(
        relation.quantity
      );

    totalCost +=
      childTotals.cost *
      quantity;

    totalPrice +=
      childTotals.price *
      quantity;
  }

  return {
    cost: totalCost,
    price: totalPrice,
  };
}

export async function calculatePackCost(
  companyId: string,
  packId: string
) {
  const totals =
    await calculatePackTotals(
      companyId,
      packId
    );

  return totals.cost;
}

export async function calculatePackPrice(
  companyId: string,
  packId: string
) {
  const totals =
    await calculatePackTotals(
      companyId,
      packId
    );

  return totals.price;
}