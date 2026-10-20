import {
  Prisma,
} from "@/generated/prisma/client";

import {
  prisma,
} from "@/lib/prisma";

import type {
  CreateResourceInput,
  UpdateResourceInput,
} from "./types";

export async function createResource(
  input: CreateResourceInput
) {
  return prisma.resource.create({
    data: {
      companyId:
        input.companyId,

      name:
        input.name.trim(),

      description:
        input.description?.trim() ||
        null,

      type:
        input.type?.trim() ||
        null,

      unit:
        input.unit?.trim() ||
        null,

      cost:
        input.cost ??
        null,

      price:
        input.price ??
        null,

      capacity:
        input.capacity ??
        null,

      capacityUnit:
        input.capacityUnit?.trim() ||
        null,

      totalQuantity:
        input.totalQuantity !==
          undefined &&
        input.totalQuantity !==
          null
          ? new Prisma.Decimal(
              input.totalQuantity
            )
          : new Prisma.Decimal(1),

      releasePolicy:
        input.releasePolicy ??
        "AUTO",

      isActive: true,
    },
  });
}

export async function updateResource(
  input: UpdateResourceInput
) {
  const data: Prisma.ResourceUpdateInput = {
    name:
      input.name.trim(),

    description:
      input.description?.trim() ||
      null,

    type:
      input.type?.trim() ||
      null,

    unit:
      input.unit?.trim() ||
      null,

    cost:
      input.cost ??
      null,

    price:
      input.price ??
      null,

    capacity:
      input.capacity ??
      null,

    capacityUnit:
      input.capacityUnit?.trim() ||
      null,

    isActive:
      input.isActive ??
      true,
  };

  if (
    input.totalQuantity !==
      undefined &&
    input.totalQuantity !==
      null
  ) {
    data.totalQuantity =
      new Prisma.Decimal(
        input.totalQuantity
      );
  }

  if (
    input.releasePolicy !==
    undefined
  ) {
    data.releasePolicy =
      input.releasePolicy;
  }

  return prisma.resource.update({
    where: {
      id:
        input.resourceId,

      companyId:
        input.companyId,
    },

    data,
  });
}

export async function toggleResourceStatus(
  companyId: string,
  resourceId: string,
  isActive: boolean
) {
  return prisma.resource.update({
    where: {
      id:
        resourceId,

      companyId,
    },

    data: {
      isActive,
    },
  });
}
export async function deleteResource(
  companyId: string,
  resourceId: string
) {
  const resource = await prisma.resource.findFirst({
    where: { id: resourceId, companyId },
    select: {
      id: true,
      _count: {
        select: {
          packResources: true,
          quoteItems: true,
          operationItems: true,
          resourceReservations: true,
        },
      },
    },
  });

  if (!resource) {
    throw new Error("Recurso no encontrado.");
  }

  const used = Object.values(resource._count).some((count) => count > 0);

  if (used) {
    throw new Error(
      "No se puede eliminar este recurso porque ya fue utilizado en packs, presupuestos, operaciones o reservas. Podés desactivarlo para conservar el historial."
    );
  }

  return prisma.resource.delete({
    where: { id: resourceId, companyId },
  });
}

type ImportResourceRowInput = {
  name: string;
  description: string;
  type: string;
  unit: string;
  cost: number | null;
  price: number | null;
  capacity: number | null;
  capacityUnit: string;
  totalQuantity: number | null;
  releasePolicy: "AUTO" | "MANUAL";
  isActive: boolean;
};

export async function importResources(
  companyId: string,
  rows: ImportResourceRowInput[]
) {
  return prisma.$transaction(async (tx) => {
    let created = 0;
    let updated = 0;

    const existing = await tx.resource.findMany({
      where: { companyId },
    });

    const byName = new Map<string, typeof existing>();

    for (const resource of existing) {
      const key = resource.name.trim().toLocaleLowerCase("es-AR");
      const list = byName.get(key) ?? [];
      list.push(resource);
      byName.set(key, list);
    }

    for (const row of rows) {
      const normalizedName = row.name.trim();
      const key = normalizedName.toLocaleLowerCase("es-AR");
      const matches = byName.get(key) ?? [];

      if (matches.length > 1) {
        throw new Error(
          `Hay más de un recurso llamado “${normalizedName}”. Renombrá los duplicados antes de importar para evitar una actualización ambigua.`
        );
      }

      const commonData = {
        name: normalizedName,
        description: row.description.trim() || null,
        type: row.type.trim() || null,
        unit: row.unit.trim() || null,
        cost: row.cost ?? null,
        price: row.price ?? null,
        capacity: row.capacity ?? null,
        capacityUnit: row.capacityUnit.trim() || null,
        releasePolicy: row.releasePolicy,
        isActive: row.isActive,
      };

      if (matches.length === 1) {
        await tx.resource.update({
          where: { id: matches[0].id },
          data: {
            ...commonData,
            ...(row.totalQuantity !== null
              ? { totalQuantity: new Prisma.Decimal(row.totalQuantity) }
              : {}),
          },
        });
        updated++;
      } else {
        const resource = await tx.resource.create({
          data: {
            companyId,
            ...commonData,
            totalQuantity: new Prisma.Decimal(row.totalQuantity ?? 1),
          },
        });
        created++;
        byName.set(key, [resource]);
      }
    }

    return {
      total: rows.length,
      created,
      updated,
    };
  });
}
