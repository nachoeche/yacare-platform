import { prisma } from "@/lib/prisma";

import type {
  CreatePackInput,
  PackCatalogItemInput,
  PackChildInput,
  PackResourceInput,
  UpdatePackInput,
} from "./types";

export async function createPack(
  input: CreatePackInput
) {
  const catalogItems =
    normalizeCatalogItems(
      input.catalogItems ?? []
    );

  const resources =
    normalizeResources(
      input.resources ?? []
    );

  const childPacks =
    normalizeChildPacks(
      input.childPacks ?? []
    );

  validateQuantities(
    catalogItems.map(
      (item) => item.quantity
    )
  );

  validateQuantities(
    resources.map(
      (item) => item.quantity
    )
  );

  validateQuantities(
    childPacks.map(
      (item) => item.quantity
    )
  );

  await validateCatalogItems(
    input.companyId,
    catalogItems
  );

  await validateResources(
    input.companyId,
    resources
  );

  await validateChildPacks(
    input.companyId,
    childPacks
  );

  return prisma.$transaction(
    async (tx) => {
      const pack =
        await tx.pack.create({
          data: {
            companyId:
              input.companyId,

            name:
              input.name.trim(),

            description:
              input.description
                ?.trim() ||
              null,

            isActive: true,
          },
        });

      if (
        catalogItems.length > 0
      ) {
        await tx.packCatalogItem.createMany(
          {
            data:
              catalogItems.map(
                (item) => ({
                  packId:
                    pack.id,

                  catalogItemId:
                    item.catalogItemId,

                  quantity:
                    item.quantity,
                })
              ),
          }
        );
      }

      if (
        resources.length > 0
      ) {
        await tx.packResource.createMany(
          {
            data:
              resources.map(
                (item) => ({
                  packId:
                    pack.id,

                  resourceId:
                    item.resourceId,

                  quantity:
                    item.quantity,
                })
              ),
          }
        );
      }

      if (
        childPacks.length > 0
      ) {
        await tx.packPack.createMany(
          {
            data:
              childPacks.map(
                (item) => ({
                  parentPackId:
                    pack.id,

                  childPackId:
                    item.childPackId,

                  quantity:
                    item.quantity,
                })
              ),
          }
        );
      }

      return tx.pack.findUnique({
        where: {
          id: pack.id,
        },

        include: {
          catalogItems: {
            include: {
              catalogItem: true,
            },
          },

          resources: {
            include: {
              resource: true,
            },
          },

          childPacks: {
            include: {
              childPack: true,
            },
          },
        },
      });
    }
  );
}

export async function updatePack(
  input: UpdatePackInput
) {
  const currentPack =
    await prisma.pack.findFirst({
      where: {
        id: input.packId,
        companyId:
          input.companyId,
      },
    });

  if (!currentPack) {
    throw new Error(
      "Pack no encontrado."
    );
  }

  const catalogItems =
    normalizeCatalogItems(
      input.catalogItems ?? []
    );

  const resources =
    normalizeResources(
      input.resources ?? []
    );

  const childPacks =
    normalizeChildPacks(
      input.childPacks ?? []
    );

  validateQuantities(
    catalogItems.map(
      (item) => item.quantity
    )
  );

  validateQuantities(
    resources.map(
      (item) => item.quantity
    )
  );

  validateQuantities(
    childPacks.map(
      (item) => item.quantity
    )
  );

  await validateCatalogItems(
    input.companyId,
    catalogItems
  );

  await validateResources(
    input.companyId,
    resources
  );

  await validateChildPacks(
    input.companyId,
    childPacks
  );

  const createsCycle =
    await wouldCreatePackCycle(
      input.companyId,
      input.packId,
      childPacks.map(
        (item) =>
          item.childPackId
      )
    );

  if (createsCycle) {
    throw new Error(
      "No se puede agregar este pack porque generaría una referencia circular."
    );
  }

  return prisma.$transaction(
    async (tx) => {
      await tx.packCatalogItem.deleteMany(
        {
          where: {
            packId:
              input.packId,
          },
        }
      );

      await tx.packResource.deleteMany(
        {
          where: {
            packId:
              input.packId,
          },
        }
      );

      await tx.packPack.deleteMany({
        where: {
          parentPackId:
            input.packId,
        },
      });

      await tx.pack.update({
        where: {
          id: input.packId,
        },

        data: {
          name:
            input.name.trim(),

          description:
            input.description
              ?.trim() ||
            null,

          isActive:
            input.isActive ??
            currentPack.isActive,
        },
      });

      if (
        catalogItems.length > 0
      ) {
        await tx.packCatalogItem.createMany(
          {
            data:
              catalogItems.map(
                (item) => ({
                  packId:
                    input.packId,

                  catalogItemId:
                    item.catalogItemId,

                  quantity:
                    item.quantity,
                })
              ),
          }
        );
      }

      if (
        resources.length > 0
      ) {
        await tx.packResource.createMany(
          {
            data:
              resources.map(
                (item) => ({
                  packId:
                    input.packId,

                  resourceId:
                    item.resourceId,

                  quantity:
                    item.quantity,
                })
              ),
          }
        );
      }

      if (
        childPacks.length > 0
      ) {
        await tx.packPack.createMany(
          {
            data:
              childPacks.map(
                (item) => ({
                  parentPackId:
                    input.packId,

                  childPackId:
                    item.childPackId,

                  quantity:
                    item.quantity,
                })
              ),
          }
        );
      }

      return tx.pack.findUnique({
        where: {
          id: input.packId,
        },

        include: {
          catalogItems: {
            include: {
              catalogItem: true,
            },
          },

          resources: {
            include: {
              resource: true,
            },
          },

          childPacks: {
            include: {
              childPack: true,
            },
          },
        },
      });
    }
  );
}

export async function togglePackStatus(
  companyId: string,
  packId: string,
  isActive: boolean
) {
  const pack =
    await prisma.pack.findFirst({
      where: {
        id: packId,
        companyId,
      },
    });

  if (!pack) {
    throw new Error(
      "Pack no encontrado."
    );
  }

  return prisma.pack.update({
    where: {
      id: packId,
    },

    data: {
      isActive,
    },
  });
}

/*
|--------------------------------------------------------------------------
| Validaciones
|--------------------------------------------------------------------------
*/

function validateQuantities(
  quantities: number[]
) {
  for (
    const quantity of quantities
  ) {
    if (
      !Number.isFinite(
        quantity
      ) ||
      quantity <= 0
    ) {
      throw new Error(
        "Todas las cantidades deben ser mayores a 0."
      );
    }
  }
}

async function validateCatalogItems(
  companyId: string,
  items: PackCatalogItemInput[]
) {
  if (items.length === 0) {
    return;
  }

  const ids = items.map(
    (item) =>
      item.catalogItemId
  );

  const count =
    await prisma.catalogItem.count(
      {
        where: {
          companyId,

          id: {
            in: ids,
          },
        },
      }
    );

  if (count !== ids.length) {
    throw new Error(
      "Uno o más productos o servicios no pertenecen a la empresa."
    );
  }
}

async function validateResources(
  companyId: string,
  resources: PackResourceInput[]
) {
  if (
    resources.length === 0
  ) {
    return;
  }

  const ids =
    resources.map(
      (resource) =>
        resource.resourceId
    );

  const count =
    await prisma.resource.count(
      {
        where: {
          companyId,

          id: {
            in: ids,
          },
        },
      }
    );

  if (count !== ids.length) {
    throw new Error(
      "Uno o más recursos no pertenecen a la empresa."
    );
  }
}

async function validateChildPacks(
  companyId: string,
  childPacks: PackChildInput[]
) {
  if (
    childPacks.length === 0
  ) {
    return;
  }

  const ids =
    childPacks.map(
      (pack) =>
        pack.childPackId
    );

  const count =
    await prisma.pack.count({
      where: {
        companyId,

        id: {
          in: ids,
        },
      },
    });

  if (count !== ids.length) {
    throw new Error(
      "Uno o más packs no pertenecen a la empresa."
    );
  }
}

/*
|--------------------------------------------------------------------------
| Prevención de ciclos
|--------------------------------------------------------------------------
*/

async function wouldCreatePackCycle(
  companyId: string,
  parentPackId: string,
  childPackIds: string[]
) {
  if (
    childPackIds.includes(
      parentPackId
    )
  ) {
    return true;
  }

  if (
    childPackIds.length === 0
  ) {
    return false;
  }

  const companyPacks =
    await prisma.pack.findMany({
      where: {
        companyId,
      },

      select: {
        id: true,
      },
    });

  const companyPackIds =
    companyPacks.map(
      (pack) => pack.id
    );

  const relations =
    await prisma.packPack.findMany(
      {
        where: {
          parentPackId: {
            in: companyPackIds,
          },
        },

        select: {
          parentPackId: true,
          childPackId: true,
        },
      }
    );

  const graph =
    new Map<
      string,
      string[]
    >();

  for (
    const relation of relations
  ) {
    const children =
      graph.get(
        relation.parentPackId
      ) ?? [];

    children.push(
      relation.childPackId
    );

    graph.set(
      relation.parentPackId,
      children
    );
  }

  for (
    const childPackId of
      childPackIds
  ) {
    if (
      canReachPack(
        graph,
        childPackId,
        parentPackId
      )
    ) {
      return true;
    }
  }

  return false;
}

function canReachPack(
  graph: Map<
    string,
    string[]
  >,
  startId: string,
  targetId: string
) {
  const visited =
    new Set<string>();

  const pending = [
    startId,
  ];

  while (
    pending.length > 0
  ) {
    const current =
      pending.pop();

    if (!current) {
      continue;
    }

    if (
      current === targetId
    ) {
      return true;
    }

    if (
      visited.has(current)
    ) {
      continue;
    }

    visited.add(current);

    const children =
      graph.get(current) ??
      [];

    pending.push(
      ...children
    );
  }

  return false;
}

/*
|--------------------------------------------------------------------------
| Normalización
|--------------------------------------------------------------------------
*/

function normalizeCatalogItems(
  items: PackCatalogItemInput[]
) {
  const map =
    new Map<string, number>();

  for (
    const item of items
  ) {
    map.set(
      item.catalogItemId,
      (
        map.get(
          item.catalogItemId
        ) ?? 0
      ) + item.quantity
    );
  }

  return Array.from(
    map.entries()
  ).map(
    ([
      catalogItemId,
      quantity,
    ]) => ({
      catalogItemId,
      quantity,
    })
  );
}

function normalizeResources(
  resources: PackResourceInput[]
) {
  const map =
    new Map<string, number>();

  for (
    const resource of resources
  ) {
    map.set(
      resource.resourceId,
      (
        map.get(
          resource.resourceId
        ) ?? 0
      ) +
        resource.quantity
    );
  }

  return Array.from(
    map.entries()
  ).map(
    ([
      resourceId,
      quantity,
    ]) => ({
      resourceId,
      quantity,
    })
  );
}

function normalizeChildPacks(
  packs: PackChildInput[]
) {
  const map =
    new Map<string, number>();

  for (
    const pack of packs
  ) {
    map.set(
      pack.childPackId,
      (
        map.get(
          pack.childPackId
        ) ?? 0
      ) +
        pack.quantity
    );
  }

  return Array.from(
    map.entries()
  ).map(
    ([
      childPackId,
      quantity,
    ]) => ({
      childPackId,
      quantity,
    })
  );
}
export async function deletePack(
  companyId: string,
  packId: string
) {
  const pack = await prisma.pack.findFirst({
    where: { id: packId, companyId },
    select: {
      id: true,
      _count: {
        select: {
          quoteGroups: true,
          parentPacks: true,
          operationGroups: true,
        },
      },
    },
  });

  if (!pack) {
    throw new Error("Pack no encontrado.");
  }

  const used = Object.values(pack._count).some((count) => count > 0);

  if (used) {
    throw new Error(
      "No se puede eliminar este pack porque ya fue utilizado por otro pack, un presupuesto o una operación. Podés desactivarlo para conservar el historial."
    );
  }

  return prisma.pack.delete({
    where: { id: packId, companyId },
  });
}
