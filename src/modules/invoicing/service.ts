import { captureBrandingSnapshot } from "@/modules/company-settings/branding";
import { InvoiceStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { pageQuery } from "@/lib/server-pagination";
import { postInvoiceCancelledEntry, postInvoiceIssuedEntry } from "@/modules/current-accounts/service";
import { listActiveCurrencies, resolveExchangeRateSnapshot } from "@/modules/currencies/service";

type Db = Prisma.TransactionClient | typeof prisma;

type RawItem = {
  description?: unknown;
  quantity?: unknown;
  unitPrice?: unknown;
};

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function dateValue(value: unknown, label: string) {
  if (value === undefined || value === null || value === "") return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error(`${label} no es válida.`);
  return date;
}

function positive(value: unknown, label: string) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${label} debe ser mayor a cero.`);
  return n;
}

function nonNegative(value: unknown, label: string) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${label} no puede ser negativo.`);
  return n;
}

function money(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function normalizeItems(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("La factura debe tener al menos un ítem.");
  }

  const items = value.map((raw, index) => {
    const item = (raw ?? {}) as RawItem;
    const description = text(item.description);
    if (!description) throw new Error(`La descripción del ítem ${index + 1} es obligatoria.`);
    const quantity = positive(item.quantity, `La cantidad del ítem ${index + 1}`);
    const unitPrice = nonNegative(item.unitPrice, `El precio unitario del ítem ${index + 1}`);
    const lineTotal = money(quantity * unitPrice);
    return { description, quantity, unitPrice, lineTotal, position: index };
  });

  const totalAmount = money(items.reduce((sum, item) => sum + item.lineTotal, 0));
  if (totalAmount <= 0) throw new Error("El total de la factura debe ser mayor a cero.");
  return { items, totalAmount };
}

async function validateReferences(db: Db, companyId: string, input: Record<string, unknown>) {
  const clientId = text(input.clientId);
  if (!clientId) throw new Error("El cliente es obligatorio.");

  const client = await db.client.findFirst({
    where: { id: clientId, companyId },
    select: { id: true, name: true, legalName: true },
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

const invoiceInclude = {
  client: { select: { id: true, name: true, legalName: true } },
  quote: { select: { id: true, title: true, currency: true } },
  operation: { select: { id: true, name: true } },
  items: { orderBy: { position: "asc" as const } },
  payments: {
    select: { id: true, status: true, amount: true, receivedAt: true, type: true },
    orderBy: { receivedAt: "asc" as const },
  },
} as const;

function withFinancials<T extends { totalAmount: unknown; payments: Array<{ status: string; amount: unknown }> }>(invoice: T) {
  const paidAmount = money(invoice.payments
    .filter((payment) => payment.status === "REGISTERED")
    .reduce((sum, payment) => sum + Number(payment.amount), 0));
  const totalAmount = Number(invoice.totalAmount);
  return {
    ...invoice,
    paidAmount,
    balance: money(Math.max(0, totalAmount - paidAmount)),
  };
}

async function nextInvoiceNumber(tx: Prisma.TransactionClient, companyId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`invoice-number:${companyId}`}, 0))`;
  const last = await tx.invoice.findFirst({
    where: { companyId, number: { startsWith: "INV-" } },
    select: { number: true },
    orderBy: { number: "desc" },
  });
  const current = last ? Number(last.number.replace("INV-", "")) : 0;
  return `INV-${String((Number.isFinite(current) ? current : 0) + 1).padStart(8, "0")}`;
}

export async function invoiceOptions(companyId: string) {
  const [clients, quotes, operations, currencies] = await Promise.all([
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
    listActiveCurrencies(companyId),
  ]);
  return { clients, quotes, operations, currencies };
}

export async function listInvoices(companyId: string, page?: number, q = "", status = "") {
  const invoices = await prisma.invoice.findMany({
    where: { companyId,
      ...(q ? { OR: [
        { number: { contains: q, mode: "insensitive" as const } },
        { clientNameSnapshot: { contains: q, mode: "insensitive" as const } },
        { quoteTitleSnapshot: { contains: q, mode: "insensitive" as const } },
        { operationNameSnapshot: { contains: q, mode: "insensitive" as const } },
      ] } : {}),
      ...(status ? { status: status as import("@/generated/prisma/client").InvoiceStatus } : {}),
    },
    include: invoiceInclude,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    ...(page ? pageQuery(page) : {}),
  });
  return invoices.map(withFinancials);
}

export async function createInvoice(companyId: string, input: Record<string, unknown>) {
  return prisma.$transaction(async (tx) => {
    const refs = await validateReferences(tx, companyId, input);
    const { items, totalAmount } = normalizeItems(input.items);
    const number = await nextInvoiceNumber(tx, companyId);
    const dueDate = dateValue(input.dueDate, "La fecha de vencimiento");
    const draftFx = refs.currency === "ARS" ? await resolveExchangeRateSnapshot(companyId, refs.currency, new Date(), tx) : null;

    const invoice = await tx.invoice.create({
      data: {
        companyId,
        clientId: refs.clientId,
        quoteId: refs.quoteId,
        operationId: refs.operationId,
        number,
        currency: refs.currency,
        exchangeRateSnapshot: draftFx?.rate ?? null,
        exchangeRateDateSnapshot: draftFx?.rateDate ?? null,
        baseCurrencySnapshot: draftFx?.baseCurrency ?? "ARS",
        totalAmount,
        dueDate,
        notes: text(input.notes),
        clientNameSnapshot: refs.client.legalName ?? refs.client.name,
        quoteTitleSnapshot: refs.quote?.title ?? null,
        operationNameSnapshot: refs.operation?.name ?? null,
        items: { create: items },
      },
      include: invoiceInclude,
    });
    return withFinancials(invoice);
  });
}

export async function updateInvoice(companyId: string, invoiceId: string, input: Record<string, unknown>) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`invoice:${companyId}:${invoiceId}`}, 0))`;
    const current = await tx.invoice.findFirst({ where: { id: invoiceId, companyId } });
    if (!current) throw new Error("La factura no existe.");
    if (current.status !== InvoiceStatus.DRAFT) throw new Error("Solo las facturas en borrador pueden editarse.");

    const refs = await validateReferences(tx, companyId, input);
    const { items, totalAmount } = normalizeItems(input.items);
    const currencyChanged = refs.currency !== current.currency;
    const draftFx = refs.currency === "ARS"
      ? await resolveExchangeRateSnapshot(companyId, refs.currency, new Date(), tx)
      : currencyChanged
        ? null
        : { rate: current.exchangeRateSnapshot, rateDate: current.exchangeRateDateSnapshot, baseCurrency: current.baseCurrencySnapshot };

    await tx.invoiceItem.deleteMany({ where: { invoiceId } });
    const invoice = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        clientId: refs.clientId,
        quoteId: refs.quoteId,
        operationId: refs.operationId,
        currency: refs.currency,
        exchangeRateSnapshot: draftFx?.rate ?? null,
        exchangeRateDateSnapshot: draftFx?.rateDate ?? null,
        baseCurrencySnapshot: draftFx?.baseCurrency ?? "ARS",
        totalAmount,
        dueDate: dateValue(input.dueDate, "La fecha de vencimiento"),
        notes: text(input.notes),
        clientNameSnapshot: refs.client.legalName ?? refs.client.name,
        quoteTitleSnapshot: refs.quote?.title ?? null,
        operationNameSnapshot: refs.operation?.name ?? null,
        items: { create: items },
      },
      include: invoiceInclude,
    });
    return withFinancials(invoice);
  });
}

export async function issueInvoice(companyId: string, invoiceId: string, issueDateValue?: unknown) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`invoice:${companyId}:${invoiceId}`}, 0))`;
    const current = await tx.invoice.findFirst({
      where: { id: invoiceId, companyId },
      include: { items: true },
    });
    if (!current) throw new Error("La factura no existe.");
    if (current.status !== InvoiceStatus.DRAFT) throw new Error("Solo una factura en borrador puede emitirse.");
    if (!current.items.length || Number(current.totalAmount) <= 0) throw new Error("La factura no tiene un total válido para emitir.");

    const issueDate = dateValue(issueDateValue, "La fecha de emisión") ?? new Date();
    const fx = await resolveExchangeRateSnapshot(companyId, current.currency, issueDate, tx);
    const invoice = await tx.invoice.update({
      where: { id: invoiceId },
      data: { status: InvoiceStatus.ISSUED, issueDate, exchangeRateSnapshot: fx.rate, exchangeRateDateSnapshot: fx.rateDate, baseCurrencySnapshot: fx.baseCurrency },
      include: invoiceInclude,
    });
    await captureBrandingSnapshot(tx, companyId, "INVOICE", invoiceId);
    await postInvoiceIssuedEntry(tx, invoice);
    return withFinancials(invoice);
  });
}

export async function cancelInvoice(companyId: string, invoiceId: string, reasonValue: unknown) {
  const reason = text(reasonValue);
  if (!reason) throw new Error("El motivo de cancelación es obligatorio.");

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`invoice:${companyId}:${invoiceId}`}, 0))`;
    const current = await tx.invoice.findFirst({
      where: { id: invoiceId, companyId },
      include: { payments: { where: { status: "REGISTERED" }, select: { id: true } } },
    });
    if (!current) throw new Error("La factura no existe.");
    if (current.status === InvoiceStatus.CANCELLED) throw new Error("La factura ya está cancelada.");
    if (current.payments.length > 0) {
      throw new Error("La factura posee cobros vigentes. Anulalos antes de cancelar la factura.");
    }

    const invoice = await tx.invoice.update({
      where: { id: invoiceId },
      data: { status: InvoiceStatus.CANCELLED, cancelledAt: new Date(), cancellationReason: reason },
      include: invoiceInclude,
    });
    await postInvoiceCancelledEntry(tx, invoice);
    return withFinancials(invoice);
  });
}

export async function deleteInvoice(companyId: string, invoiceId: string) {
  const current = await prisma.invoice.findFirst({
    where: { id: invoiceId, companyId },
    select: { id: true, status: true, _count: { select: { payments: true } } },
  });
  if (!current) throw new Error("La factura no existe.");
  if (current.status !== InvoiceStatus.DRAFT || current._count.payments > 0) {
    throw new Error("Solo pueden eliminarse facturas en borrador sin cobros asociados.");
  }
  return prisma.invoice.delete({ where: { id: invoiceId } });
}

export async function recalculateInvoicePaymentStatus(db: Db, companyId: string, invoiceId: string) {
  const invoice = await db.invoice.findFirst({
    where: { id: invoiceId, companyId },
    select: { id: true, status: true, totalAmount: true },
  });
  if (!invoice || invoice.status === InvoiceStatus.DRAFT || invoice.status === InvoiceStatus.CANCELLED) return invoice;

  const aggregate = await db.payment.aggregate({
    where: { companyId, invoiceId, status: "REGISTERED" },
    _sum: { amount: true },
  });
  const paid = Number(aggregate._sum.amount ?? 0);
  const total = Number(invoice.totalAmount);
  const nextStatus = paid <= 0
    ? InvoiceStatus.ISSUED
    : paid >= total
      ? InvoiceStatus.PAID
      : InvoiceStatus.PARTIALLY_PAID;

  if (invoice.status === nextStatus) return invoice;
  return db.invoice.update({ where: { id: invoiceId }, data: { status: nextStatus } });
}
