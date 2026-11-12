import { Prisma, PurchaseOrderStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { pageQuery } from "@/lib/server-pagination";
import { registerStockMovementInTransaction } from "@/modules/stock/actions";

type Db = Prisma.TransactionClient | typeof prisma;

type PurchaseItemInput = {
  catalogItemId: string;
  quantity: number;
  unitCost: number;
};

type ReceiptItemInput = {
  purchaseOrderItemId: string;
  quantity: number;
};

const EPSILON = 0.000001;

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function positive(value: unknown, label: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) throw new Error(`${label} debe ser mayor a cero.`);
  return parsed;
}

function nonNegative(value: unknown, label: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`${label} no puede ser negativo.`);
  return parsed;
}

async function nextDocumentNumber(
  tx: Prisma.TransactionClient,
  companyId: string,
  kind: "PO" | "GR"
) {
  const lockKey = `purchasing-number:${kind}:${companyId}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`;

  const aggregate = kind === "PO"
    ? await tx.purchaseOrder.aggregate({ where: { companyId }, _max: { sequenceNumber: true } })
    : await tx.goodsReceipt.aggregate({ where: { companyId }, _max: { sequenceNumber: true } });

  const sequenceNumber = (aggregate._max.sequenceNumber ?? 0) + 1;
  return {
    sequenceNumber,
    number: `${kind}-${String(sequenceNumber).padStart(8, "0")}`,
  };
}

async function lockCatalogItem(tx: Prisma.TransactionClient, companyId: string, catalogItemId: string) {
  const key = `product:${companyId}:${catalogItemId}`;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

export async function purchasingOptions(companyId: string) {
  const [suppliers, products] = await Promise.all([
    prisma.supplier.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, legalName: true, tradeName: true, taxId: true },
      orderBy: { legalName: "asc" },
    }),
    prisma.catalogItem.findMany({
      where: { companyId, type: "PRODUCT", isActive: true },
      select: {
        id: true,
        name: true,
        sku: true,
        unit: true,
        cost: true,
        operationalType: true,
        trackStock: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return { suppliers, products };
}

export async function listPurchaseOrders(companyId: string, page?: number, q = "") {
  const orders = await prisma.purchaseOrder.findMany({
    where: { companyId, ...(q ? { OR: [
      { number: { contains: q, mode: "insensitive" as const } },
      { supplierNameSnapshot: { contains: q, mode: "insensitive" as const } },
      { supplierTaxIdSnapshot: { contains: q, mode: "insensitive" as const } },
    ] } : {}) },
    include: {
      supplier: { select: { id: true, legalName: true, tradeName: true } },
      items: { orderBy: { createdAt: "asc" } },
      receipts: {
        include: { items: true },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: [{ orderDate: "desc" }, { sequenceNumber: "desc" }, { id: "asc" }],
    ...(page ? pageQuery(page) : {}),
  });

  return orders.map((order) => {
    const confirmedReceipts = order.receipts.filter((receipt) => receipt.status === "CONFIRMED");
    const receivedByItem = new Map<string, number>();
    for (const receipt of confirmedReceipts) {
      for (const item of receipt.items) {
        receivedByItem.set(
          item.purchaseOrderItemId,
          (receivedByItem.get(item.purchaseOrderItemId) ?? 0) + Number(item.quantity)
        );
      }
    }

    return {
      ...order,
      items: order.items.map((item) => ({
        ...item,
        receivedQuantity: receivedByItem.get(item.id) ?? 0,
      })),
    };
  });
}

export async function createPurchaseOrder(
  companyId: string,
  input: Record<string, unknown>
) {
  const supplierId = text(input.supplierId);
  if (!supplierId) throw new Error("El proveedor es obligatorio.");

  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (!rawItems.length) throw new Error("La orden debe tener al menos un producto.");

  const items = rawItems.map((raw) => {
    const item = raw as Record<string, unknown>;
    const catalogItemId = text(item.catalogItemId);
    if (!catalogItemId) throw new Error("Todos los ítems deben tener producto.");
    return {
      catalogItemId,
      quantity: positive(item.quantity, "La cantidad"),
      unitCost: nonNegative(item.unitCost, "El costo unitario"),
    } satisfies PurchaseItemInput;
  });

  const supplier = await prisma.supplier.findFirst({
    where: { id: supplierId, companyId, status: "ACTIVE" },
    select: { id: true, legalName: true, taxId: true },
  });
  if (!supplier) throw new Error("El proveedor no existe o está inactivo.");

  const uniqueIds = [...new Set(items.map((item) => item.catalogItemId))];
  if (uniqueIds.length !== items.length) {
    throw new Error("No repitas el mismo producto en una orden. Ajustá su cantidad en una única línea.");
  }

  const products = await prisma.catalogItem.findMany({
    where: { companyId, id: { in: uniqueIds }, type: "PRODUCT", isActive: true },
    select: { id: true, name: true, sku: true, unit: true },
  });
  if (products.length !== uniqueIds.length) throw new Error("Uno o más productos no existen o están inactivos.");
  const productMap = new Map(products.map((product) => [product.id, product]));

  return prisma.$transaction(async (tx) => {
    const document = await nextDocumentNumber(tx, companyId, "PO");
    return tx.purchaseOrder.create({
      data: {
        companyId,
        supplierId: supplier.id,
        ...document,
        orderDate: input.orderDate ? new Date(String(input.orderDate)) : new Date(),
        expectedAt: input.expectedAt ? new Date(String(input.expectedAt)) : null,
        currency: text(input.currency) ?? "ARS",
        supplierNameSnapshot: supplier.legalName,
        supplierTaxIdSnapshot: supplier.taxId,
        notes: text(input.notes),
        items: {
          create: items.map((item) => {
            const product = productMap.get(item.catalogItemId)!;
            return {
              catalogItemId: item.catalogItemId,
              descriptionSnapshot: product.name,
              skuSnapshot: product.sku,
              unitSnapshot: product.unit,
              quantity: item.quantity,
              unitCost: item.unitCost,
            };
          }),
        },
      },
      include: { items: true, supplier: true, receipts: true },
    });
  });
}

export async function updatePurchaseOrder(
  companyId: string,
  purchaseOrderId: string,
  input: Record<string, unknown>
) {
  const current = await prisma.purchaseOrder.findFirst({
    where: { id: purchaseOrderId, companyId },
    include: { items: true },
  });
  if (!current) throw new Error("La orden de compra no existe.");
  if (current.status !== "DRAFT") throw new Error("Solo pueden editarse órdenes en borrador.");

  const supplierId = text(input.supplierId) ?? current.supplierId;
  const supplier = await prisma.supplier.findFirst({
    where: { id: supplierId, companyId, status: "ACTIVE" },
    select: { id: true, legalName: true, taxId: true },
  });
  if (!supplier) throw new Error("El proveedor no existe o está inactivo.");

  const rawItems = Array.isArray(input.items) ? input.items : null;
  let items: PurchaseItemInput[] | null = null;
  let productMap = new Map<string, { id: string; name: string; sku: string | null; unit: string | null }>();

  if (rawItems) {
    if (!rawItems.length) throw new Error("La orden debe tener al menos un producto.");
    items = rawItems.map((raw) => {
      const item = raw as Record<string, unknown>;
      const catalogItemId = text(item.catalogItemId);
      if (!catalogItemId) throw new Error("Todos los ítems deben tener producto.");
      return {
        catalogItemId,
        quantity: positive(item.quantity, "La cantidad"),
        unitCost: nonNegative(item.unitCost, "El costo unitario"),
      };
    });
    const uniqueIds = [...new Set(items.map((item) => item.catalogItemId))];
    if (uniqueIds.length !== items.length) throw new Error("No repitas el mismo producto en una orden.");
    const products = await prisma.catalogItem.findMany({
      where: { companyId, id: { in: uniqueIds }, type: "PRODUCT", isActive: true },
      select: { id: true, name: true, sku: true, unit: true },
    });
    if (products.length !== uniqueIds.length) throw new Error("Uno o más productos no existen o están inactivos.");
    productMap = new Map(products.map((product) => [product.id, product]));
  }

  return prisma.$transaction(async (tx) => {
    if (items) {
      await tx.purchaseOrderItem.deleteMany({ where: { purchaseOrderId } });
    }
    return tx.purchaseOrder.update({
      where: { id: purchaseOrderId },
      data: {
        supplierId: supplier.id,
        supplierNameSnapshot: supplier.legalName,
        supplierTaxIdSnapshot: supplier.taxId,
        orderDate: input.orderDate ? new Date(String(input.orderDate)) : current.orderDate,
        expectedAt: input.expectedAt === undefined ? current.expectedAt : input.expectedAt ? new Date(String(input.expectedAt)) : null,
        currency: input.currency === undefined ? current.currency : text(input.currency) ?? "ARS",
        notes: input.notes === undefined ? current.notes : text(input.notes),
        ...(items
          ? {
              items: {
                create: items.map((item) => {
                  const product = productMap.get(item.catalogItemId)!;
                  return {
                    catalogItemId: item.catalogItemId,
                    descriptionSnapshot: product.name,
                    skuSnapshot: product.sku,
                    unitSnapshot: product.unit,
                    quantity: item.quantity,
                    unitCost: item.unitCost,
                  };
                }),
              },
            }
          : {}),
      },
      include: { items: true, supplier: true, receipts: true },
    });
  });
}

export async function sendPurchaseOrder(companyId: string, purchaseOrderId: string) {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: purchaseOrderId, companyId },
    include: { items: true },
  });
  if (!order) throw new Error("La orden de compra no existe.");
  if (order.status !== "DRAFT") throw new Error("Solo una orden en borrador puede enviarse.");
  if (!order.items.length) throw new Error("La orden no tiene ítems.");
  return prisma.purchaseOrder.update({
    where: { id: purchaseOrderId },
    data: { status: "SENT", sentAt: new Date() },
  });
}

export async function cancelPurchaseOrder(companyId: string, purchaseOrderId: string) {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: purchaseOrderId, companyId },
    include: { receipts: { select: { id: true } } },
  });
  if (!order) throw new Error("La orden de compra no existe.");
  if (!["DRAFT", "SENT"].includes(order.status)) throw new Error("La orden ya no puede cancelarse.");
  if (order.receipts.length) throw new Error("No puede cancelarse una orden que ya posee recepciones. Eliminá primero los borradores pendientes.");
  return prisma.purchaseOrder.update({
    where: { id: purchaseOrderId },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
}

export async function deletePurchaseOrder(companyId: string, purchaseOrderId: string) {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: purchaseOrderId, companyId },
    include: { receipts: { select: { id: true } } },
  });
  if (!order) throw new Error("La orden de compra no existe.");
  if (order.status !== "DRAFT" || order.receipts.length) {
    throw new Error("Solo pueden eliminarse órdenes en borrador sin recepciones.");
  }
  return prisma.purchaseOrder.delete({ where: { id: purchaseOrderId } });
}

export async function createGoodsReceipt(
  companyId: string,
  purchaseOrderId: string,
  input: Record<string, unknown>
) {
  const order = await prisma.purchaseOrder.findFirst({
    where: { id: purchaseOrderId, companyId },
    include: {
      items: true,
      receipts: { where: { status: "CONFIRMED" }, include: { items: true } },
    },
  });
  if (!order) throw new Error("La orden de compra no existe.");
  if (!["SENT", "PARTIALLY_RECEIVED"].includes(order.status)) {
    throw new Error("La orden debe estar enviada y pendiente de recepción.");
  }

  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (!rawItems.length) throw new Error("La recepción debe incluir al menos un producto.");
  const items = rawItems.map((raw) => {
    const item = raw as Record<string, unknown>;
    const purchaseOrderItemId = text(item.purchaseOrderItemId);
    if (!purchaseOrderItemId) throw new Error("La línea de orden es obligatoria.");
    return { purchaseOrderItemId, quantity: positive(item.quantity, "La cantidad recibida") } satisfies ReceiptItemInput;
  });
  const uniqueIds = [...new Set(items.map((item) => item.purchaseOrderItemId))];
  if (uniqueIds.length !== items.length) throw new Error("No repitas una línea de orden en la misma recepción.");

  const orderedMap = new Map(order.items.map((item) => [item.id, item]));
  const receivedMap = new Map<string, number>();
  for (const receipt of order.receipts) {
    for (const item of receipt.items) {
      receivedMap.set(item.purchaseOrderItemId, (receivedMap.get(item.purchaseOrderItemId) ?? 0) + Number(item.quantity));
    }
  }

  for (const item of items) {
    const ordered = orderedMap.get(item.purchaseOrderItemId);
    if (!ordered) throw new Error("Una línea no pertenece a la orden de compra.");
    const remaining = Number(ordered.quantity) - (receivedMap.get(ordered.id) ?? 0);
    if (item.quantity - remaining > EPSILON) {
      throw new Error(`La recepción de ${ordered.descriptionSnapshot} supera el saldo pendiente (${remaining}).`);
    }
  }

  return prisma.$transaction(async (tx) => {
    const document = await nextDocumentNumber(tx, companyId, "GR");
    return tx.goodsReceipt.create({
      data: {
        companyId,
        purchaseOrderId: order.id,
        supplierId: order.supplierId,
        ...document,
        supplierNameSnapshot: order.supplierNameSnapshot,
        receivedAt: input.receivedAt ? new Date(String(input.receivedAt)) : new Date(),
        notes: text(input.notes),
        items: {
          create: items.map((item) => {
            const ordered = orderedMap.get(item.purchaseOrderItemId)!;
            return {
              purchaseOrderItemId: ordered.id,
              catalogItemId: ordered.catalogItemId,
              descriptionSnapshot: ordered.descriptionSnapshot,
              quantity: item.quantity,
              unitCostSnapshot: ordered.unitCost,
            };
          }),
        },
      },
      include: { items: true },
    });
  });
}

export async function deleteGoodsReceipt(companyId: string, receiptId: string) {
  const receipt = await prisma.goodsReceipt.findFirst({ where: { id: receiptId, companyId } });
  if (!receipt) throw new Error("La recepción no existe.");
  if (receipt.status !== "DRAFT") throw new Error("Una recepción confirmada es inmutable.");
  return prisma.goodsReceipt.delete({ where: { id: receiptId } });
}

async function updatePurchaseOrderReceiptStatus(
  tx: Prisma.TransactionClient,
  purchaseOrderId: string
) {
  const order = await tx.purchaseOrder.findUnique({
    where: { id: purchaseOrderId },
    include: {
      items: true,
      receipts: { where: { status: "CONFIRMED" }, include: { items: true } },
    },
  });
  if (!order) throw new Error("La orden de compra no existe.");

  const receivedMap = new Map<string, number>();
  for (const receipt of order.receipts) {
    for (const item of receipt.items) {
      receivedMap.set(item.purchaseOrderItemId, (receivedMap.get(item.purchaseOrderItemId) ?? 0) + Number(item.quantity));
    }
  }
  const anyReceived = [...receivedMap.values()].some((quantity) => quantity > EPSILON);
  const allReceived = order.items.every(
    (item) => (receivedMap.get(item.id) ?? 0) + EPSILON >= Number(item.quantity)
  );

  const status: PurchaseOrderStatus = allReceived
    ? PurchaseOrderStatus.RECEIVED
    : anyReceived
      ? PurchaseOrderStatus.PARTIALLY_RECEIVED
      : PurchaseOrderStatus.SENT;

  await tx.purchaseOrder.update({ where: { id: purchaseOrderId }, data: { status } });
  return status;
}

export async function confirmGoodsReceipt(companyId: string, receiptId: string) {
  return prisma.$transaction(async (tx) => {
    const receiptLock = `goods-receipt:${companyId}:${receiptId}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${receiptLock}, 0))`;

    const receiptRef = await tx.goodsReceipt.findFirst({
      where: { id: receiptId, companyId },
      select: { purchaseOrderId: true },
    });
    if (!receiptRef) throw new Error("La recepción no existe.");

    const orderLock = `purchase-order-receipt:${companyId}:${receiptRef.purchaseOrderId}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${orderLock}, 0))`;

    const receipt = await tx.goodsReceipt.findFirst({
      where: { id: receiptId, companyId },
      include: {
        items: true,
        purchaseOrder: {
          include: {
            items: true,
            receipts: {
              where: { status: "CONFIRMED", id: { not: receiptId } },
              include: { items: true },
            },
          },
        },
      },
    });
    if (!receipt) throw new Error("La recepción no existe.");
    if (receipt.status !== "DRAFT") throw new Error("La recepción ya fue confirmada.");
    if (!["SENT", "PARTIALLY_RECEIVED"].includes(receipt.purchaseOrder.status)) {
      throw new Error("La orden ya no admite recepciones.");
    }

    const orderedMap = new Map(receipt.purchaseOrder.items.map((item) => [item.id, item]));
    const previousReceived = new Map<string, number>();
    for (const previous of receipt.purchaseOrder.receipts) {
      for (const item of previous.items) {
        previousReceived.set(item.purchaseOrderItemId, (previousReceived.get(item.purchaseOrderItemId) ?? 0) + Number(item.quantity));
      }
    }

    const catalogIds = [...new Set(receipt.items.map((item) => item.catalogItemId))];
    const catalog = await tx.catalogItem.findMany({
      where: { companyId, id: { in: catalogIds }, type: "PRODUCT" },
      select: { id: true, name: true, trackStock: true, operationalType: true },
    });
    if (catalog.length !== catalogIds.length) throw new Error("Uno o más productos de la recepción ya no son válidos.");
    const catalogMap = new Map(catalog.map((item) => [item.id, item]));

    for (const item of receipt.items) {
      const ordered = orderedMap.get(item.purchaseOrderItemId);
      if (!ordered) throw new Error("Una línea de recepción no pertenece a la orden.");
      const cumulative = (previousReceived.get(ordered.id) ?? 0) + Number(item.quantity);
      if (cumulative - Number(ordered.quantity) > EPSILON) {
        throw new Error(`La recepción acumulada de ${ordered.descriptionSnapshot} supera la cantidad ordenada.`);
      }

      const product = catalogMap.get(item.catalogItemId)!;
      if (!product.trackStock || product.operationalType === "NON_STOCK") continue;

      await lockCatalogItem(tx, companyId, product.id);
      const quantity = Number(item.quantity);
      const note = `Recepción ${receipt.number} · OC ${receipt.purchaseOrder.number}`;

      await registerStockMovementInTransaction(tx, companyId, product.id, {
        type: "IN",
        quantity,
        note,
      });
    }

    const confirmed = await tx.goodsReceipt.update({
      where: { id: receipt.id },
      data: {
        status: "CONFIRMED",
        confirmedAt: new Date(),
        receivedAt: receipt.receivedAt ?? new Date(),
      },
      include: { items: true },
    });

    const purchaseOrderStatus = await updatePurchaseOrderReceiptStatus(tx, receipt.purchaseOrderId);
    return { receipt: confirmed, purchaseOrderStatus };
  });
}
