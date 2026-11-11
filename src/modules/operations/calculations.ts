import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type OperationRequirement = {
  type:
    | "PRODUCT"
    | "SERVICE"
    | "RESOURCE";

  sourceCatalogItemId:
    | string
    | null;

  sourceResourceId:
    | string
    | null;

  operationalTypeSnapshot:
    | "CONSUMABLE"
    | "RETURNABLE"
    | "NON_STOCK"
    | null;

  name: string;

  description:
    | string
    | null;

  unit:
    | string
    | null;

  quantity: number;

  estimatedCost: number;
};

export type OperationRequirementsSummary = {
  products: OperationRequirement[];
  services: OperationRequirement[];
  resources: OperationRequirement[];

  estimatedCost: number;
};

export async function calculateOperationRequirements(
  companyId: string,
  operationId: string,
  tx?: Prisma.TransactionClient
): Promise<OperationRequirementsSummary> {
  const db = tx ?? prisma;

  const operation =
    await db.operation.findFirst({
      where: {
        id: operationId,
        companyId,
      },

      include: {
        groups: true,
        items: true,
      },
    });

  if (!operation) {
    throw new Error(
      "La operación no existe o no pertenece a la empresa activa."
    );
  }

  return calculateLoadedOperationRequirements(operation);
}

// Pure calculation reused by list endpoints that already loaded groups/items.
// Keeps the same multiplier, grouping and cycle-detection logic as the
// single-operation path, without additional database round trips.
export function calculateLoadedOperationRequirements(operation: {
  groups: Array<{ id: string; quantity: Prisma.Decimal; parentGroupId: string | null }>;
  items: Array<{
    groupId: string | null;
    quantity: Prisma.Decimal;
    unitCost: Prisma.Decimal;
    type: "PRODUCT" | "SERVICE" | "RESOURCE";
    sourceCatalogItemId: string | null;
    sourceResourceId: string | null;
    operationalTypeSnapshot: "CONSUMABLE" | "RETURNABLE" | "NON_STOCK" | null;
    name: string;
    description: string | null;
    unit: string | null;
  }>;
}): OperationRequirementsSummary {
  const groupMap =
    new Map(
      operation.groups.map(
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
    path = new Set<string>()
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

    if (path.has(groupId)) {
      throw new Error(
        "Se detectó una referencia circular en la estructura de la operación."
      );
    }

    const group =
      groupMap.get(groupId);

    if (!group) {
      throw new Error(
        "La operación contiene un grupo inválido."
      );
    }

    const nextPath =
      new Set(path);

    nextPath.add(groupId);

    const ownQuantity =
      Number(group.quantity);

    const parentMultiplier =
      group.parentGroupId
        ? getGroupMultiplier(
            group.parentGroupId,
            nextPath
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

  const requirements =
    new Map<
      string,
      OperationRequirement
    >();

  for (
    const item
    of operation.items
  ) {
    const groupMultiplier =
      item.groupId
        ? getGroupMultiplier(
            item.groupId
          )
        : 1;

    const effectiveQuantity =
      Number(item.quantity) *
      groupMultiplier;

    const estimatedCost =
      effectiveQuantity *
      Number(item.unitCost);

    const key =
      buildRequirementKey({
        type:
          item.type,

        sourceCatalogItemId:
          item.sourceCatalogItemId,

        sourceResourceId:
          item.sourceResourceId,

        operationalTypeSnapshot:
          item.operationalTypeSnapshot,

        name:
          item.name,

        unit:
          item.unit,
      });

    const existing =
      requirements.get(key);

    if (existing) {
      existing.quantity +=
        effectiveQuantity;

      existing.estimatedCost +=
        estimatedCost;

      continue;
    }

    requirements.set(
      key,
      {
        type:
          item.type,

        sourceCatalogItemId:
          item.sourceCatalogItemId,

        sourceResourceId:
          item.sourceResourceId,

        operationalTypeSnapshot:
          item.operationalTypeSnapshot,

        name:
          item.name,

        description:
          item.description,

        unit:
          item.unit,

        quantity:
          effectiveQuantity,

        estimatedCost,
      }
    );
  }

  const values =
    Array.from(
      requirements.values()
    );

  return {
    products:
      values.filter(
        (item) =>
          item.type ===
          "PRODUCT"
      ),

    services:
      values.filter(
        (item) =>
          item.type ===
          "SERVICE"
      ),

    resources:
      values.filter(
        (item) =>
          item.type ===
          "RESOURCE"
      ),

    estimatedCost:
      values.reduce(
        (
          accumulator,
          item
        ) =>
          accumulator +
          item.estimatedCost,
        0
      ),
  };
}

function buildRequirementKey(
  input: {
    type:
      | "PRODUCT"
      | "SERVICE"
      | "RESOURCE";

    sourceCatalogItemId:
      | string
      | null;

    sourceResourceId:
      | string
      | null;

    operationalTypeSnapshot:
      | "CONSUMABLE"
      | "RETURNABLE"
      | "NON_STOCK"
      | null;

    name: string;

    unit:
      | string
      | null;
  }
) {
  if (
    input.sourceCatalogItemId
  ) {
    return [
      input.type,
      "catalog",
      input.sourceCatalogItemId,
      input.operationalTypeSnapshot ?? "NONE",
    ].join(":");
  }

  if (
    input.sourceResourceId
  ) {
    return [
      input.type,
      "resource",
      input.sourceResourceId,
    ].join(":");
  }

  return [
    input.type,
    "snapshot",
    input.name
      .trim()
      .toLowerCase(),
    input.unit
      ?.trim()
      .toLowerCase() ??
      "",
  ].join(":");
}