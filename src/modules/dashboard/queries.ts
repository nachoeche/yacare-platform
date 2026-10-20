import { prisma } from "@/lib/prisma";
import { getStockManagementItems } from "@/modules/stock/queries";

const ACTIVE_OPERATION_STATUSES = [
  "PLANNED",
  "IN_PREPARATION",
  "IN_PROGRESS",
] as const;

function startOfCurrentMonth(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function startOfDay(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function dayKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function dayLabel(date: Date) {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
  })
    .format(date)
    .replace(".", "");
}

export async function getDashboardSummary(
  companyId: string
) {
  const now = new Date();
  const monthStart = startOfCurrentMonth(now);
  const today = startOfDay(now);
  const trendStart = addDays(today, -29);

  const [
    monthQuotes,
    activeProducts,
    activeClients,
    activeOperations,
    trendQuotes,
    latestQuotes,
    upcomingOperations,
    stockItems,
  ] = await Promise.all([
    prisma.quote.findMany({
      where: {
        companyId,
        createdAt: {
          gte: monthStart,
        },
      },
      select: {
        finalPrice: true,
      },
    }),

    prisma.catalogItem.count({
      where: {
        companyId,
        type: "PRODUCT",
        isActive: true,
      },
    }),

    prisma.client.count({
      where: {
        companyId,
        isActive: true,
      },
    }),

    prisma.operation.count({
      where: {
        companyId,
        status: {
          in: [...ACTIVE_OPERATION_STATUSES],
        },
      },
    }),

    prisma.quote.findMany({
      where: {
        companyId,
        createdAt: {
          gte: trendStart,
        },
      },
      select: {
        createdAt: true,
        finalPrice: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    }),

    prisma.quote.findMany({
      where: {
        companyId,
      },
      select: {
        id: true,
        title: true,
        status: true,
        currency: true,
        finalPrice: true,
        createdAt: true,
        client: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 4,
    }),

    prisma.operation.findMany({
      where: {
        companyId,
        status: {
          in: [...ACTIVE_OPERATION_STATUSES],
        },
        startsAt: {
          gte: now,
        },
      },
      select: {
        id: true,
        name: true,
        status: true,
        startsAt: true,
        client: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        startsAt: "asc",
      },
      take: 3,
    }),

    getStockManagementItems(companyId),
  ]);

  const quotedThisMonth = monthQuotes.reduce(
    (total, quote) =>
      total + Number(quote.finalPrice ?? 0),
    0
  );

  const trendByDay = new Map<string, number>();

  for (const quote of trendQuotes) {
    const key = dayKey(quote.createdAt);
    trendByDay.set(
      key,
      (trendByDay.get(key) ?? 0) +
        Number(quote.finalPrice ?? 0)
    );
  }

  const quoteTrend = Array.from(
    { length: 30 },
    (_, index) => {
      const date = addDays(trendStart, index);

      return {
        date: dayKey(date),
        label: dayLabel(date),
        amount: trendByDay.get(dayKey(date)) ?? 0,
      };
    }
  );

  const stockSummary = {
    total: stockItems.length,
    inStock: stockItems.filter(
      (item) => item.status === "IN_STOCK"
    ).length,
    lowStock: stockItems.filter(
      (item) => item.status === "LOW_STOCK"
    ).length,
    outOfStock: stockItems.filter(
      (item) => item.status === "OUT_OF_STOCK"
    ).length,
    shortage: stockItems.filter(
      (item) => item.status === "SHORTAGE"
    ).length,
  };

  return {
    kpis: {
      quotedThisMonth,
      activeProducts,
      activeClients,
      activeOperations,
    },
    quoteTrend,
    stockSummary,
    latestQuotes: latestQuotes.map((quote) => ({
      ...quote,
      finalPrice:
        quote.finalPrice === null
          ? null
          : Number(quote.finalPrice),
    })),
    upcomingOperations,
  };
}
