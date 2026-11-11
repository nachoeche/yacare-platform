import { prisma } from "@/lib/prisma";
import type { getPacks } from "@/modules/packs/queries";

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

/**
 * Compute totals for an entire tenant-scoped pack list without issuing queries
 * per pack or per child-pack. The caller must load packs using getPacks(companyId).
 * Pure in-memory calculation; missing children and cycles fail closed.
 */
export function calculateLoadedPackTotals(
  packs: Awaited<ReturnType<typeof getPacks>>,
): Map<string, PackTotals> {
  const byId = new Map(packs.map((pack) => [pack.id, pack]));
  const memo = new Map<string, PackTotals>();

  function visit(id: string, inPath: Set<string>): PackTotals {
    if (inPath.has(id)) {
      throw new Error("Se detectó una referencia circular entre packs.");
    }
    const saved = memo.get(id);
    if (saved) return saved;
    const pack = byId.get(id);
    if (!pack) throw new Error("Pack no encontrado.");

    const nextPath = new Set(inPath);
    nextPath.add(id);
    let cost = 0;
    let price = 0;

    for (const item of pack.catalogItems) {
      const quantity = Number(item.quantity);
      cost += Number(item.catalogItem.cost ?? 0) * quantity;
      price += Number(item.catalogItem.price ?? 0) * quantity;
    }
    for (const item of pack.resources) {
      const quantity = Number(item.quantity);
      cost += Number(item.resource.cost ?? 0) * quantity;
      price += Number(item.resource.price ?? 0) * quantity;
    }
    for (const relation of pack.childPacks) {
      const child = visit(relation.childPackId, nextPath);
      const quantity = Number(relation.quantity);
      cost += child.cost * quantity;
      price += child.price * quantity;
    }

    const profit = price - cost;
    const result: PackTotals = {
      cost,
      price,
      profit,
      marginPercentage: price > 0 ? (profit / price) * 100 : 0,
    };
    memo.set(id, result);
    return result;
  }

  for (const pack of packs) visit(pack.id, new Set());
  return memo;
}
