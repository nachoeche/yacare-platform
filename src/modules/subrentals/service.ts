import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type SubrentalStatus = "DRAFT" | "CONFIRMED" | "CANCELLED" | "COMPLETED";

type SubrentalInput = {
  catalogItemId: string;
  operationId?: string | null;
  supplierId?: string | null;
  providerName: string;
  quantity: number;
  startsAt: string | Date;
  endsAt: string | Date;
  totalCost: number;
  notes?: string | null;
};

function toDate(value: string | Date, label: string) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`${label} no es válida.`);
  }
  return date;
}

function validateInput(input: SubrentalInput) {
  const providerName = input.providerName.trim();
  const quantity = Number(input.quantity);
  const totalCost = Number(input.totalCost);
  const startsAt = toDate(input.startsAt, "La fecha de inicio");
  const endsAt = toDate(input.endsAt, "La fecha de fin");

  if (!providerName && !input.supplierId) throw new Error("El proveedor es obligatorio.");
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("La cantidad debe ser mayor a cero.");
  }
  if (!Number.isFinite(totalCost) || totalCost < 0) {
    throw new Error("El costo no puede ser negativo.");
  }
  if (endsAt <= startsAt) {
    throw new Error("La fecha de fin debe ser posterior a la fecha de inicio.");
  }

  return {
    providerName,
    quantity,
    totalCost,
    startsAt,
    endsAt,
    notes: input.notes?.trim() || null,
    operationId: input.operationId || null,
  };
}

async function validateReferences(
  tx: Prisma.TransactionClient | typeof prisma,
  companyId: string,
  catalogItemId: string,
  operationId: string | null,
  supplierId: string | null
) {
  const [item, operation, supplier] = await Promise.all([
    tx.catalogItem.findFirst({
      where: {
        id: catalogItemId,
        companyId,
        type: "PRODUCT",
        operationalType: "RETURNABLE",
        isActive: true,
      },
      select: { id: true },
    }),
    operationId
      ? tx.operation.findFirst({
          where: { id: operationId, companyId },
          select: { id: true },
        })
      : Promise.resolve(null),
    supplierId
      ? tx.supplier.findFirst({
          where: { id: supplierId, companyId, status: "ACTIVE" },
          select: { id: true, legalName: true, tradeName: true },
        })
      : Promise.resolve(null),
  ]);

  if (!item) {
    throw new Error("El producto no existe, está inactivo o no es retornable.");
  }
  if (operationId && !operation) {
    throw new Error("La operación relacionada no existe o pertenece a otra empresa.");
  }
  if (supplierId && !supplier) {
    throw new Error("El proveedor seleccionado no existe, está inactivo o pertenece a otra empresa.");
  }
  return { supplier };
}

async function lockProduct(
  tx: Prisma.TransactionClient,
  companyId: string,
  catalogItemId: string
) {
  const key = `product:${companyId}:${catalogItemId}`;
  await tx.$queryRaw`
    SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))
  `;
}

function serializeSubrental<T extends {
  quantity: Prisma.Decimal;
  totalCost: Prisma.Decimal;
  startsAt: Date;
  endsAt: Date;
  createdAt: Date;
  updatedAt: Date;
}>(item: T) {
  return {
    ...item,
    quantity: Number(item.quantity),
    totalCost: Number(item.totalCost),
    startsAt: item.startsAt.toISOString(),
    endsAt: item.endsAt.toISOString(),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

const include = {
  catalogItem: {
    select: { id: true, name: true, sku: true, unit: true },
  },
  supplier: { select: { id: true, legalName: true, tradeName: true, status: true } },
  operation: {
    select: { id: true, name: true, status: true, startsAt: true, endsAt: true },
  },
} satisfies Prisma.SubrentalInclude;

export async function listSubrentals(companyId: string) {
  const items = await prisma.subrental.findMany({
    where: { companyId },
    include,
    orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
  });

  return items.map((item) => ({
    ...serializeSubrental(item),
    operation: item.operation
      ? {
          ...item.operation,
          startsAt: item.operation.startsAt?.toISOString() ?? null,
          endsAt: item.operation.endsAt?.toISOString() ?? null,
        }
      : null,
  }));
}

export async function getSubrentalOptions(companyId: string) {
  const [products, operations, suppliers] = await Promise.all([
    prisma.catalogItem.findMany({
      where: {
        companyId,
        type: "PRODUCT",
        operationalType: "RETURNABLE",
        isActive: true,
      },
      select: { id: true, name: true, sku: true, unit: true },
      orderBy: { name: "asc" },
    }),
    prisma.operation.findMany({
      where: {
        companyId,
        status: { in: ["DRAFT", "PLANNED", "IN_PREPARATION", "IN_PROGRESS"] },
      },
      select: { id: true, name: true, status: true, startsAt: true, endsAt: true },
      orderBy: [{ startsAt: "asc" }, { createdAt: "desc" }],
    }),
    prisma.supplier.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, legalName: true, tradeName: true, classification: true },
      orderBy: { legalName: "asc" },
    }),
  ]);

  return {
    products,
    suppliers,
    operations: operations.map((operation) => ({
      ...operation,
      startsAt: operation.startsAt?.toISOString() ?? null,
      endsAt: operation.endsAt?.toISOString() ?? null,
    })),
  };
}

export async function createSubrental(companyId: string, input: SubrentalInput) {
  const values = validateInput(input);

  return prisma.$transaction(async (tx) => {
    const supplierId = input.supplierId || null;
    const { supplier } = await validateReferences(tx, companyId, input.catalogItemId, values.operationId, supplierId);
    const providerName = supplier ? (supplier.tradeName || supplier.legalName) : values.providerName;

    const created = await tx.subrental.create({
      data: {
        companyId,
        catalogItemId: input.catalogItemId,
        operationId: values.operationId,
        supplierId,
        providerName,
        quantity: new Prisma.Decimal(values.quantity),
        startsAt: values.startsAt,
        endsAt: values.endsAt,
        totalCost: new Prisma.Decimal(values.totalCost),
        notes: values.notes,
        status: "DRAFT",
      },
      include,
    });

    return serializeSubrental(created);
  });
}

export async function updateDraftSubrental(
  companyId: string,
  id: string,
  input: SubrentalInput
) {
  const values = validateInput(input);

  return prisma.$transaction(async (tx) => {
    const current = await tx.subrental.findFirst({ where: { id, companyId } });
    if (!current) throw new Error("El subalquiler no existe.");
    if (current.status !== "DRAFT") {
      throw new Error("Solo se pueden editar subalquileres en borrador.");
    }

    const supplierId = input.supplierId || null;
    const { supplier } = await validateReferences(tx, companyId, input.catalogItemId, values.operationId, supplierId);
    const providerName = supplier ? (supplier.tradeName || supplier.legalName) : values.providerName;

    const updated = await tx.subrental.update({
      where: { id },
      data: {
        catalogItemId: input.catalogItemId,
        operationId: values.operationId,
        supplierId,
        providerName,
        quantity: new Prisma.Decimal(values.quantity),
        startsAt: values.startsAt,
        endsAt: values.endsAt,
        totalCost: new Prisma.Decimal(values.totalCost),
        notes: values.notes,
      },
      include,
    });

    return serializeSubrental(updated);
  });
}

const allowedTransitions: Record<SubrentalStatus, readonly SubrentalStatus[]> = {
  DRAFT: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  CANCELLED: [],
  COMPLETED: [],
};

export async function changeSubrentalStatus(
  companyId: string,
  id: string,
  status: SubrentalStatus
) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.subrental.findFirst({ where: { id, companyId } });
    if (!current) throw new Error("El subalquiler no existe.");

    if (!allowedTransitions[current.status].includes(status)) {
      throw new Error(`No se puede pasar de ${current.status} a ${status}.`);
    }

    await lockProduct(tx, companyId, current.catalogItemId);

    if (status === "CONFIRMED") {
      const item = await tx.catalogItem.findFirst({
        where: {
          id: current.catalogItemId,
          companyId,
          type: "PRODUCT",
          operationalType: "RETURNABLE",
          isActive: true,
        },
        select: { id: true },
      });

      if (!item) {
        throw new Error("El producto ya no está disponible como retornable activo.");
      }

      if (current.operationId) {
        const operation = await tx.operation.findFirst({
          where: { id: current.operationId, companyId },
          select: { startsAt: true, endsAt: true },
        });

        if (!operation) {
          throw new Error("La operación relacionada ya no existe.");
        }

        if (!operation.startsAt || !operation.endsAt) {
          throw new Error("La operación relacionada debe tener un intervalo definido antes de confirmar el subalquiler.");
        }

        const overlaps = current.startsAt < operation.endsAt && current.endsAt > operation.startsAt;
        if (!overlaps) {
          throw new Error("El período del subalquiler no se superpone con la operación relacionada.");
        }
      }
    }

    if (current.status === "CONFIRMED" && status === "CANCELLED") {
      const blockingReservations = await tx.productReservation.count({
        where: {
          companyId,
          catalogItemId: current.catalogItemId,
          status: "RESERVED",
          ...(current.operationId ? { operationId: current.operationId } : {}),
          OR: [
            { startsAt: null },
            { endsAt: null },
            {
              startsAt: { lt: current.endsAt },
              endsAt: { gt: current.startsAt },
            },
          ],
        },
      });

      if (blockingReservations > 0) {
        throw new Error("No se puede cancelar el subalquiler mientras existan reservas activas que se superponen con su período.");
      }
    }

    if (current.status === "CONFIRMED" && status === "COMPLETED" && current.endsAt > new Date()) {
      throw new Error("El subalquiler no puede completarse antes de finalizar su período.");
    }

    const updated = await tx.subrental.update({
      where: { id },
      data: { status },
      include,
    });

    return serializeSubrental(updated);
  });
}

export async function deleteDraftSubrental(companyId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.subrental.findFirst({ where: { id, companyId } });
    if (!current) throw new Error("El subalquiler no existe.");
    if (current.status !== "DRAFT") {
      throw new Error("Solo se pueden eliminar subalquileres en borrador.");
    }
    await tx.subrental.delete({ where: { id } });
    return { id };
  });
}
