import { prisma } from "@/lib/prisma";

import type {
  CreateResourceInput,
  UpdateResourceInput,
} from "./types";

export async function createResource(
  input: CreateResourceInput
) {
  return prisma.resource.create({
    data: {
      companyId: input.companyId,
      name: input.name.trim(),

      description:
        input.description?.trim() || null,

      type:
        input.type?.trim() || null,

      unit:
        input.unit?.trim() || null,

      cost:
        input.cost ?? null,
      
      price:
        input.price ?? null,

      capacity:
        input.capacity ?? null,

      capacityUnit:
        input.capacityUnit?.trim() || null,

      availableQuantity:
        input.availableQuantity ?? null,

      isActive: true,
    },
  });
}

export async function updateResource(
  input: UpdateResourceInput
) {
  return prisma.resource.update({
    where: {
      id: input.resourceId,
      companyId: input.companyId,
    },
    data: {
      name: input.name.trim(),

      description:
        input.description?.trim() || null,

      type:
        input.type?.trim() || null,

      unit:
        input.unit?.trim() || null,

      cost:
        input.cost ?? null,
      price:
        input.price ?? null,

      capacity:
        input.capacity ?? null,

      capacityUnit:
        input.capacityUnit?.trim() || null,

      availableQuantity:
        input.availableQuantity ?? null,

      isActive:
        input.isActive ?? true,
    },
  });
}

export async function toggleResourceStatus(
  companyId: string,
  resourceId: string,
  isActive: boolean
) {
  return prisma.resource.update({
    where: {
      id: resourceId,
      companyId,
    },
    data: {
      isActive,
    },
  });
}