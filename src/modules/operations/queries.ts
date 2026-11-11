import { prisma } from "@/lib/prisma";

export async function getOperations(
  companyId: string
) {
  return prisma.operation.findMany({
    where: {
      companyId,
    },

    include: {
      client: true,

      quote: {
        select: {
          id: true,
          title: true,
          status: true,
        },
      },

      _count: {
        select: {
          groups: true,
          items: true,
        },
      },
    },

    orderBy: [
      {
        startsAt: "asc",
      },
      {
        createdAt: "desc",
      },
    ],
  });
}

export async function getOperationById(
  companyId: string,
  operationId: string
) {
  return prisma.operation.findFirst({
    where: {
      id: operationId,
      companyId,
    },

    include: {
      client: true,

      quote: {
        select: {
          id: true,
          title: true,
          status: true,
          currency: true,
          finalPrice: true,
        },
      },

      groups: {
        orderBy: {
          position: "asc",
        },
      },

      items: {
        orderBy: {
          position: "asc",
        },
      },
    },
  });
}

export async function getOperationBuilderOptions(
  companyId: string
) {
  const [
    clients,
    catalogItems,
    resources,
    packs,
    acceptedQuotes,
  ] = await Promise.all([
    prisma.client.findMany({
      where: {
        companyId,
        isActive: true,
      },

      orderBy: {
        name: "asc",
      },
    }),

    prisma.catalogItem.findMany({
      where: {
        companyId,
        isActive: true,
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

      orderBy: {
        name: "asc",
      },
    }),

    prisma.pack.findMany({
      where: {
        companyId,
        isActive: true,
      },

      orderBy: {
        name: "asc",
      },
    }),

    prisma.quote.findMany({
      where: {
        companyId,
        status: "ACCEPTED",
      },

      include: {
        client: true,
      },

      orderBy: {
        createdAt: "desc",
      },
    }),
  ]);

  return {
    clients,
    catalogItems,
    resources,
    packs,
    acceptedQuotes,
  };
}

/** Options consumed by the operations LIST create dialog only.
 * Avoid eagerly fetching catalog, resources, and packs used by the detail builder.
 */
export async function getOperationListOptions(companyId: string) {
  const [clients, acceptedQuotes] = await Promise.all([
    prisma.client.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.quote.findMany({
      where: { companyId, status: "ACCEPTED" },
      select: {
        id: true,
        title: true,
        client: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { clients, acceptedQuotes };
}
