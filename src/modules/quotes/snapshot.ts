import type {
  Prisma,
} from "@/generated/prisma/client";
import { resolveRate } from "@/modules/pricing/service";

type CreatePackSnapshotInput = {
  companyId: string;
  quoteId: string;

  packId: string;

  quantity?: number;

  parentGroupId?: string | null;

  position?: number;
};

export async function createPackSnapshot(
  tx: Prisma.TransactionClient,
  input: CreatePackSnapshotInput
) {
  return createPackSnapshotRecursive(
    tx,
    input,
    new Set<string>()
  );
}

async function createPackSnapshotRecursive(
  tx: Prisma.TransactionClient,
  input: CreatePackSnapshotInput,
  path: Set<string>
) {
  const quantity =
    input.quantity ?? 1;

  if (
    !Number.isFinite(
      quantity
    ) ||
    quantity <= 0
  ) {
    throw new Error(
      "La cantidad del pack debe ser mayor a cero."
    );
  }

  if (
    path.has(
      input.packId
    )
  ) {
    throw new Error(
      "Se detectó una referencia circular entre packs."
    );
  }

  const nextPath =
    new Set(path);

  nextPath.add(
    input.packId
  );

  const pack =
    await tx.pack.findFirst({
      where: {
        id: input.packId,
        companyId:
          input.companyId,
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
          orderBy: {
            id: "asc",
          },
        },
      },
    });

  if (!pack) {
    throw new Error(
      "Pack no encontrado."
    );
  }

  const quotePricing = await tx.quote.findUnique({
    where: { id: input.quoteId },
    select: { priceListId: true, pricingDate: true },
  });

  const group =
    await tx.quoteGroup.create({
      data: {
        quoteId:
          input.quoteId,

        sourcePackId:
          pack.id,

        parentGroupId:
          input.parentGroupId ??
          null,

        name:
          pack.name,

        description:
          pack.description,

        quantity,

        position:
          input.position ?? 0,
      },
    });

  let itemPosition = 0;

  for (
    const packItem of
      pack.catalogItems
  ) {
    const catalogItem =
      packItem.catalogItem;
    const resolvedRate = await resolveRate({ companyId: input.companyId, priceListId: quotePricing?.priceListId, pricingDate: quotePricing?.pricingDate, target: { catalogItemId: catalogItem.id }, db: tx });

    await tx.quoteItem.create({
      data: {
        quoteId:
          input.quoteId,

        groupId:
          group.id,

        sourceCatalogItemId:
          catalogItem.id,

        sourceResourceId:
          null,

        type:
          catalogItem.type ===
          "PRODUCT"
            ? "PRODUCT"
            : "SERVICE",

        operationalTypeSnapshot:
          catalogItem.type === "PRODUCT"
            ? catalogItem.operationalType
            : null,

        name:
          catalogItem.name,

        description:
          catalogItem.description,

        unit:
          catalogItem.unit,

        quantity:
          packItem.quantity,

        unitCost:
          catalogItem.cost ??
          0,

        unitPrice: resolvedRate?.price ?? Number(catalogItem.price ?? 0),
        pricingModeSnapshot: resolvedRate?.pricingMode ?? "PER_UNIT",
        pricingMultiplierSnapshot: 1,
        priceListNameSnapshot: resolvedRate?.priceListName ?? null,
        pricePeriodNameSnapshot: resolvedRate?.pricePeriodName ?? null,

        position:
          itemPosition,
      },
    });

    itemPosition += 1;
  }

  for (
    const packResource of
      pack.resources
  ) {
    const resource =
      packResource.resource;
    const resolvedRate = await resolveRate({ companyId: input.companyId, priceListId: quotePricing?.priceListId, pricingDate: quotePricing?.pricingDate, target: { resourceId: resource.id }, db: tx });

    await tx.quoteItem.create({
      data: {
        quoteId:
          input.quoteId,

        groupId:
          group.id,

        sourceCatalogItemId:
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
          packResource.quantity,

        unitCost:
          resource.cost ??
          0,

        unitPrice: resolvedRate?.price ?? Number(resource.price ?? 0),
        pricingModeSnapshot: resolvedRate?.pricingMode ?? "PER_UNIT",
        pricingMultiplierSnapshot: 1,
        priceListNameSnapshot: resolvedRate?.priceListName ?? null,
        pricePeriodNameSnapshot: resolvedRate?.pricePeriodName ?? null,

        position:
          itemPosition,
      },
    });

    itemPosition += 1;
  }

  let childPosition = 0;

  for (
    const relation of
      pack.childPacks
  ) {
    await createPackSnapshotRecursive(
      tx,
      {
        companyId:
          input.companyId,

        quoteId:
          input.quoteId,

        packId:
          relation.childPackId,

        quantity:
          Number(
            relation.quantity
          ),

        parentGroupId:
          group.id,

        position:
          childPosition,
      },
      nextPath
    );

    childPosition += 1;
  }

  return group;
}