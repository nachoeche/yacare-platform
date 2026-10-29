import { GuaranteeStatus, PaymentType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { postGuaranteeReceivedEntry, postGuaranteeResolvedEntry, postPaymentRegisteredEntry, postPaymentVoidedEntry } from "@/modules/current-accounts/service";
import { recalculateInvoicePaymentStatus } from "@/modules/invoicing/service";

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
  const requestedInvoiceId = text(input.invoiceId);
  let invoice: {
    id: string;
    clientId: string;
    quoteId: string | null;
    operationId: string | null;
    currency: string;
    number: string;
    totalAmount: unknown;
    status: string;
  } | null = null;

  if (requestedInvoiceId) {
    invoice = await db.invoice.findFirst({
      where: { id: requestedInvoiceId, companyId, status: { in: ["ISSUED", "PARTIALLY_PAID"] } },
      select: { id: true, clientId: true, quoteId: true, operationId: true, currency: true, number: true, totalAmount: true, status: true },
    });
    if (!invoice) throw new Error("La factura no existe, está cancelada, en borrador o ya fue pagada.");
  }

  const clientId = text(input.clientId) ?? invoice?.clientId ?? null;
  if (!clientId) throw new Error("El cliente es obligatorio.");
  if (invoice && invoice.clientId !== clientId) throw new Error("La factura no corresponde al cliente seleccionado.");

  const client = await db.client.findFirst({
    where: { id: clientId, companyId },
    select: { id: true, name: true, legalName: true, isActive: true },
  });
  if (!client) throw new Error("El cliente no existe.");

  let quoteId = text(input.quoteId) ?? invoice?.quoteId ?? null;
  let operationId = text(input.operationId) ?? invoice?.operationId ?? null;
  let operation: { id: string; name: string; clientId: string | null; quoteId: string | null } | null = null;

  if (invoice?.operationId && operationId && invoice.operationId !== operationId) {
    throw new Error("La operación seleccionada no corresponde a la factura.");
  }
  if (invoice?.quoteId && quoteId && invoice.quoteId !== quoteId) {
    throw new Error("El presupuesto seleccionado no corresponde a la factura.");
  }

  if (operationId) {
    operation = await db.operation.findFirst({
      where: invoice ? { id: operationId, companyId } : { id: operationId, companyId, status: { not: "CANCELLED" } },
      select: { id: true, name: true, clientId: true, quoteId: true },
    });
    if (!operation) throw new Error(invoice ? "La operación histórica asociada a la factura no existe." : "La operación no existe o está cancelada.");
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
      where: invoice
        ? { id: quoteId, companyId, clientId }
        : { id: quoteId, companyId, clientId, status: { in: ["SENT", "ACCEPTED"] } },
      select: { id: true, title: true, clientId: true, currency: true },
    });
    if (!quote) throw new Error(invoice ? "El presupuesto histórico asociado a la factura no existe." : "El presupuesto debe pertenecer al cliente y estar enviado o aceptado.");
  }

  const requestedCurrency = text(input.currency);
  const expectedCurrency = invoice?.currency ?? quote?.currency ?? requestedCurrency ?? "ARS";
  if (quote && expectedCurrency !== quote.currency) {
    throw new Error(`La moneda debe coincidir con la del presupuesto (${quote.currency}).`);
  }
  if (invoice && expectedCurrency !== invoice.currency) {
    throw new Error(`La moneda debe coincidir con la de la factura (${invoice.currency}).`);
  }

  return {
    client,
    clientId,
    quote,
    quoteId: quote?.id ?? quoteId,
    operation,
    operationId: operation?.id ?? operationId,
    invoice,
    invoiceId: invoice?.id ?? null,
    currency: expectedCurrency,
  };
}

const paymentInclude = {
  client: { select: { id: true, name: true, legalName: true } },
  quote: { select: { id: true, title: true, currency: true } },
  operation: { select: { id: true, name: true } },
  invoice: { select: { id: true, number: true, status: true, totalAmount: true, currency: true } },
} as const;

const guaranteeInclude = {
  client: { select: { id: true, name: true, legalName: true } },
  quote: { select: { id: true, title: true, currency: true } },
  operation: { select: { id: true, name: true } },
} as const;

export async function paymentOptions(companyId: string) {
  const [clients, quotes, operations, invoices] = await Promise.all([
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
    prisma.invoice.findMany({
      where: { companyId, status: { in: ["ISSUED", "PARTIALLY_PAID"] } },
      select: { id: true, clientId: true, quoteId: true, operationId: true, number: true, currency: true, totalAmount: true, status: true },
      orderBy: { createdAt: "desc" },
      take: 300,
    }),
  ]);
  return { clients, quotes, operations, invoices };
}

export async function listPayments(companyId: string) {
  return prisma.payment.findMany({
    where: { companyId },
    include: paymentInclude,
    orderBy: [{ receivedAt: "desc" }, { createdAt: "desc" }],
  });
}

export async function createPayment(companyId: string, input: Record<string, unknown>) {
  return prisma.$transaction(async (tx) => {
    const requestedInvoiceId = text(input.invoiceId);
    if (requestedInvoiceId) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`invoice:${companyId}:${requestedInvoiceId}`}, 0))`;
    }

    const refs = await validateCommercialReferences(tx, companyId, input);
    const type = String(input.type ?? "PARTIAL") as PaymentType;
    if (!Object.values(PaymentType).includes(type)) throw new Error("El tipo de cobro no es válido.");
    const amount = positive(input.amount, "El importe");

    if (refs.invoice) {
      const aggregate = await tx.payment.aggregate({
        where: { companyId, invoiceId: refs.invoice.id, status: "REGISTERED" },
        _sum: { amount: true },
      });
      const paid = Number(aggregate._sum.amount ?? 0);
      const balance = Number(refs.invoice.totalAmount) - paid;
      if (amount > balance + 0.0001) {
        throw new Error(`El cobro supera el saldo pendiente de la factura (${balance.toFixed(2)} ${refs.invoice.currency}).`);
      }
    }

    const payment = await tx.payment.create({
      data: {
        companyId,
        clientId: refs.clientId,
        quoteId: refs.quoteId,
        operationId: refs.operationId,
        invoiceId: refs.invoiceId,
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

    await postPaymentRegisteredEntry(tx, payment);
    if (refs.invoiceId) await recalculateInvoicePaymentStatus(tx, companyId, refs.invoiceId);
    return payment;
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
    if (payment.invoiceId) {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`invoice:${companyId}:${payment.invoiceId}`}, 0))`;
    }
    const updated = await tx.payment.update({
      where: { id: paymentId },
      data: { status: "VOIDED", voidedAt: new Date(), voidReason: reason },
      include: paymentInclude,
    });
    await postPaymentVoidedEntry(tx, updated);
    if (payment.invoiceId) await recalculateInvoicePaymentStatus(tx, companyId, payment.invoiceId);
    return updated;
  });
}

export async function listGuarantees(companyId: string) {
  return prisma.guarantee.findMany({
    where: { companyId },
    include: guaranteeInclude,
    orderBy: [{ receivedAt: "desc" }, { createdAt: "desc" }],
  });
}

export async function createGuarantee(companyId: string, input: Record<string, unknown>) {
  return prisma.$transaction(async (tx) => {
    const refs = await validateCommercialReferences(tx, companyId, { ...input, invoiceId: null });
    const amount = positive(input.amount, "El importe de la garantía");
    const guarantee = await tx.guarantee.create({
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
      include: guaranteeInclude,
    });
    await postGuaranteeReceivedEntry(tx, guarantee);
    return guarantee;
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

    const updated = await tx.guarantee.update({
      where: { id: guaranteeId },
      data: {
        status: targetStatus,
        retainedAmount,
        resolvedAt: new Date(),
        resolutionNotes: text(input.notes),
      },
      include: guaranteeInclude,
    });
    await postGuaranteeResolvedEntry(tx, updated);
    return updated;
  });
}
