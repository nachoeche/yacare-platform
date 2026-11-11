import { prisma } from "@/lib/prisma";
import { ensureDefaultCurrencies } from "@/modules/currencies/service";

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
  const existingCodes = await prisma.currency.findMany({
    where: { companyId, code: { in: ["ARS", "USD"] } },
    select: { code: true },
  });
  if (!existingCodes.some(({ code }) => code === "ARS") || !existingCodes.some(({ code }) => code === "USD")) {
    await ensureDefaultCurrencies(companyId);
  }
  const [
    clients,
    catalogItems,
    resources,
    packs,
    priceLists,
    currencies,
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
    prisma.currency.findMany({
      where: { companyId, isActive: true },
      select: { id: true, code: true, name: true, symbol: true, isBase: true },
      orderBy: [{ isBase: "desc" }, { code: "asc" }],
    }),
  ]);

  return {
    clients,
    catalogItems,
    resources,
    packs,
    priceLists,
    currencies,
  };
}
/** Lightweight options needed by the create dialog on the quotes LIST page. */
export async function getQuoteListOptions(companyId: string) {
  const [clients, priceLists, availableCurrencies] = await Promise.all([
    prisma.client.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true, legalName: true, taxId: true, email: true },
      orderBy: { name: "asc" },
    }),
    prisma.priceList.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true, currency: true, isDefault: true },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    }),
    prisma.currency.findMany({
      where: { companyId, isActive: true },
      select: { id: true, code: true, name: true, symbol: true, isBase: true },
      orderBy: [{ isBase: "desc" }, { code: "asc" }],
    }),
  ]);
  let currencies = availableCurrencies;
  // Provision defaults only for new/legacy companies lacking them.
  if (!availableCurrencies.some((c) => c.code === "ARS") || !availableCurrencies.some((c) => c.code === "USD")) {
    await ensureDefaultCurrencies(companyId);
    currencies = await prisma.currency.findMany({
      where: { companyId, isActive: true },
      select: { id: true, code: true, name: true, symbol: true, isBase: true },
      orderBy: [{ isBase: "desc" }, { code: "asc" }],
    });
  }
  return { clients, priceLists, currencies };
}
