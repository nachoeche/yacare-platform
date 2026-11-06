import { AccountEntryType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type Db = Prisma.TransactionClient | typeof prisma;

type AutomaticEntryInput = {
  companyId: string;
  clientId: string;
  type: AccountEntryType;
  amount: number;
  currency: string;
  entryDate: Date;
  description: string;
  reference?: string | null;
  sourceType: string;
  sourceId: string;
  sourceKey: string;
  affectsBalance?: boolean;
  metadata?: Prisma.InputJsonValue;
};

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function dateValue(value: unknown) {
  if (value === undefined || value === null || value === "") return new Date();
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error("La fecha del movimiento no es válida.");
  return date;
}

function numberValue(value: unknown) {
  const valueNumber = Number(value);
  if (!Number.isFinite(valueNumber) || valueNumber === 0) throw new Error("El importe debe ser distinto de cero.");
  return Math.round((valueNumber + Number.EPSILON) * 100) / 100;
}

async function upsertAutomaticEntry(db: Db, input: AutomaticEntryInput) {
  return db.accountEntry.upsert({
    where: { sourceKey: input.sourceKey },
    create: {
      companyId: input.companyId,
      clientId: input.clientId,
      type: input.type,
      amount: input.amount,
      currency: input.currency,
      entryDate: input.entryDate,
      affectsBalance: input.affectsBalance ?? true,
      description: input.description,
      reference: input.reference ?? null,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      sourceKey: input.sourceKey,
      metadata: input.metadata,
    },
    update: {},
  });
}

export async function postInvoiceIssuedEntry(db: Db, invoice: {
  id: string; companyId: string; clientId: string; number: string; totalAmount: unknown; currency: string; issueDate: Date | null;
}) {
  return upsertAutomaticEntry(db, {
    companyId: invoice.companyId,
    clientId: invoice.clientId,
    type: AccountEntryType.INVOICE,
    amount: Number(invoice.totalAmount),
    currency: invoice.currency,
    entryDate: invoice.issueDate ?? new Date(),
    description: `Factura ${invoice.number}`,
    reference: invoice.number,
    sourceType: "Invoice",
    sourceId: invoice.id,
    sourceKey: `invoice:issued:${invoice.id}`,
    metadata: { invoiceId: invoice.id, number: invoice.number },
  });
}

export async function postInvoiceCancelledEntry(db: Db, invoice: {
  id: string; companyId: string; clientId: string; number: string; totalAmount: unknown; currency: string; issueDate: Date | null; cancelledAt: Date | null; cancellationReason: string | null;
}) {
  if (!invoice.issueDate) return null;
  return upsertAutomaticEntry(db, {
    companyId: invoice.companyId,
    clientId: invoice.clientId,
    type: AccountEntryType.ADJUSTMENT,
    amount: -Number(invoice.totalAmount),
    currency: invoice.currency,
    entryDate: invoice.cancelledAt ?? new Date(),
    description: `Reversión por cancelación de factura ${invoice.number}`,
    reference: invoice.number,
    sourceType: "Invoice",
    sourceId: invoice.id,
    sourceKey: `invoice:cancelled:${invoice.id}`,
    metadata: { invoiceId: invoice.id, reason: invoice.cancellationReason ?? null, reversal: true },
  });
}

export async function postPaymentRegisteredEntry(db: Db, payment: {
  id: string; companyId: string; clientId: string; amount: unknown; currency: string; receivedAt: Date; reference: string | null;
}) {
  return upsertAutomaticEntry(db, {
    companyId: payment.companyId,
    clientId: payment.clientId,
    type: AccountEntryType.PAYMENT,
    amount: -Number(payment.amount),
    currency: payment.currency,
    entryDate: payment.receivedAt,
    description: "Cobro registrado",
    reference: payment.reference,
    sourceType: "Payment",
    sourceId: payment.id,
    sourceKey: `payment:registered:${payment.id}`,
    metadata: { paymentId: payment.id },
  });
}

export async function postPaymentVoidedEntry(db: Db, payment: {
  id: string; companyId: string; clientId: string; amount: unknown; currency: string; voidedAt: Date | null; voidReason: string | null; reference: string | null;
}) {
  return upsertAutomaticEntry(db, {
    companyId: payment.companyId,
    clientId: payment.clientId,
    type: AccountEntryType.ADJUSTMENT,
    amount: Number(payment.amount),
    currency: payment.currency,
    entryDate: payment.voidedAt ?? new Date(),
    description: "Reversión de cobro anulado",
    reference: payment.reference,
    sourceType: "Payment",
    sourceId: payment.id,
    sourceKey: `payment:voided:${payment.id}`,
    metadata: { paymentId: payment.id, reason: payment.voidReason ?? null, reversal: true },
  });
}

export async function postGuaranteeReceivedEntry(db: Db, guarantee: {
  id: string; companyId: string; clientId: string; amount: unknown; currency: string; receivedAt: Date; reference: string | null;
}) {
  return upsertAutomaticEntry(db, {
    companyId: guarantee.companyId,
    clientId: guarantee.clientId,
    type: AccountEntryType.GUARANTEE,
    amount: Number(guarantee.amount),
    currency: guarantee.currency,
    entryDate: guarantee.receivedAt,
    description: "Garantía recibida",
    reference: guarantee.reference,
    sourceType: "Guarantee",
    sourceId: guarantee.id,
    sourceKey: `guarantee:received:${guarantee.id}`,
    affectsBalance: false,
    metadata: { guaranteeId: guarantee.id, event: "RECEIVED" },
  });
}

export async function postGuaranteeResolvedEntry(db: Db, guarantee: {
  id: string; companyId: string; clientId: string; status: string; retainedAmount: unknown; currency: string; resolvedAt: Date | null; resolutionNotes: string | null;
}) {
  return upsertAutomaticEntry(db, {
    companyId: guarantee.companyId,
    clientId: guarantee.clientId,
    type: AccountEntryType.GUARANTEE,
    amount: 0,
    currency: guarantee.currency,
    entryDate: guarantee.resolvedAt ?? new Date(),
    description: `Garantía resuelta: ${guarantee.status}`,
    sourceType: "Guarantee",
    sourceId: guarantee.id,
    sourceKey: `guarantee:resolved:${guarantee.id}`,
    affectsBalance: false,
    metadata: {
      guaranteeId: guarantee.id,
      event: guarantee.status,
      retainedAmount: Number(guarantee.retainedAmount),
      notes: guarantee.resolutionNotes ?? null,
    },
  });
}

export async function currentAccountOptions(companyId: string) {
  return prisma.client.findMany({
    where: { companyId },
    select: { id: true, name: true, legalName: true, isActive: true },
    orderBy: { name: "asc" },
  });
}

export async function listCurrentAccountEntries(companyId: string) {
  const entries = await prisma.accountEntry.findMany({
    where: { companyId },
    include: { client: { select: { id: true, name: true, legalName: true } } },
    orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
  });

  const balances = new Map<string, number>();
  const withBalance = entries.map((entry) => {
    const key = `${entry.clientId}:${entry.currency}`;
    const previous = balances.get(key) ?? 0;
    const next = entry.affectsBalance ? previous + Number(entry.amount) : previous;
    balances.set(key, next);
    return { ...entry, balanceAfter: Math.round((next + Number.EPSILON) * 100) / 100 };
  });

  return withBalance.reverse();
}

export async function createManualAccountEntry(companyId: string, userId: string, input: Record<string, unknown>) {
  const clientId = text(input.clientId);
  if (!clientId) throw new Error("El cliente es obligatorio.");
  const client = await prisma.client.findFirst({ where: { id: clientId, companyId }, select: { id: true } });
  if (!client) throw new Error("El cliente no existe.");

  const requestedType = String(input.type ?? "") as AccountEntryType;
  const allowed: AccountEntryType[] = [AccountEntryType.CREDIT, AccountEntryType.DEBIT, AccountEntryType.ADJUSTMENT];
  if (!allowed.includes(requestedType)) throw new Error("El tipo de movimiento manual no es válido.");

  const rawAmount = numberValue(input.amount);
  const description = text(input.description);
  if (!description) throw new Error("El motivo o descripción es obligatorio.");

  const amount = requestedType === AccountEntryType.CREDIT
    ? -Math.abs(rawAmount)
    : requestedType === AccountEntryType.DEBIT
      ? Math.abs(rawAmount)
      : rawAmount;

  return prisma.accountEntry.create({
    data: {
      companyId,
      clientId,
      type: requestedType,
      amount,
      currency: text(input.currency) ?? "ARS",
      entryDate: dateValue(input.entryDate),
      affectsBalance: true,
      description,
      reference: text(input.reference),
      sourceType: "Manual",
      metadata: { manual: true },
      createdByUserId: userId,
    },
    include: { client: { select: { id: true, name: true, legalName: true } } },
  });
}
