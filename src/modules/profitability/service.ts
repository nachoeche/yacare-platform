import { prisma } from "@/lib/prisma";

type Numeric = string | number | { toString(): string } | null | undefined;

type OperationProfitability = {
  operationId: string;
  operationName: string;
  operationDate: string;
  status: string;
  clientId: string | null;
  clientName: string;
  baseCurrency: string;
  revenue: number;
  snapshotCost: number;
  personnelCost: number;
  subrentalCost: number;
  logisticsCost: number;
  directExpenses: number;
  totalCost: number;
  result: number | null;
  marginPercentage: number | null;
  valuationComplete: boolean;
  missingValuations: string[];
};

const n = (value: Numeric) => Number(value ?? 0);
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function monthKey(value: Date) {
  return value.toISOString().slice(0, 7);
}

function toBaseAmount(input: {
  amount: Numeric;
  currency: string;
  exchangeRateSnapshot: Numeric;
  baseCurrencySnapshot: string;
  baseCurrency: string;
}) {
  const amount = n(input.amount);
  if (input.currency === input.baseCurrency) return round(amount);
  if (input.baseCurrencySnapshot !== input.baseCurrency) return null;
  const rate = input.exchangeRateSnapshot === null || input.exchangeRateSnapshot === undefined
    ? null
    : n(input.exchangeRateSnapshot);
  if (!rate || rate <= 0) return null;
  return round(amount * rate);
}

function groupMultipliers(groups: Array<{ id: string; parentGroupId: string | null; quantity: Numeric }>) {
  const byId = new Map(groups.map((group) => [group.id, group]));
  const cache = new Map<string, number>();
  const resolve = (groupId: string, path = new Set<string>()): number => {
    const cached = cache.get(groupId);
    if (cached !== undefined) return cached;
    if (path.has(groupId)) return 1;
    const group = byId.get(groupId);
    if (!group) return 1;
    const next = new Set(path);
    next.add(groupId);
    const value = n(group.quantity) * (group.parentGroupId ? resolve(group.parentGroupId, next) : 1);
    cache.set(groupId, value);
    return value;
  };
  return resolve;
}

function commercialValue(item: {
  quantity: Numeric;
  groupId: string | null;
  sourceQuoteItem: null | {
    unitPrice: Numeric;
    pricingModeSnapshot: string | null;
    pricingMultiplierSnapshot: Numeric;
  };
}, multiplier: (groupId: string) => number) {
  if (!item.sourceQuoteItem) return 0;
  const gm = item.groupId ? multiplier(item.groupId) : 1;
  const effective = n(item.quantity) * gm;
  const price = n(item.sourceQuoteItem.unitPrice);
  const mode = item.sourceQuoteItem.pricingModeSnapshot ?? "PER_UNIT";
  if (mode === "FIXED") return round(price * gm);
  if (mode === "PER_DAY") return round(price * effective * n(item.sourceQuoteItem.pricingMultiplierSnapshot || 1));
  return round(price * effective);
}

export async function buildProfitabilityReport(companyId: string, range?: { from?: Date; to?: Date }) {
  const baseCurrencyPromise = prisma.currency.findFirst({
    where: { companyId, isBase: true, isActive: true },
    select: { code: true },
    orderBy: { createdAt: "asc" },
  });
  const operationsPromise = prisma.operation.findMany({
    where: {
      companyId,
      status: { in: ["PLANNED", "IN_PREPARATION", "IN_PROGRESS", "COMPLETED"] },
      ...(range?.from || range?.to
        ? {
            OR: [
              { startsAt: { ...(range.from ? { gte: range.from } : {}), ...(range.to ? { lte: range.to } : {}) } },
              { startsAt: null, createdAt: { ...(range.from ? { gte: range.from } : {}), ...(range.to ? { lte: range.to } : {}) } },
            ],
          }
        : {}),
    },
    include: {
      client: { select: { id: true, name: true, legalName: true } },
      groups: { select: { id: true, parentGroupId: true, quantity: true } },
      items: {
        include: {
          sourceResource: {
            select: { id: true, employee: { select: { id: true, name: true } } },
          },
          sourceQuoteItem: {
            select: {
              unitPrice: true,
              pricingModeSnapshot: true,
              pricingMultiplierSnapshot: true,
            },
          },
        },
      },
      invoices: {
        where: { status: { in: ["ISSUED", "PARTIALLY_PAID", "PAID"] } },
        select: {
          id: true,
          number: true,
          currency: true,
          totalAmount: true,
          exchangeRateSnapshot: true,
          baseCurrencySnapshot: true,
        },
      },
      subrentals: {
        where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
        select: { id: true, totalCost: true },
      },
      expenses: {
        where: { status: { not: "CANCELLED" }, profitabilityType: { not: "EXCLUDED" } },
        select: {
          id: true,
          description: true,
          profitabilityType: true,
          currency: true,
          totalAmount: true,
          exchangeRateSnapshot: true,
          baseCurrencySnapshot: true,
        },
      },
    },
    orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
  });

  const [baseCurrency, operations] = await Promise.all([baseCurrencyPromise, operationsPromise]);
  const base = baseCurrency?.code ?? "ARS";

  const operationRows: OperationProfitability[] = [];
  const productRows = new Map<string, {
    productId: string;
    productName: string;
    revenue: number;
    directCost: number;
    result: number;
    marginPercentage: number | null;
    operationCount: number;
    incompleteCount: number;
  }>();

  for (const operation of operations) {
    const resolveGroupMultiplier = groupMultipliers(operation.groups);
    const missingValuations: string[] = [];

    let revenue = 0;
    for (const invoice of operation.invoices) {
      const converted = toBaseAmount({
        amount: invoice.totalAmount,
        currency: invoice.currency,
        exchangeRateSnapshot: invoice.exchangeRateSnapshot,
        baseCurrencySnapshot: invoice.baseCurrencySnapshot,
        baseCurrency: base,
      });
      if (converted === null) missingValuations.push(`Factura ${invoice.number}`);
      else revenue += converted;
    }
    revenue = round(revenue);

    let snapshotCost = 0;
    let personnelCost = 0;
    for (const item of operation.items) {
      const multiplier = item.groupId ? resolveGroupMultiplier(item.groupId) : 1;
      const cost = n(item.quantity) * multiplier * n(item.unitCost);
      if (item.type === "RESOURCE" && item.sourceResource?.employee) personnelCost += cost;
      else snapshotCost += cost;
    }
    snapshotCost = round(snapshotCost);
    personnelCost = round(personnelCost);

    const subrentalCost = round(operation.subrentals.reduce((sum, item) => sum + n(item.totalCost), 0));
    let logisticsCost = 0;
    let directExpenses = 0;
    for (const expense of operation.expenses) {
      const converted = toBaseAmount({
        amount: expense.totalAmount,
        currency: expense.currency,
        exchangeRateSnapshot: expense.exchangeRateSnapshot,
        baseCurrencySnapshot: expense.baseCurrencySnapshot,
        baseCurrency: base,
      });
      if (converted === null) {
        missingValuations.push(`Gasto ${expense.description}`);
        continue;
      }
      if (expense.profitabilityType === "LOGISTICS") logisticsCost += converted;
      else directExpenses += converted;
    }
    logisticsCost = round(logisticsCost);
    directExpenses = round(directExpenses);

    const totalCost = round(snapshotCost + personnelCost + subrentalCost + logisticsCost + directExpenses);
    const valuationComplete = missingValuations.length === 0;
    const result = valuationComplete ? round(revenue - totalCost) : null;
    const marginPercentage = result !== null && revenue > 0 ? round((result / revenue) * 100) : null;
    const operationDate = operation.startsAt ?? operation.createdAt;

    operationRows.push({
      operationId: operation.id,
      operationName: operation.name,
      operationDate: operationDate.toISOString(),
      status: operation.status,
      clientId: operation.clientId,
      clientName: operation.client?.legalName ?? operation.client?.name ?? "Sin cliente",
      baseCurrency: base,
      revenue,
      snapshotCost,
      personnelCost,
      subrentalCost,
      logisticsCost,
      directExpenses,
      totalCost,
      result,
      marginPercentage,
      valuationComplete,
      missingValuations,
    });

    const totalCommercialValue = operation.items.reduce((sum, item) => sum + commercialValue(item, resolveGroupMultiplier), 0);
    const seenProducts = new Set<string>();
    const seenIncompleteProducts = new Set<string>();
    for (const item of operation.items) {
      if (item.type !== "PRODUCT" || !item.sourceCatalogItemId) continue;
      const multiplier = item.groupId ? resolveGroupMultiplier(item.groupId) : 1;
      const directCost = round(n(item.quantity) * multiplier * n(item.unitCost));
      const weight = commercialValue(item, resolveGroupMultiplier);
      const key = item.sourceCatalogItemId;
      const current = productRows.get(key) ?? {
        productId: key,
        productName: item.name,
        revenue: 0,
        directCost: 0,
        result: 0,
        marginPercentage: null,
        operationCount: 0,
        incompleteCount: 0,
      };
      if (!seenProducts.has(key)) {
        current.operationCount += 1;
        seenProducts.add(key);
      }
      const productValuationComplete = valuationComplete && totalCommercialValue > 0 && weight > 0;
      if (!productValuationComplete) {
        if (!seenIncompleteProducts.has(key)) {
          current.incompleteCount += 1;
          seenIncompleteProducts.add(key);
        }
        productRows.set(key, current);
        continue;
      }
      const allocatedRevenue = round(revenue * (weight / totalCommercialValue));
      current.revenue = round(current.revenue + allocatedRevenue);
      current.directCost = round(current.directCost + directCost);
      current.result = round(current.revenue - current.directCost);
      current.marginPercentage = current.revenue > 0 ? round((current.result / current.revenue) * 100) : null;
      productRows.set(key, current);
    }
  }

  function aggregateRows(keyFn: (row: OperationProfitability) => string, labelFn: (row: OperationProfitability) => string) {
    const map = new Map<string, {
      key: string;
      label: string;
      revenue: number;
      totalCost: number;
      result: number;
      marginPercentage: number | null;
      operationCount: number;
      incompleteCount: number;
    }>();
    for (const row of operationRows) {
      const key = keyFn(row);
      const current = map.get(key) ?? { key, label: labelFn(row), revenue: 0, totalCost: 0, result: 0, marginPercentage: null, operationCount: 0, incompleteCount: 0 };
      current.operationCount += 1;
      if (!row.valuationComplete || row.result === null) {
        current.incompleteCount += 1;
      } else {
        current.revenue = round(current.revenue + row.revenue);
        current.totalCost = round(current.totalCost + row.totalCost);
        current.result = round(current.result + row.result);
      }
      current.marginPercentage = current.revenue > 0 ? round((current.result / current.revenue) * 100) : null;
      map.set(key, current);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }

  const clients = aggregateRows(
    (row) => row.clientId ?? "without-client",
    (row) => row.clientName,
  );
  const periods = aggregateRows(
    (row) => monthKey(new Date(row.operationDate)),
    (row) => new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${monthKey(new Date(row.operationDate))}-01T00:00:00.000Z`)),
  ).sort((a, b) => b.key.localeCompare(a.key));

  const completeOperations = operationRows.filter((row) => row.valuationComplete && row.result !== null);
  const summaryRevenue = round(completeOperations.reduce((sum, row) => sum + row.revenue, 0));
  const summaryCost = round(completeOperations.reduce((sum, row) => sum + row.totalCost, 0));
  const summaryResult = round(summaryRevenue - summaryCost);

  return {
    baseCurrency: base,
    summary: {
      revenue: summaryRevenue,
      totalCost: summaryCost,
      result: summaryResult,
      marginPercentage: summaryRevenue > 0 ? round((summaryResult / summaryRevenue) * 100) : null,
      operationCount: operationRows.length,
      incompleteCount: operationRows.length - completeOperations.length,
    },
    operations: operationRows,
    clients,
    products: [...productRows.values()].sort((a, b) => b.revenue - a.revenue),
    periods,
    assumptions: {
      operationItemCostsCurrency: base,
      subrentalCostsCurrency: base,
      productMarginMode: "DIRECT_CONTRIBUTION",
    },
  };
}
