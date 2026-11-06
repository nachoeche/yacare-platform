import type { Prisma, PricingMode } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type DbClient = typeof prisma | Prisma.TransactionClient;

type PriceTarget = { catalogItemId: string; resourceId?: never } | { resourceId: string; catalogItemId?: never };

export type ResolvedRate = {
  price: number;
  pricingMode: PricingMode;
  priceListName: string | null;
  pricePeriodName: string | null;
  priceListItemId: string | null;
};

export async function listPriceLists(companyId: string, db: DbClient = prisma) {
  return db.priceList.findMany({
    where: { companyId },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    include: {
      periods: { orderBy: [{ priority: "desc" }, { startsAt: "asc" }] },
      items: {
        orderBy: { createdAt: "asc" },
        include: {
          catalogItem: { select: { id: true, name: true, type: true } },
          resource: { select: { id: true, name: true } },
          pricePeriod: { select: { id: true, name: true } },
        },
      },
    },
  });
}

export async function getActivePriceListOptions(companyId: string, db: DbClient = prisma) {
  return db.priceList.findMany({
    where: { companyId, isActive: true },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    select: { id: true, name: true, currency: true, isDefault: true },
  });
}

export async function createPriceList(input: { companyId: string; name: string; description?: string; currency?: string; isDefault?: boolean }) {
  const name = input.name.trim();
  if (!name) throw new Error("El nombre de la lista es obligatorio.");
  return prisma.$transaction(async (tx) => {
    if (input.isDefault) await tx.priceList.updateMany({ where: { companyId: input.companyId }, data: { isDefault: false } });
    return tx.priceList.create({ data: { companyId: input.companyId, name, description: input.description?.trim() || null, currency: input.currency?.trim() || "ARS", isDefault: Boolean(input.isDefault) } });
  });
}

export async function updatePriceList(input: { companyId: string; id: string; name?: string; description?: string | null; isActive?: boolean; isDefault?: boolean }) {
  const existing = await prisma.priceList.findFirst({ where: { id: input.id, companyId: input.companyId } });
  if (!existing) throw new Error("Lista de precios no encontrada.");
  return prisma.$transaction(async (tx) => {
    if (input.isDefault) await tx.priceList.updateMany({ where: { companyId: input.companyId, id: { not: input.id } }, data: { isDefault: false } });
    return tx.priceList.update({ where: { id: input.id }, data: {
      name: input.name === undefined ? undefined : input.name.trim(),
      description: input.description === undefined ? undefined : input.description?.trim() || null,
      isActive: input.isActive,
      isDefault: input.isDefault,
    }});
  });
}

export async function deletePriceList(companyId: string, id: string) {
  const list = await prisma.priceList.findFirst({ where: { id, companyId }, include: { _count: { select: { quotes: true } } } });
  if (!list) throw new Error("Lista de precios no encontrada.");
  if (list._count.quotes > 0) throw new Error("La lista ya fue utilizada en Presupuestos y debe conservarse. Podés desactivarla.");
  return prisma.priceList.delete({ where: { id } });
}

export async function createPricePeriod(input: { companyId: string; priceListId: string; name: string; startsAt: Date; endsAt: Date; priority?: number }) {
  if (!(input.endsAt > input.startsAt)) throw new Error("La fecha de fin debe ser posterior al inicio.");
  const list = await prisma.priceList.findFirst({ where: { id: input.priceListId, companyId: input.companyId } });
  if (!list) throw new Error("Lista de precios no encontrada.");
  return prisma.pricePeriod.create({ data: { priceListId: input.priceListId, name: input.name.trim(), startsAt: input.startsAt, endsAt: input.endsAt, priority: input.priority ?? 0 } });
}

export async function deletePricePeriod(companyId: string, id: string) {
  const period = await prisma.pricePeriod.findFirst({ where: { id, priceList: { companyId } } });
  if (!period) throw new Error("Período no encontrado.");
  return prisma.pricePeriod.delete({ where: { id } });
}

export async function createPriceListItem(input: { companyId: string; priceListId: string; pricePeriodId?: string | null; catalogItemId?: string | null; resourceId?: string | null; pricingMode: PricingMode; price: number }) {
  if (!Number.isFinite(input.price) || input.price < 0) throw new Error("El precio debe ser mayor o igual a cero.");
  if (Boolean(input.catalogItemId) === Boolean(input.resourceId)) throw new Error("Debe indicarse exactamente un producto/servicio o un recurso.");
  const list = await prisma.priceList.findFirst({ where: { id: input.priceListId, companyId: input.companyId } });
  if (!list) throw new Error("Lista de precios no encontrada.");
  if (input.pricePeriodId) {
    const period = await prisma.pricePeriod.findFirst({ where: { id: input.pricePeriodId, priceListId: input.priceListId } });
    if (!period) throw new Error("El período no pertenece a la lista.");
  }
  if (input.catalogItemId) {
    const item = await prisma.catalogItem.findFirst({ where: { id: input.catalogItemId, companyId: input.companyId, isActive: true } });
    if (!item) throw new Error("Producto o servicio no encontrado.");
  }
  if (input.resourceId) {
    const resource = await prisma.resource.findFirst({ where: { id: input.resourceId, companyId: input.companyId, isActive: true } });
    if (!resource) throw new Error("Recurso no encontrado.");
  }
  const duplicate = await prisma.priceListItem.findFirst({
    where: {
      priceListId: input.priceListId,
      pricePeriodId: input.pricePeriodId || null,
      catalogItemId: input.catalogItemId || null,
      resourceId: input.resourceId || null,
      isActive: true,
    },
    select: { id: true },
  });
  if (duplicate) throw new Error("Ya existe una tarifa activa para este ítem y período. Eliminála o reemplazala antes de crear otra.");
  return prisma.priceListItem.create({ data: {
    priceListId: input.priceListId,
    pricePeriodId: input.pricePeriodId || null,
    catalogItemId: input.catalogItemId || null,
    resourceId: input.resourceId || null,
    pricingMode: input.pricingMode,
    price: input.price,
  }});
}

export async function deletePriceListItem(companyId: string, id: string) {
  const item = await prisma.priceListItem.findFirst({ where: { id, priceList: { companyId } } });
  if (!item) throw new Error("Tarifa no encontrada.");
  return prisma.priceListItem.delete({ where: { id } });
}

export async function resolveRate(input: { companyId: string; priceListId?: string | null; pricingDate?: Date | null; target: PriceTarget; db?: DbClient }): Promise<ResolvedRate | null> {
  const db = input.db ?? prisma;
  let priceListId = input.priceListId ?? null;
  if (!priceListId) {
    const defaultList = await db.priceList.findFirst({ where: { companyId: input.companyId, isActive: true, isDefault: true }, select: { id: true } });
    priceListId = defaultList?.id ?? null;
  }
  if (!priceListId) return null;
  const list = await db.priceList.findFirst({ where: { id: priceListId, companyId: input.companyId, isActive: true }, select: { id: true, name: true } });
  if (!list) return null;
  const date = input.pricingDate ?? new Date();
  const period = await db.pricePeriod.findFirst({
    where: { priceListId: list.id, isActive: true, startsAt: { lte: date }, endsAt: { gte: date } },
    orderBy: [{ priority: "desc" }, { startsAt: "desc" }],
    select: { id: true, name: true },
  });
  const targetWhere = "catalogItemId" in input.target ? { catalogItemId: input.target.catalogItemId } : { resourceId: input.target.resourceId };
  const specific = period ? await db.priceListItem.findFirst({ where: { priceListId: list.id, pricePeriodId: period.id, isActive: true, ...targetWhere }, orderBy: { updatedAt: "desc" } }) : null;
  const base = specific ?? await db.priceListItem.findFirst({ where: { priceListId: list.id, pricePeriodId: null, isActive: true, ...targetWhere }, orderBy: { updatedAt: "desc" } });
  if (!base) return null;
  return { price: Number(base.price), pricingMode: base.pricingMode, priceListName: list.name, pricePeriodName: specific ? period?.name ?? null : null, priceListItemId: base.id };
}
