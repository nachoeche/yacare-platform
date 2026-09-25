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