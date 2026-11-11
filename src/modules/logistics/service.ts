import { LogisticsStatus, OperationStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { calculateOperationRequirements, calculateLoadedOperationRequirements } from "@/modules/operations/calculations";

type DbClient = Prisma.TransactionClient | typeof prisma;

export async function listLogisticsOperations(companyId: string) {
  const operations = await prisma.operation.findMany({
    where: {
      companyId,
      confirmedAt: { not: null },
      status: { notIn: [OperationStatus.CANCELLED] },
    },
    include: {
      client: { select: { id: true, name: true } },
      logisticsPreparationItems: true,
      groups: true,
      items: true,
    },
    orderBy: [{ startsAt: "asc" }, { createdAt: "desc" }],
  });

  return operations.map((operation) => {
    const requirements = calculateLoadedOperationRequirements(operation);
    const preparedByProduct = new Map(
      operation.logisticsPreparationItems.map((item) => [item.catalogItemId, Number(item.preparedQuantity)])
    );
    const products = requirements.products
      .filter((item) => item.sourceCatalogItemId)
      .map((item) => {
        const prepared = Math.min(preparedByProduct.get(item.sourceCatalogItemId!) ?? 0, item.quantity);
        return {
          catalogItemId: item.sourceCatalogItemId!,
          name: item.name,
          unit: item.unit,
          needed: item.quantity,
          prepared,
          pending: Math.max(0, item.quantity - prepared),
        };
      });

    return {
      id: operation.id,
      name: operation.name,
      status: operation.status,
      logisticsStatus: operation.logisticsStatus,
      startsAt: operation.startsAt?.toISOString() ?? null,
      endsAt: operation.endsAt?.toISOString() ?? null,
      client: operation.client,
      products,
      totals: {
        needed: products.reduce((sum, item) => sum + item.needed, 0),
        prepared: products.reduce((sum, item) => sum + item.prepared, 0),
        pending: products.reduce((sum, item) => sum + item.pending, 0),
      },
    };
  });
}

export async function startLogisticsPreparation(companyId: string, operationId: string) {
  return prisma.$transaction(async (tx) => {
    const operation = await getOperation(tx, companyId, operationId);
    assertCanPrepare(operation);
    if (operation.logisticsStatus === LogisticsStatus.PREPARED) return operation;
    return tx.operation.update({
      where: { id: operationId },
      data: { logisticsStatus: LogisticsStatus.IN_PREPARATION },
    });
  });
}

export async function setPreparedQuantity(
  companyId: string,
  operationId: string,
  catalogItemId: string,
  preparedQuantity: number
) {
  if (!Number.isFinite(preparedQuantity) || preparedQuantity < 0) {
    throw new Error("La cantidad preparada debe ser un número mayor o igual a cero.");
  }

  return prisma.$transaction(async (tx) => {
    const operation = await getOperation(tx, companyId, operationId);
    assertCanPrepare(operation);

    const requirements = await calculateOperationRequirements(companyId, operationId, tx);
    const products = requirements.products.filter((item) => item.sourceCatalogItemId);
    const requirement = products.find((item) => item.sourceCatalogItemId === catalogItemId);
    if (!requirement) {
      throw new Error("El producto no forma parte de las necesidades actuales de la Operación.");
    }
    if (preparedQuantity > requirement.quantity) {
      throw new Error(`No se pueden preparar más de ${requirement.quantity} unidades para este producto.`);
    }

    await tx.logisticsPreparationItem.upsert({
      where: { operationId_catalogItemId: { operationId, catalogItemId } },
      create: { companyId, operationId, catalogItemId, preparedQuantity },
      update: { preparedQuantity },
    });

    const rows = await tx.logisticsPreparationItem.findMany({
      where: { companyId, operationId },
    });
    const preparedMap = new Map(rows.map((row) => [row.catalogItemId, Number(row.preparedQuantity)]));
    const allPrepared = products.length > 0 && products.every((item) => {
      const prepared = preparedMap.get(item.sourceCatalogItemId!) ?? 0;
      return prepared >= item.quantity;
    });

    const nextStatus = allPrepared
      ? LogisticsStatus.PREPARED
      : LogisticsStatus.IN_PREPARATION;

    const updatedOperation = await tx.operation.update({
      where: { id: operationId },
      data: { logisticsStatus: nextStatus },
    });

    return { operation: updatedOperation, allPrepared };
  });
}

async function getOperation(db: DbClient, companyId: string, operationId: string) {
  const operation = await db.operation.findFirst({
    where: { id: operationId, companyId },
    select: { id: true, status: true, confirmedAt: true, logisticsStatus: true },
  });
  if (!operation) throw new Error("La Operación no existe o no pertenece a la empresa activa.");
  return operation;
}

function assertCanPrepare(operation: { status: OperationStatus; confirmedAt: Date | null }) {
  if (!operation.confirmedAt) throw new Error("La Operación debe estar confirmada antes de iniciar la preparación logística.");
  if (operation.status === OperationStatus.CANCELLED) throw new Error("Una Operación cancelada no puede prepararse.");
  if (operation.status === OperationStatus.COMPLETED) throw new Error("Una Operación completada ya no admite preparación logística.");
}
