import { prisma } from "@/lib/prisma";

export async function getQuotes(
  companyId: string
) {
  return prisma.quote.findMany({
    where: {
      companyId,
    },

    include: {
      client: {
        select: {
          id: true,
          name: true,
          legalName: true,
          email: true,
        },
      },

      _count: {
        select: {
          groups: true,
          items: true,
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function getQuoteById(
  companyId: string,
  quoteId: string
) {
  return prisma.quote.findFirst({
    where: {
      id: quoteId,
      companyId,
    },

    include: {
      client: {
        select: {
          id: true,
          name: true,
          legalName: true,
          taxId: true,
          email: true,
          phone: true,
          address: true,
          city: true,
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

export async function getQuoteBuilderOptions(
  companyId: string
) {
  const [
    clients,
    catalogItems,
    resources,
    packs,
    priceLists,
  ] = await Promise.all([
    prisma.client.findMany({
      where: {
        companyId,
        isActive: true,
      },

      select: {
        id: true,
        name: true,
        legalName: true,
        taxId: true,
        email: true,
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

      select: {
        id: true,
        name: true,
        description: true,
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
        description: true,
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
    prisma.priceList.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true, currency: true, isDefault: true },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    }),
  ]);

  return {
    clients,
    catalogItems,
    resources,
    packs,
    priceLists,
  };
}