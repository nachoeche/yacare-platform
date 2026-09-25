import { prisma } from "@/lib/prisma";

export type QuoteTotals = {
  cost: number;

  basePrice: number;

  finalPrice: number;

  profit: number;

  marginPercentage: number;
};

export async function calculateQuoteTotals(
  companyId: string,
  quoteId: string
): Promise<QuoteTotals> {
  const quote =
    await prisma.quote.findFirst({
      where: {
        id: quoteId,
        companyId,
      },

      select: {
        finalPrice: true,

        groups: {
          select: {
            id: true,
            parentGroupId: true,
            quantity: true,
          },
        },

        items: {
          select: {
            groupId: true,
            quantity: true,
            unitCost: true,
            unitPrice: true,
          },
        },
      },
    });

  if (!quote) {
    throw new Error(
      "Presupuesto no encontrado."
    );
  }

  const groupsById =
    new Map(
      quote.groups.map(
        (group) => [
          group.id,
          group,
        ]
      )
    );

  const multiplierCache =
    new Map<string, number>();

  function getGroupMultiplier(
    groupId: string,
    visiting = new Set<string>()
  ): number {
    const cached =
      multiplierCache.get(
        groupId
      );

    if (
      cached !== undefined
    ) {
      return cached;
    }

    if (
      visiting.has(groupId)
    ) {
      throw new Error(
        "Se detectó una referencia circular en los grupos del presupuesto."
      );
    }

    const group =
      groupsById.get(groupId);

    if (!group) {
      return 1;
    }

    const nextVisiting =
      new Set(visiting);

    nextVisiting.add(
      groupId
    );

    const ownQuantity =
      Number(
        group.quantity
      );

    const parentMultiplier =
      group.parentGroupId
        ? getGroupMultiplier(
            group.parentGroupId,
            nextVisiting
          )
        : 1;

    const multiplier =
      ownQuantity *
      parentMultiplier;

    multiplierCache.set(
      groupId,
      multiplier
    );

    return multiplier;
  }

  let cost = 0;
  let basePrice = 0;

  for (
    const item of quote.items
  ) {
    const itemQuantity =
      Number(
        item.quantity
      );

    const groupMultiplier =
      item.groupId
        ? getGroupMultiplier(
            item.groupId
          )
        : 1;

    const effectiveQuantity =
      itemQuantity *
      groupMultiplier;

    cost +=
      Number(item.unitCost) *
      effectiveQuantity;

    basePrice +=
      Number(item.unitPrice) *
      effectiveQuantity;
  }

  const finalPrice =
    quote.finalPrice === null
      ? basePrice
      : Number(
          quote.finalPrice
        );

  const profit =
    finalPrice -
    cost;

  const marginPercentage =
    finalPrice > 0
      ? (profit /
          finalPrice) *
        100
      : 0;

  return {
    cost,
    basePrice,
    finalPrice,
    profit,
    marginPercentage,
  };
}