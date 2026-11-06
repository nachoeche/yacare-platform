import { prisma } from "@/lib/prisma";
import type { ClientModuleDb } from "./db";

import type {
  CreateClientInput,
  UpdateClientInput,
} from "./types";

export async function createClient(
  input: CreateClientInput,
  db: ClientModuleDb = prisma
) {
  return db.client.create({
    data: {
      companyId: input.companyId,
      name: input.name.trim(),
      legalName:
        input.legalName?.trim() || null,
      taxId:
        input.taxId?.trim() || null,
      email:
        input.email?.trim() || null,
      phone:
        input.phone?.trim() || null,
      address:
        input.address?.trim() || null,
      city:
        input.city?.trim() || null,
      notes:
        input.notes?.trim() || null,
      isActive: true,
    },
  });
}

export async function updateClient(
  input: UpdateClientInput,
  db: ClientModuleDb = prisma
) {
  return db.client.update({
    where: {
      id: input.clientId,
      companyId: input.companyId,
    },
    data: {
      name: input.name.trim(),
      legalName:
        input.legalName?.trim() || null,
      taxId:
        input.taxId?.trim() || null,
      email:
        input.email?.trim() || null,
      phone:
        input.phone?.trim() || null,
      address:
        input.address?.trim() || null,
      city:
        input.city?.trim() || null,
      notes:
        input.notes?.trim() || null,
      isActive:
        input.isActive ?? true,
    },
  });
}

export async function toggleClientStatus(
  companyId: string,
  clientId: string,
  isActive: boolean,
  db: ClientModuleDb = prisma
) {
  return db.client.update({
    where: {
      id: clientId,
      companyId,
    },
    data: {
      isActive,
    },
  });
}
export async function deleteClient(
  companyId: string,
  clientId: string,
  db: ClientModuleDb = prisma
) {
  const client = await db.client.findFirst({
    where: { id: clientId, companyId },
    select: {
      id: true,
      _count: {
        select: {
          quotes: true,
          operations: true,
          payments: true,
          guarantees: true,
          invoices: true,
          accountEntries: true,
        },
      },
    },
  });

  if (!client) {
    throw new Error("Cliente no encontrado.");
  }

  if (client._count.quotes > 0 || client._count.operations > 0 || client._count.payments > 0 || client._count.guarantees > 0 || client._count.invoices > 0 || client._count.accountEntries > 0) {
    throw new Error(
      "No se puede eliminar este cliente porque ya posee historial comercial, operativo o financiero. Podés desactivarlo para conservar la trazabilidad."
    );
  }

  return db.client.delete({
    where: { id: clientId, companyId },
  });
}
