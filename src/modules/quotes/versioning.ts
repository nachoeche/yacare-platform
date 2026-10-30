import { prisma } from "@/lib/prisma";
import type { Prisma, QuoteStatus, QuoteVersionTrigger } from "@/generated/prisma/client";

type SnapshotGroup = {
  id: string;
  sourcePackId: string | null;
  parentGroupId: string | null;
  name: string;
  description: string | null;
  quantity: number;
  position: number;
};

type SnapshotItem = {
  id: string;
  groupId: string | null;
  sourceCatalogItemId: string | null;
  sourceResourceId: string | null;
  type: string;
  operationalTypeSnapshot: string | null;
  name: string;
  description: string | null;
  unit: string | null;
  quantity: number;
  unitCost: number;
  unitPrice: number;
  pricingModeSnapshot: string | null;
  pricingMultiplierSnapshot: number;
  priceListNameSnapshot: string | null;
  pricePeriodNameSnapshot: string | null;
  position: number;
};

export type QuoteVersionSnapshot = {
  quote: {
    id: string;
    title: string;
    description: string | null;
    status: QuoteStatus;
    validUntil: string | null;
    currency: string;
    exchangeRateSnapshot: number | null;
    exchangeRateDateSnapshot: string | null;
    baseCurrencySnapshot: string;
    priceListId: string | null;
    pricingDate: string | null;
    finalPrice: number | null;
    internalNotes: string | null;
    commercialNotes: string | null;
  };
  client: {
    id: string;
    name: string;
    legalName: string | null;
    taxId: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
  };
  groups: SnapshotGroup[];
  items: SnapshotItem[];
  totals: {
    cost: number;
    basePrice: number;
    finalPrice: number;
    profit: number;
    marginPercentage: number;
  };
};

function calculateSnapshotTotals(groups: SnapshotGroup[], items: SnapshotItem[], finalPriceValue: number | null) {
  const groupsById = new Map(groups.map((group) => [group.id, group]));
  const cache = new Map<string, number>();
  function multiplier(groupId: string, visiting = new Set<string>()): number {
    const cached = cache.get(groupId);
    if (cached !== undefined) return cached;
    if (visiting.has(groupId)) throw new Error("Se detectó una referencia circular en los grupos del presupuesto.");
    const group = groupsById.get(groupId);
    if (!group) return 1;
    const next = new Set(visiting); next.add(groupId);
    const value = group.quantity * (group.parentGroupId ? multiplier(group.parentGroupId, next) : 1);
    cache.set(groupId, value);
    return value;
  }
  let cost = 0;
  let basePrice = 0;
  for (const item of items) {
    const gm = item.groupId ? multiplier(item.groupId) : 1;
    const effective = item.quantity * gm;
    cost += item.unitCost * effective;
    if (item.pricingModeSnapshot === "FIXED") basePrice += item.unitPrice * gm;
    else if (item.pricingModeSnapshot === "PER_DAY") basePrice += item.unitPrice * effective * item.pricingMultiplierSnapshot;
    else basePrice += item.unitPrice * effective;
  }
  const finalPrice = finalPriceValue ?? basePrice;
  const profit = finalPrice - cost;
  return { cost, basePrice, finalPrice, profit, marginPercentage: finalPrice > 0 ? (profit / finalPrice) * 100 : 0 };
}

export async function buildQuoteVersionSnapshot(companyId: string, quoteId: string, statusOverride?: QuoteStatus): Promise<QuoteVersionSnapshot> {
  const quote = await prisma.quote.findFirst({
    where: { id: quoteId, companyId },
    include: {
      client: { select: { id: true, name: true, legalName: true, taxId: true, email: true, phone: true, address: true, city: true } },
      groups: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
      items: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!quote) throw new Error("Presupuesto no encontrado.");
  const groups: SnapshotGroup[] = quote.groups.map((g) => ({ id: g.id, sourcePackId: g.sourcePackId, parentGroupId: g.parentGroupId, name: g.name, description: g.description, quantity: Number(g.quantity), position: g.position }));
  const items: SnapshotItem[] = quote.items.map((i) => ({ id: i.id, groupId: i.groupId, sourceCatalogItemId: i.sourceCatalogItemId, sourceResourceId: i.sourceResourceId, type: i.type, operationalTypeSnapshot: i.operationalTypeSnapshot, name: i.name, description: i.description, unit: i.unit, quantity: Number(i.quantity), unitCost: Number(i.unitCost), unitPrice: Number(i.unitPrice), pricingModeSnapshot: i.pricingModeSnapshot, pricingMultiplierSnapshot: Number(i.pricingMultiplierSnapshot), priceListNameSnapshot: i.priceListNameSnapshot, pricePeriodNameSnapshot: i.pricePeriodNameSnapshot, position: i.position }));
  const finalPrice = quote.finalPrice === null ? null : Number(quote.finalPrice);
  return {
    quote: { id: quote.id, title: quote.title, description: quote.description, status: statusOverride ?? quote.status, validUntil: quote.validUntil?.toISOString() ?? null, currency: quote.currency, exchangeRateSnapshot: quote.exchangeRateSnapshot === null ? null : Number(quote.exchangeRateSnapshot), exchangeRateDateSnapshot: quote.exchangeRateDateSnapshot?.toISOString() ?? null, baseCurrencySnapshot: quote.baseCurrencySnapshot, priceListId: quote.priceListId, pricingDate: quote.pricingDate?.toISOString() ?? null, finalPrice, internalNotes: quote.internalNotes, commercialNotes: quote.commercialNotes },
    client: quote.client,
    groups,
    items,
    totals: calculateSnapshotTotals(groups, items, finalPrice),
  };
}

export async function createQuoteVersion(companyId: string, quoteId: string, trigger: QuoteVersionTrigger = "MANUAL", statusOverride?: QuoteStatus) {
  const snapshot = await buildQuoteVersionSnapshot(companyId, quoteId, statusOverride);
  return prisma.$transaction(async (tx) => {
    const lockKey = `quote-version:${companyId}:${quoteId}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`;
    const aggregate = await tx.quoteVersion.aggregate({ where: { quoteId }, _max: { versionNumber: true } });
    return tx.quoteVersion.create({
      data: { companyId, quoteId, versionNumber: (aggregate._max.versionNumber ?? 0) + 1, trigger, statusSnapshot: snapshot.quote.status, titleSnapshot: snapshot.quote.title, snapshot: snapshot as Prisma.InputJsonValue },
    });
  });
}

export async function listQuoteVersions(companyId: string, quoteId: string) {
  const quote = await prisma.quote.findFirst({ where: { id: quoteId, companyId }, select: { id: true } });
  if (!quote) throw new Error("Presupuesto no encontrado.");
  return prisma.quoteVersion.findMany({ where: { companyId, quoteId }, orderBy: { versionNumber: "desc" } });
}

export async function duplicateQuote(companyId: string, quoteId: string) {
  const source = await prisma.quote.findFirst({ where: { id: quoteId, companyId }, include: { groups: true, items: true } });
  if (!source) throw new Error("Presupuesto no encontrado.");
  return prisma.$transaction(async (tx) => {
    const duplicate = await tx.quote.create({
      data: { companyId, clientId: source.clientId, title: `${source.title} (copia)`, description: source.description, status: "DRAFT", validUntil: source.validUntil, currency: source.currency, exchangeRateSnapshot: source.exchangeRateSnapshot, exchangeRateDateSnapshot: source.exchangeRateDateSnapshot, baseCurrencySnapshot: source.baseCurrencySnapshot, priceListId: source.priceListId, pricingDate: source.pricingDate, finalPrice: source.finalPrice, internalNotes: source.internalNotes, commercialNotes: source.commercialNotes },
    });
    const groupMap = new Map<string, string>();
    const pending = [...source.groups];
    while (pending.length) {
      let progress = false;
      for (let index = pending.length - 1; index >= 0; index--) {
        const group = pending[index];
        if (group.parentGroupId && !groupMap.has(group.parentGroupId)) continue;
        const created = await tx.quoteGroup.create({ data: { quoteId: duplicate.id, sourcePackId: group.sourcePackId, parentGroupId: group.parentGroupId ? groupMap.get(group.parentGroupId)! : null, name: group.name, description: group.description, quantity: group.quantity, position: group.position } });
        groupMap.set(group.id, created.id); pending.splice(index, 1); progress = true;
      }
      if (!progress) throw new Error("No se pudo duplicar la jerarquía del presupuesto.");
    }
    for (const item of source.items) {
      await tx.quoteItem.create({ data: { quoteId: duplicate.id, groupId: item.groupId ? groupMap.get(item.groupId) ?? null : null, sourceCatalogItemId: item.sourceCatalogItemId, sourceResourceId: item.sourceResourceId, type: item.type, operationalTypeSnapshot: item.operationalTypeSnapshot, name: item.name, description: item.description, unit: item.unit, quantity: item.quantity, unitCost: item.unitCost, unitPrice: item.unitPrice, pricingModeSnapshot: item.pricingModeSnapshot, pricingMultiplierSnapshot: item.pricingMultiplierSnapshot, priceListNameSnapshot: item.priceListNameSnapshot, pricePeriodNameSnapshot: item.pricePeriodNameSnapshot, position: item.position } });
    }
    return duplicate;
  });
}
