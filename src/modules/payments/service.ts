import { GuaranteeStatus, PaymentType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type Db = Prisma.TransactionClient | typeof prisma;

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function positive(value: unknown, label: string) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${label} debe ser mayor a cero.`);
  return n;
}

function dateValue(value: unknown, label: string) {
  if (value === undefined || value === null || value === "") return new Date();
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error(`${label} no es válida.`);
  return date;
}

async function validateCommercialReferences(db: Db, companyId: string, input: Record<string, unknown>) {
  const clientId = text(input.clientId);
  if (!clientId) throw new Error("El cliente es obligatorio.");

  const client = await db.client.findFirst({
    where: { id: clientId, companyId },
    select: { id: true, name: true, legalName: true, isActive: true },
  });
  if (!client) throw new Error("El cliente no existe.");

  let quoteId = text(input.quoteId);
  const operationId = text(input.operationId);
  let operation: { id: string; name: string; clientId: string | null; quoteId: string | null } | null = null;

  if (operationId) {
    operation = await db.operation.findFirst({
      where: { id: operationId, companyId, status: { not: "CANCELLED" } },
      select: { id: true, name: true, clientId: true, quoteId: true },
    });
    if (!operation) throw new Error("La operación no existe o está cancelada.");
    if (operation.clientId && operation.clientId !== clientId) {
      throw new Error("La operación no corresponde al cliente seleccionado.");
    }
    if (quoteId && operation.quoteId && operation.quoteId !== quoteId) {
      throw new Error("La operación no corresponde al presupuesto seleccionado.");
    }
    if (!quoteId && operation.quoteId) quoteId = operation.quoteId;
  }

  let quote: { id: string; title: string; clientId: string; currency: string } | null = null;
  if (quoteId) {
    quote = await db.quote.findFirst({
      where: { id: quoteId, companyId, clientId, status: { in: ["SENT", "ACCEPTED"] } },
      select: { id: true, title: true, clientId: true, currency: true },
    });
    if (!quote) throw new Error("El presupuesto debe pertenecer al cliente y estar enviado o aceptado.");
  }

  const requestedCurrency = text(input.currency);
  if (quote && requestedCurrency && requestedCurrency !== quote.currency) {
    throw new Error(`La moneda debe coincidir con la del presupuesto (${quote.currency}).`);
  }

  return {
    client,
    clientId,
    quote,
    quoteId: quote?.id ?? null,
    operation,
    operationId: operation?.id ?? null,
    currency: quote?.currency ?? requestedCurrency ?? "ARS",
  };
}

const paymentInclude = {
  client: { select: { id: true, name: true, legalName: true } },
  quote: { select: { id: true, title: true, currency: true } },
  operation: { select: { id: true, name: true } },
} as const;

export async function paymentOptions(companyId: string) {
  const [clients, quotes, operations] = await Promise.all([
    prisma.client.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true, legalName: true },
      orderBy: { name: "asc" },
    }),
    prisma.quote.findMany({
      where: { companyId, status: { in: ["SENT", "ACCEPTED"] } },
      select: { id: true, clientId: true, title: true, status: true, currency: true, finalPrice: true },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
    prisma.operation.findMany({
      where: { companyId, status: { not: "CANCELLED" } },
      select: { id: true, clientId: true, quoteId: true, name: true, status: true },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
  ]);
  return { clients, quotes, operations };
}

export async function listPayments(companyId: string) {
  return prisma.payment.findMany({
    where: { companyId },
    include: paymentInclude,
    orderBy: [{ receivedAt: "desc" }, { createdAt: "desc" }],
  });
}

export async function createPayment(companyId: string, input: Record<string, unknown>) {
  const refs = await validateCommercialReferences(prisma, companyId, input);
  const type = String(input.type ?? "PARTIAL") as PaymentType;
  if (!Object.values(PaymentType).includes(type)) throw new Error("El tipo de cobro no es válido.");
  const amount = positive(input.amount, "El importe");

  return prisma.payment.create({
    data: {
      companyId,
      clientId: refs.clientId,
      quoteId: refs.quoteId,
      operationId: refs.operationId,
      type,
      amount,
      currency: refs.currency,
      receivedAt: dateValue(input.receivedAt, "La fecha de cobro"),
      method: text(input.method),
      reference: text(input.reference),
      notes: text(input.notes),
      clientNameSnapshot: refs.client.legalName ?? refs.client.name,
      quoteTitleSnapshot: refs.quote?.title ?? null,
      operationNameSnapshot: refs.operation?.name ?? null,
    },
    include: paymentInclude,
  });
}

export async function voidPayment(companyId: string, paymentId: string, reasonValue: unknown) {
  const reason = text(reasonValue);
  if (!reason) throw new Error("El motivo de anulación es obligatorio.");

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`payment:${companyId}:${paymentId}`}, 0))`;
    const payment = await tx.payment.findFirst({ where: { id: paymentId, companyId } });
    if (!payment) throw new Error("El cobro no existe.");
    if (payment.status === "VOIDED") throw new Error("El cobro ya está anulado.");
    return tx.payment.update({
      where: { id: paymentId },
      data: { status: "VOIDED", voidedAt: new Date(), voidReason: reason },
      include: paymentInclude,
    });
  });
}

export async function listGuarantees(companyId: string) {
  return prisma.guarantee.findMany({
    where: { companyId },
    include: paymentInclude,
    orderBy: [{ receivedAt: "desc" }, { createdAt: "desc" }],
  });
}

export async function createGuarantee(companyId: string, input: Record<string, unknown>) {
  const refs = await validateCommercialReferences(prisma, companyId, input);
  const amount = positive(input.amount, "El importe de la garantía");

  return prisma.guarantee.create({
    data: {
      companyId,
      clientId: refs.clientId,
      quoteId: refs.quoteId,
      operationId: refs.operationId,
      amount,
      retainedAmount: 0,
      currency: refs.currency,
      receivedAt: dateValue(input.receivedAt, "La fecha de recepción"),
      method: text(input.method),
      reference: text(input.reference),
      notes: text(input.notes),
      clientNameSnapshot: refs.client.legalName ?? refs.client.name,
      quoteTitleSnapshot: refs.quote?.title ?? null,
      operationNameSnapshot: refs.operation?.name ?? null,
    },
    include: paymentInclude,
  });
}

const RESOLVABLE_GUARANTEE_STATUSES: GuaranteeStatus[] = [
  GuaranteeStatus.REFUNDED,
  GuaranteeStatus.PARTIALLY_RETAINED,
  GuaranteeStatus.RETAINED,
];

export async function resolveGuarantee(companyId: string, guaranteeId: string, input: Record<string, unknown>) {
  const targetStatus = String(input.status ?? "") as GuaranteeStatus;
  if (!RESOLVABLE_GUARANTEE_STATUSES.includes(targetStatus)) {
    throw new Error("La resolución de la garantía no es válida.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`guarantee:${companyId}:${guaranteeId}`}, 0))`;
    const current = await tx.guarantee.findFirst({ where: { id: guaranteeId, companyId } });
    if (!current) throw new Error("La garantía no existe.");
    if (current.status !== "RECEIVED") throw new Error("La garantía ya fue resuelta.");

    const total = Number(current.amount);
    let retainedAmount = 0;
    if (targetStatus === GuaranteeStatus.RETAINED) retainedAmount = total;
    if (targetStatus === GuaranteeStatus.PARTIALLY_RETAINED) {
      retainedAmount = positive(input.retainedAmount, "El importe retenido");
      if (retainedAmount >= total) throw new Error("Una retención parcial debe ser menor al importe total de la garantía.");
    }

    return tx.guarantee.update({
      where: { id: guaranteeId },
      data: {
        status: targetStatus,
        retainedAmount,
        resolvedAt: new Date(),
        resolutionNotes: text(input.notes),
      },
      include: paymentInclude,
    });
  });
}
