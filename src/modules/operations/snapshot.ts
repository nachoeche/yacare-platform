import {
  Prisma,
} from "@/generated/prisma/client";

type TransactionClient =
  Prisma.TransactionClient;

type CreateOperationFromQuoteSnapshotInput = {
  tx: TransactionClient;

  companyId: string;
  quoteId: string;
  operationId: string;
};

type CreatePackOperationSnapshotInput = {
  tx: TransactionClient;

  companyId: string;
  operationId: string;

  packId: string;
  quantity: number;

  parentGroupId?: string | null;

  path?: Set<string>;
};

export async function createOperationFromQuoteSnapshot(
  input: CreateOperationFromQuoteSnapshotInput
) {
  const {
    tx,
    companyId,
    quoteId,
    operationId,
  } = input;

  const quote =
    await tx.quote.findFirst({
      where: {
        id: quoteId,
        companyId,
      },

      include: {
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

  if (!quote) {
    throw new Error(
      "El presupuesto no existe o no pertenece a la empresa activa."
    );
  }

  const groupIdMap =
    new Map<string, string>();

  const pendingGroups = [
    ...quote.groups,
  ];

  let safetyCounter = 0;

  while (pendingGroups.length > 0) {
    safetyCounter += 1;

    if (safetyCounter > 10000) {
      throw new Error(
        "No se pudo resolver la estructura de grupos del presupuesto."
      );
    }

    let createdInIteration = false;

    for (
      let index = pendingGroups.length - 1;
      index >= 0;
      index -= 1
    ) {
      const group =
        pendingGroups[index];

      const canCreate =
        group.parentGroupId === null ||
        groupIdMap.has(
          group.parentGroupId
        );

      if (!canCreate) {
        continue;
      }

      const createdGroup =
        await tx.operationGroup.create({
          data: {
            operationId,

            sourceQuoteGroupId:
              group.id,

            sourcePackId:
              group.sourcePackId,

            parentGroupId:
              group.parentGroupId
                ? groupIdMap.get(
                    group.parentGroupId
                  ) ?? null
                : null,

            name:
              group.name,

            description:
              group.description,

            quantity:
              group.quantity,

            position:
              group.position,
          },
        });

      groupIdMap.set(
        group.id,
        createdGroup.id
      );

      pendingGroups.splice(
        index,
        1
      );

      createdInIteration = true;
    }

    if (!createdInIteration) {
      throw new Error(
        "La jerarquía de grupos del presupuesto es inválida."
      );
    }
  }

  for (const item of quote.items) {
    await tx.operationItem.create({
      data: {
        operationId,

        groupId:
          item.groupId
            ? groupIdMap.get(
                item.groupId
              ) ?? null
            : null,

        sourceQuoteItemId:
          item.id,

        sourceCatalogItemId:
          item.sourceCatalogItemId,

        sourceResourceId:
          item.sourceResourceId,

        type:
          item.type,

        operationalTypeSnapshot:
          item.operationalTypeSnapshot,

        name:
          item.name,

        description:
          item.description,

        unit:
          item.unit,

        quantity:
          item.quantity,

        unitCost:
          item.unitCost,

        position:
          item.position,
      },
    });
  }
}

export async function createPackOperationSnapshot(
  input: CreatePackOperationSnapshotInput
) {
  const {
    tx,
    companyId,
    operationId,
    packId,
    quantity,
    parentGroupId = null,
  } = input;

  if (
    !Number.isFinite(quantity) ||
    quantity <= 0
  ) {
    throw new Error(
      "La cantidad del Pack debe ser mayor a cero."
    );
  }

  const path =
    input.path ??
    new Set<string>();

  if (path.has(packId)) {
    throw new Error(
      "Se detectó una referencia circular entre Packs."
    );
  }

  const nextPath =
    new Set(path);

  nextPath.add(packId);

  const pack =
    await tx.pack.findFirst({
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
      },
    });

  if (!pack) {
    throw new Error(
      "El Pack no existe o no pertenece a la empresa activa."
    );
  }

  const group =
    await tx.operationGroup.create({
      data: {
        operationId,

        sourcePackId:
          pack.id,

        parentGroupId,

        name:
          pack.name,

        description:
          pack.description,

        quantity,

        position: 0,
      },
    });

  let position = 0;

  for (
    const packItem
    of pack.catalogItems
  ) {
    const item =
      packItem.catalogItem;

    await tx.operationItem.create({
      data: {
        operationId,

        groupId:
          group.id,

        sourceCatalogItemId:
          item.id,

        type:
          item.type,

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
          packItem.quantity,

        unitCost:
          item.cost ?? 0,

        position,
      },
    });

    position += 1;
  }

  for (
    const packResource
    of pack.resources
  ) {
    const resource =
      packResource.resource;

    await tx.operationItem.create({
      data: {
        operationId,

        groupId:
          group.id,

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
          resource.cost ?? 0,

        position,
      },
    });

    position += 1;
  }

  for (
    const packPack
    of pack.childPacks
  ) {
    await createPackOperationSnapshot({
      tx,

      companyId,
      operationId,

      packId:
        packPack.childPackId,

      quantity:
        Number(
          packPack.quantity
        ),

      parentGroupId:
        group.id,

      path:
        nextPath,
    });
  }

  return group;
}