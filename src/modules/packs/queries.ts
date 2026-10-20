import { prisma } from "@/lib/prisma";

export async function getPacks(
  companyId: string
) {
  return prisma.pack.findMany({
    where: {
      companyId,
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

      _count: {
        select: {
          quoteGroups: true,
          parentPacks: true,
          operationGroups: true,
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getPackById(
  companyId: string,
  packId: string
) {
  return prisma.pack.findFirst({
    where: {
      id: packId,
      companyId,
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

      parentPacks: {
        include: {
          parentPack: true,
        },
      },
    },
  });
}

export async function getActivePacks(
  companyId: string,
  excludePackId?: string
) {
  return prisma.pack.findMany({
    where: {
      companyId,
      isActive: true,

      ...(excludePackId
        ? {
            id: {
              not: excludePackId,
            },
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      description: true,
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getPackBuilderOptions(
  companyId: string
) {
  const [
    catalogItems,
    resources,
    packs,
  ] = await Promise.all([
    prisma.catalogItem.findMany({
      where: {
        companyId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        type: true,
        unit: true,
        cost: true,
        price: true,
      },
      orderBy: {
        name: "asc",
      },
    }),

    prisma.resource.findMany({
      where: {
        companyId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        type: true,
        unit: true,
        cost: true,
        price: true,
      },
      orderBy: {
        name: "asc",
      },
    }),

    prisma.pack.findMany({
      where: {
        companyId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        description: true,
      },
      orderBy: {
        name: "asc",
      },
    }),
  ]);

  return {
    catalogItems,
    resources,
    packs,
  };
}
