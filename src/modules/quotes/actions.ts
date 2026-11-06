import { captureBrandingSnapshot } from "@/modules/company-settings/branding";
import { prisma } from "@/lib/prisma";

import {
  createPackSnapshot,
} from "./snapshot";
import { resolveRate } from "@/modules/pricing/service";
import { createQuoteVersion } from "./versioning";
import { resolveExchangeRateSnapshot } from "@/modules/currencies/service";

import type {
  AddPackToQuoteInput,
  AddQuoteCatalogItemInput,
  AddQuoteResourceInput,
  CreateQuoteInput,
  QuoteStatusValue,
  UpdateQuoteGroupInput,
  UpdateQuoteInput,
  UpdateQuoteItemInput,
} from "./types";

async function assertClientBelongsToCompany(
  companyId: string,
  clientId: string
) {
  const client =
    await prisma.client.findFirst({
      where: {
        id: clientId,
        companyId,
      },

      select: {
        id: true,
      },
    });

  if (!client) {
    throw new Error(
      "Cliente no encontrado."
    );
  }
}

async function assertQuoteBelongsToCompany(
  companyId: string,
  quoteId: string
) {
  const quote =
    await prisma.quote.findFirst({
      where: {
        id: quoteId,
        companyId,
      },

      select: {
        id: true,
        status: true,
        frozenAt: true,
        currency: true,
        pricingDate: true,
        exchangeRateSnapshot: true,
        exchangeRateDateSnapshot: true,
        baseCurrencySnapshot: true,
      },
    });

  if (!quote) {
    throw new Error(
      "Presupuesto no encontrado."
    );
  }

  return quote;
}

async function assertQuoteEditable(companyId: string, quoteId: string) {
  const quote = await assertQuoteBelongsToCompany(companyId, quoteId);
  if (quote.frozenAt) {
    throw new Error("El presupuesto está congelado. Duplicalo para crear una nueva propuesta editable.");
  }
  return quote;
}

async function assertPriceListBelongsToCompany(companyId: string, priceListId?: string | null) {
  if (!priceListId) return null;
  const list = await prisma.priceList.findFirst({ where: { id: priceListId, companyId, isActive: true }, select: { id: true, currency: true } });
  if (!list) throw new Error("Lista de precios no encontrada o inactiva.");
  return list;
}

export async function createQuote(
  input: CreateQuoteInput
) {
  await assertClientBelongsToCompany(
    input.companyId,
    input.clientId
  );
  const priceList = await assertPriceListBelongsToCompany(input.companyId, input.priceListId);

  const title =
    input.title.trim();

  if (!title) {
    throw new Error(
      "El título del presupuesto es obligatorio."
    );
  }

  const currency = input.currency?.trim().toUpperCase() || "ARS";
  if (priceList && priceList.currency.toUpperCase() !== currency) {
    throw new Error(`La lista de precios seleccionada está configurada en ${priceList.currency}.`);
  }
  const snapshotDate = input.pricingDate ?? new Date();
  const fx = await resolveExchangeRateSnapshot(input.companyId, currency, snapshotDate);

  return prisma.quote.create({
    data: {
      companyId:
        input.companyId,

      clientId:
        input.clientId,

      title,

      description:
        input.description?.trim() ||
        null,

      validUntil:
        input.validUntil ??
        null,

      currency: fx.currency,
      exchangeRateSnapshot: fx.rate,
      exchangeRateDateSnapshot: fx.rateDate,
      baseCurrencySnapshot: fx.baseCurrency,

      priceListId: input.priceListId ?? null,
      pricingDate: input.pricingDate ?? null,

      finalPrice:
        input.finalPrice ??
        null,

      internalNotes:
        input.internalNotes?.trim() ||
        null,

      commercialNotes:
        input.commercialNotes?.trim() ||
        null,
    },
  });
}

export async function updateQuote(
  input: UpdateQuoteInput
) {
  const currentQuote = await assertQuoteEditable(
    input.companyId,
    input.quoteId
  );

  await assertClientBelongsToCompany(
    input.companyId,
    input.clientId
  );
  const priceList = await assertPriceListBelongsToCompany(input.companyId, input.priceListId);

  const title =
    input.title.trim();

  if (!title) {
    throw new Error(
      "El título del presupuesto es obligatorio."
    );
  }

  const currency = currentQuote.currency;
  if (priceList && priceList.currency.toUpperCase() !== currency) {
    throw new Error(`La lista de precios seleccionada está configurada en ${priceList.currency}.`);
  }
  const pricingDate = input.pricingDate ?? null;
  const dateChanged = (pricingDate?.getTime() ?? null) !== (currentQuote.pricingDate?.getTime() ?? null);
  const fx = dateChanged
    ? await resolveExchangeRateSnapshot(input.companyId, currency, pricingDate ?? new Date())
    : { currency: currentQuote.currency, rate: currentQuote.exchangeRateSnapshot, rateDate: currentQuote.exchangeRateDateSnapshot, baseCurrency: currentQuote.baseCurrencySnapshot };

  return prisma.quote.update({
    where: {
      id: input.quoteId,
    },

    data: {
      clientId:
        input.clientId,

      title,

      description:
        input.description?.trim() ||
        null,

      validUntil:
        input.validUntil ??
        null,

      currency: fx.currency,
      exchangeRateSnapshot: fx.rate,
      exchangeRateDateSnapshot: fx.rateDate,
      baseCurrencySnapshot: fx.baseCurrency,

      priceListId: input.priceListId ?? null,
      pricingDate: input.pricingDate ?? null,

      finalPrice:
        input.finalPrice ??
        null,

      internalNotes:
        input.internalNotes?.trim() ||
        null,

      commercialNotes:
        input.commercialNotes?.trim() ||
        null,
    },
  });
}

export async function updateQuoteStatus(
  companyId: string,
  quoteId: string,
  status: QuoteStatusValue
) {
  const existing = await assertQuoteBelongsToCompany(companyId, quoteId);

  if (existing.frozenAt) {
    const allowedByStatus: Record<QuoteStatusValue, QuoteStatusValue[]> = {
      DRAFT: ["DRAFT", "SENT", "ACCEPTED", "REJECTED", "CANCELLED"],
      SENT: ["SENT", "ACCEPTED", "REJECTED", "CANCELLED"],
      ACCEPTED: ["ACCEPTED", "CANCELLED"],
      REJECTED: ["REJECTED", "CANCELLED"],
      CANCELLED: ["CANCELLED"],
    };
    if (!allowedByStatus[existing.status].includes(status)) {
      throw new Error("El presupuesto está congelado y no puede volver a un estado editable o regresivo. Duplicalo para crear una nueva propuesta.");
    }
  }

  if (status === "SENT" || status === "ACCEPTED") {
    await captureBrandingSnapshot(prisma, companyId, "QUOTE", quoteId);
    if (existing.status !== status) {
      await createQuoteVersion(companyId, quoteId, status, status);
    }

    return prisma.quote.update({
      where: { id: quoteId },
      data: { status, frozenAt: existing.frozenAt ?? new Date() },
    });
  }

  return prisma.quote.update({
    where: { id: quoteId },
    data: { status },
  });
}

export async function deleteDraftQuote(
  companyId: string,
  quoteId: string
) {
  const quote =
    await prisma.quote.findFirst({
      where: {
        id: quoteId,
        companyId,
      },

      select: {
        id: true,
        status: true,
        _count: {
          select: {
            operations: true,
          },
        },
      },
    });

  if (!quote) {
    throw new Error(
      "Presupuesto no encontrado."
    );
  }

  if (quote.status !== "DRAFT") {
    throw new Error(
      "Solo se pueden eliminar presupuestos en borrador."
    );
  }

  if (quote._count.operations > 0) {
    throw new Error(
      "No se puede eliminar un presupuesto vinculado a una operación."
    );
  }

  await prisma.quote.delete({
    where: {
      id: quoteId,
    },
  });
}

export async function addCatalogItemToQuote(
  input: AddQuoteCatalogItemInput
) {
  await assertQuoteEditable(
    input.companyId,
    input.quoteId
  );

  if (
    !Number.isFinite(
      input.quantity
    ) ||
    input.quantity <= 0
  ) {
    throw new Error(
      "La cantidad debe ser mayor a cero."
    );
  }

  const item =
    await prisma.catalogItem.findFirst({
      where: {
        id:
          input.catalogItemId,

        companyId:
          input.companyId,

        isActive: true,
      },
    });

  if (!item) {
    throw new Error(
      "Producto o servicio no encontrado."
    );
  }

  const quotePricing = await prisma.quote.findUnique({
    where: { id: input.quoteId },
    select: { priceListId: true, pricingDate: true },
  });
  const resolvedRate = await resolveRate({
    companyId: input.companyId,
    priceListId: quotePricing?.priceListId,
    pricingDate: quotePricing?.pricingDate,
    target: { catalogItemId: input.catalogItemId },
  });

  return prisma.quoteItem.create({
    data: {
      quoteId:
        input.quoteId,

      groupId:
        input.groupId ??
        null,

      sourceCatalogItemId:
        item.id,

      type:
        item.type ===
        "PRODUCT"
          ? "PRODUCT"
          : "SERVICE",

      operationalTypeSnapshot:
        item.type === "PRODUCT"
          ? item.operationalType
          : null,

      name:
        item.name,

      description:
        item.description,

      unit:
        item.unit,

      quantity:
        input.quantity,

      unitCost:
        item.cost ?? 0,

      unitPrice:
        resolvedRate?.price ?? Number(item.price ?? 0),

      pricingModeSnapshot:
        resolvedRate?.pricingMode ?? "PER_UNIT",

      pricingMultiplierSnapshot: 1,
      priceListNameSnapshot: resolvedRate?.priceListName ?? null,
      pricePeriodNameSnapshot: resolvedRate?.pricePeriodName ?? null,

      position:
        input.position ?? 0,
    },
  });
}

export async function addResourceToQuote(
  input: AddQuoteResourceInput
) {
  await assertQuoteEditable(
    input.companyId,
    input.quoteId
  );

  if (
    !Number.isFinite(
      input.quantity
    ) ||
    input.quantity <= 0
  ) {
    throw new Error(
      "La cantidad debe ser mayor a cero."
    );
  }

  const resource =
    await prisma.resource.findFirst({
      where: {
        id:
          input.resourceId,

        companyId:
          input.companyId,

        isActive: true,
      },
    });

  if (!resource) {
    throw new Error(
      "Recurso no encontrado."
    );
  }

  const quotePricing = await prisma.quote.findUnique({
    where: { id: input.quoteId },
    select: { priceListId: true, pricingDate: true },
  });
  const resolvedRate = await resolveRate({
    companyId: input.companyId,
    priceListId: quotePricing?.priceListId,
    pricingDate: quotePricing?.pricingDate,
    target: { resourceId: input.resourceId },
  });

  return prisma.quoteItem.create({
    data: {
      quoteId:
        input.quoteId,

      groupId:
        input.groupId ??
        null,

      sourceResourceId:
        resource.id,

      type:
        "RESOURCE",

      name:
        resource.name,

      description:
        resource.description,

      unit:
        resource.unit,

      quantity:
        input.quantity,

      unitCost:
        resource.cost ?? 0,

      unitPrice:
        resolvedRate?.price ?? Number(resource.price ?? 0),

      pricingModeSnapshot:
        resolvedRate?.pricingMode ?? "PER_UNIT",

      pricingMultiplierSnapshot: 1,
      priceListNameSnapshot: resolvedRate?.priceListName ?? null,
      pricePeriodNameSnapshot: resolvedRate?.pricePeriodName ?? null,

      position:
        input.position ?? 0,
    },
  });
}

export async function addPackToQuote(
  input: AddPackToQuoteInput
) {
  await assertQuoteEditable(
    input.companyId,
    input.quoteId
  );

  const quantity =
    input.quantity ?? 1;

  if (
    !Number.isFinite(
      quantity
    ) ||
    quantity <= 0
  ) {
    throw new Error(
      "La cantidad debe ser mayor a cero."
    );
  }

  const pack =
    await prisma.pack.findFirst({
      where: {
        id:
          input.packId,

        companyId:
          input.companyId,

        isActive: true,
      },

      select: {
        id: true,
      },
    });

  if (!pack) {
    throw new Error(
      "Pack no encontrado o inactivo."
    );
  }

  return prisma.$transaction(
    async (tx) => {
      return createPackSnapshot(
        tx,
        {
          companyId:
            input.companyId,

          quoteId:
            input.quoteId,

          packId:
            input.packId,

          quantity,

          position:
            input.position ?? 0,
        }
      );
    }
  );
}

export async function updateQuoteItem(
  input: UpdateQuoteItemInput
) {
  await assertQuoteEditable(
    input.companyId,
    input.quoteId
  );

  const existing =
    await prisma.quoteItem.findFirst({
      where: {
        id:
          input.quoteItemId,

        quoteId:
          input.quoteId,
      },

      select: {
        id: true,
      },
    });

  if (!existing) {
    throw new Error(
      "Ítem del presupuesto no encontrado."
    );
  }

  if (
    !Number.isFinite(
      input.quantity
    ) ||
    input.quantity <= 0
  ) {
    throw new Error(
      "La cantidad debe ser mayor a cero."
    );
  }

  if (
    !Number.isFinite(
      input.unitCost
    ) ||
    input.unitCost < 0
  ) {
    throw new Error(
      "El costo debe ser mayor o igual a cero."
    );
  }

  if (
    !Number.isFinite(
      input.unitPrice
    ) ||
    input.unitPrice < 0
  ) {
    throw new Error(
      "El precio debe ser mayor o igual a cero."
    );
  }

  const name =
    input.name.trim();

  if (!name) {
    throw new Error(
      "El nombre del ítem es obligatorio."
    );
  }

  return prisma.quoteItem.update({
    where: {
      id:
        input.quoteItemId,
    },

    data: {
      name,

      description:
        input.description?.trim() ||
        null,

      unit:
        input.unit?.trim() ||
        null,

      quantity:
        input.quantity,

      unitCost:
        input.unitCost,

      unitPrice:
        input.unitPrice,

      pricingModeSnapshot:
        input.pricingModeSnapshot ?? undefined,

      pricingMultiplierSnapshot:
        input.pricingMultiplierSnapshot ?? undefined,

      position:
        input.position,
    },
  });
}

export async function deleteQuoteItem(
  companyId: string,
  quoteId: string,
  quoteItemId: string
) {
  await assertQuoteEditable(
    companyId,
    quoteId
  );

  const existing =
    await prisma.quoteItem.findFirst({
      where: {
        id: quoteItemId,
        quoteId,
      },

      select: {
        id: true,
      },
    });

  if (!existing) {
    throw new Error(
      "Ítem del presupuesto no encontrado."
    );
  }

  return prisma.quoteItem.delete({
    where: {
      id:
        quoteItemId,
    },
  });
}

export async function updateQuoteGroup(
  input: UpdateQuoteGroupInput
) {
  await assertQuoteEditable(
    input.companyId,
    input.quoteId
  );

  const existing =
    await prisma.quoteGroup.findFirst({
      where: {
        id:
          input.quoteGroupId,

        quoteId:
          input.quoteId,
      },

      select: {
        id: true,
      },
    });

  if (!existing) {
    throw new Error(
      "Grupo del presupuesto no encontrado."
    );
  }

  if (
    !Number.isFinite(
      input.quantity
    ) ||
    input.quantity <= 0
  ) {
    throw new Error(
      "La cantidad debe ser mayor a cero."
    );
  }

  return prisma.quoteGroup.update({
    where: {
      id:
        input.quoteGroupId,
    },

    data: {
      name:
        input.name?.trim(),

      description:
        input.description ===
        undefined
          ? undefined
          : input.description?.trim() ||
            null,

      quantity:
        input.quantity,

      position:
        input.position,
    },
  });
}

export async function deleteQuoteGroup(
  companyId: string,
  quoteId: string,
  quoteGroupId: string
) {
  await assertQuoteEditable(
    companyId,
    quoteId
  );

  const existing =
    await prisma.quoteGroup.findFirst({
      where: {
        id:
          quoteGroupId,

        quoteId,
      },

      select: {
        id: true,
      },
    });

  if (!existing) {
    throw new Error(
      "Grupo del presupuesto no encontrado."
    );
  }

  return prisma.quoteGroup.delete({
    where: {
      id:
        quoteGroupId,
    },
  });
}