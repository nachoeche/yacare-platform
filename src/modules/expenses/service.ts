import { Prisma, ExpenseStatus, RecurringExpenseFrequency } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { listActiveCurrencies, resolveExchangeRateSnapshot } from "@/modules/currencies/service";

type Db = Prisma.TransactionClient | typeof prisma;

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function positive(value: unknown, label: string) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${label} debe ser mayor a cero.`);
  return n;
}
function nonNegativeInt(value: unknown, label: string) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${label} debe ser un entero mayor o igual a cero.`);
  return n;
}

function profitabilityType(value: unknown, fallback = "DIRECT") {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : fallback;
  if (!["DIRECT", "LOGISTICS", "EXCLUDED"].includes(normalized)) {
    throw new Error("La clasificación de rentabilidad no es válida.");
  }
  return normalized as "DIRECT" | "LOGISTICS" | "EXCLUDED";
}

function dateValue(value: unknown, label: string, required = false) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new Error(`${label} es obligatoria.`);
    return null;
  }
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) throw new Error(`${label} no es válida.`);
  return d;
}

async function validateReferences(db: Db, companyId: string, input: Record<string, unknown>) {
  const categoryId = text(input.categoryId);
  if (!categoryId) throw new Error("La categoría es obligatoria.");
  const category = await db.expenseCategory.findFirst({ where: { id: categoryId, companyId, isActive: true }, select: { id: true } });
  if (!category) throw new Error("La categoría no existe o está inactiva.");

  const subcategoryId = text(input.subcategoryId);
  if (subcategoryId) {
    const sub = await db.expenseSubcategory.findFirst({ where: { id: subcategoryId, companyId, categoryId, isActive: true }, select: { id: true } });
    if (!sub) throw new Error("La subcategoría no corresponde a la categoría seleccionada.");
  }

  const supplierId = text(input.supplierId);
  if (supplierId) {
    const supplier = await db.supplier.findFirst({ where: { id: supplierId, companyId, status: "ACTIVE" }, select: { id: true } });
    if (!supplier) throw new Error("El proveedor no existe o está inactivo.");
  }

  const operationId = text(input.operationId);
  if (operationId) {
    const operation = await db.operation.findFirst({ where: { id: operationId, companyId }, select: { id: true } });
    if (!operation) throw new Error("La operación seleccionada no existe.");
  }

  return { categoryId, subcategoryId, supplierId, operationId };
}

export async function expenseOptions(companyId: string) {
  const [categories, suppliers, operations, currencies] = await Promise.all([
    prisma.expenseCategory.findMany({
      where: { companyId, isActive: true },
      include: { subcategories: { where: { isActive: true }, orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    }),
    prisma.supplier.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, legalName: true, tradeName: true },
      orderBy: { legalName: "asc" },
    }),
    prisma.operation.findMany({
      where: { companyId, status: { not: "CANCELLED" } },
      select: { id: true, name: true, startsAt: true, status: true },
      orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
      take: 200,
    }),
    listActiveCurrencies(companyId),
  ]);
  return { categories, suppliers, operations, currencies };
}

export async function listExpenseCategories(companyId: string) {
  return prisma.expenseCategory.findMany({
    where: { companyId },
    include: { subcategories: { orderBy: { name: "asc" } } },
    orderBy: { name: "asc" },
  });
}

export async function createExpenseCategory(companyId: string, input: Record<string, unknown>) {
  const name = text(input.name);
  if (!name) throw new Error("El nombre de la categoría es obligatorio.");
  return prisma.expenseCategory.create({ data: { companyId, name } });
}

export async function createExpenseSubcategory(companyId: string, input: Record<string, unknown>) {
  const categoryId = text(input.categoryId);
  const name = text(input.name);
  if (!categoryId || !name) throw new Error("Categoría y nombre son obligatorios.");
  const category = await prisma.expenseCategory.findFirst({ where: { id: categoryId, companyId }, select: { id: true } });
  if (!category) throw new Error("La categoría no existe.");
  return prisma.expenseSubcategory.create({ data: { companyId, categoryId, name } });
}

export async function listExpenses(companyId: string) {
  const expenses = await prisma.expense.findMany({
    where: { companyId },
    include: {
      category: true,
      subcategory: true,
      supplier: { select: { id: true, legalName: true, tradeName: true } },
      operation: { select: { id: true, name: true } },
      payments: { orderBy: { paymentDate: "desc" } },
    },
    orderBy: [{ issueDate: "desc" }, { createdAt: "desc" }],
  });

  const now = new Date();
  return expenses.map((expense) => {
    const paidAmount = expense.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const total = Number(expense.totalAmount);
    const balance = Math.max(0, total - paidAmount);
    const overdue = expense.status !== "CANCELLED" && balance > 0 && !!expense.dueDate && expense.dueDate < now;
    return { ...expense, paidAmount, balance, overdue };
  });
}

export async function createExpense(companyId: string, input: Record<string, unknown>) {
  const description = text(input.description);
  if (!description) throw new Error("La descripción es obligatoria.");
  const refs = await validateReferences(prisma, companyId, input);
  const totalAmount = positive(input.totalAmount, "El importe");
  const issueDate = dateValue(input.issueDate, "La fecha", false) ?? new Date();
  const dueDate = dateValue(input.dueDate, "El vencimiento");
  if (dueDate && dueDate < issueDate) throw new Error("El vencimiento no puede ser anterior a la fecha del gasto.");
  const currency = text(input.currency)?.toUpperCase() ?? "ARS";
  const fx = await resolveExchangeRateSnapshot(companyId, currency, issueDate);

  return prisma.expense.create({
    data: {
      companyId,
      ...refs,
      description,
      documentType: text(input.documentType),
      documentNumber: text(input.documentNumber),
      receiptFileName: text(input.receiptFileName),
      receiptUrl: text(input.receiptUrl),
      issueDate,
      dueDate,
      totalAmount,
      currency: fx.currency,
      profitabilityType: profitabilityType(input.profitabilityType),
      exchangeRateSnapshot: fx.rate,
      exchangeRateDateSnapshot: fx.rateDate,
      baseCurrencySnapshot: fx.baseCurrency,
      notes: text(input.notes),
    },
    include: { payments: true, category: true, subcategory: true, supplier: true, operation: true },
  });
}

export async function updateExpense(companyId: string, expenseId: string, input: Record<string, unknown>) {
  const current = await prisma.expense.findFirst({ where: { id: expenseId, companyId }, include: { payments: true } });
  if (!current) throw new Error("El gasto no existe.");
  if (current.status === "CANCELLED") throw new Error("Un gasto anulado no puede modificarse.");

  const merged = {
    categoryId: input.categoryId ?? current.categoryId,
    subcategoryId: input.subcategoryId === undefined ? current.subcategoryId : input.subcategoryId,
    supplierId: input.supplierId === undefined ? current.supplierId : input.supplierId,
    operationId: input.operationId === undefined ? current.operationId : input.operationId,
  };
  const refs = await validateReferences(prisma, companyId, merged);
  const totalAmount = input.totalAmount === undefined ? Number(current.totalAmount) : positive(input.totalAmount, "El importe");
  const paid = current.payments.reduce((sum, p) => sum + Number(p.amount), 0);
  if (totalAmount + 0.000001 < paid) throw new Error("El importe total no puede quedar por debajo de lo ya pagado.");
  const issueDate = input.issueDate === undefined ? current.issueDate : (dateValue(input.issueDate, "La fecha") ?? current.issueDate);
  const dueDate = input.dueDate === undefined ? current.dueDate : dateValue(input.dueDate, "El vencimiento");
  if (dueDate && dueDate < issueDate) throw new Error("El vencimiento no puede ser anterior a la fecha del gasto.");
  const currency = input.currency === undefined ? current.currency : text(input.currency)?.toUpperCase() ?? "ARS";
  const currencyChanged = currency !== current.currency;
  const dateChanged = issueDate.getTime() !== current.issueDate.getTime();
  const fx = currencyChanged || dateChanged
    ? await resolveExchangeRateSnapshot(companyId, currency, issueDate)
    : { currency: current.currency, rate: current.exchangeRateSnapshot, rateDate: current.exchangeRateDateSnapshot, baseCurrency: current.baseCurrencySnapshot };
  const status: ExpenseStatus = paid <= 0 ? "PENDING" : paid + 0.000001 >= totalAmount ? "PAID" : "PARTIALLY_PAID";

  return prisma.expense.update({
    where: { id: expenseId },
    data: {
      ...refs,
      description: input.description === undefined ? current.description : text(input.description) ?? current.description,
      documentType: input.documentType === undefined ? current.documentType : text(input.documentType),
      documentNumber: input.documentNumber === undefined ? current.documentNumber : text(input.documentNumber),
      receiptFileName: input.receiptFileName === undefined ? current.receiptFileName : text(input.receiptFileName),
      receiptUrl: input.receiptUrl === undefined ? current.receiptUrl : text(input.receiptUrl),
      issueDate,
      dueDate,
      totalAmount,
      currency: fx.currency,
      profitabilityType: input.profitabilityType === undefined ? current.profitabilityType : profitabilityType(input.profitabilityType),
      exchangeRateSnapshot: fx.rate,
      exchangeRateDateSnapshot: fx.rateDate,
      baseCurrencySnapshot: fx.baseCurrency,
      notes: input.notes === undefined ? current.notes : text(input.notes),
      status,
    },
  });
}

export async function registerExpensePayment(companyId: string, expenseId: string, input: Record<string, unknown>) {
  const amount = positive(input.amount, "El pago");
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`expense:${companyId}:${expenseId}`}, 0))`;
    const expense = await tx.expense.findFirst({ where: { id: expenseId, companyId }, include: { payments: true } });
    if (!expense) throw new Error("El gasto no existe.");
    if (expense.status === "CANCELLED") throw new Error("No se pueden registrar pagos sobre un gasto anulado.");
    const paid = expense.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const balance = Number(expense.totalAmount) - paid;
    if (amount - balance > 0.000001) throw new Error("El pago supera el saldo pendiente.");
    const payment = await tx.expensePayment.create({
      data: {
        companyId,
        expenseId,
        amount,
        paymentDate: dateValue(input.paymentDate, "La fecha de pago") ?? new Date(),
        method: text(input.method),
        reference: text(input.reference),
        notes: text(input.notes),
      },
    });
    const newPaid = paid + amount;
    await tx.expense.update({
      where: { id: expenseId },
      data: { status: newPaid + 0.000001 >= Number(expense.totalAmount) ? "PAID" : "PARTIALLY_PAID" },
    });
    return payment;
  });
}

export async function cancelExpense(companyId: string, expenseId: string, reasonValue: unknown) {
  const reason = text(reasonValue);
  if (!reason) throw new Error("El motivo de anulación es obligatorio.");
  const expense = await prisma.expense.findFirst({ where: { id: expenseId, companyId }, select: { id: true, status: true } });
  if (!expense) throw new Error("El gasto no existe.");
  if (expense.status === "CANCELLED") throw new Error("El gasto ya está anulado.");
  return prisma.expense.update({
    where: { id: expenseId },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancellationReason: reason },
  });
}

function addOccurrence(date: Date, frequency: RecurringExpenseFrequency, interval: number) {
  const next = new Date(date);
  if (frequency === "WEEKLY") next.setDate(next.getDate() + 7 * interval);
  if (frequency === "MONTHLY") next.setMonth(next.getMonth() + interval);
  if (frequency === "QUARTERLY") next.setMonth(next.getMonth() + 3 * interval);
  if (frequency === "YEARLY") next.setFullYear(next.getFullYear() + interval);
  return next;
}

export async function listRecurringExpenses(companyId: string) {
  return prisma.recurringExpense.findMany({
    where: { companyId },
    include: { category: true, subcategory: true, supplier: { select: { id: true, legalName: true } }, operation: { select: { id: true, name: true } }, _count: { select: { generatedExpenses: true } } },
    orderBy: [{ isActive: "desc" }, { nextOccurrenceAt: "asc" }],
  });
}

export async function createRecurringExpense(companyId: string, input: Record<string, unknown>) {
  const name = text(input.name);
  if (!name) throw new Error("El nombre es obligatorio.");
  const refs = await validateReferences(prisma, companyId, input);
  const amount = positive(input.amount, "El importe");
  const startDate = dateValue(input.startDate, "La fecha de inicio", true)!;
  const endDate = dateValue(input.endDate, "La fecha de fin");
  if (endDate && endDate < startDate) throw new Error("La fecha de fin no puede ser anterior al inicio.");
  const frequency = String(input.frequency ?? "MONTHLY") as RecurringExpenseFrequency;
  if (!Object.values(RecurringExpenseFrequency).includes(frequency)) throw new Error("La frecuencia no es válida.");
  const interval = Math.max(1, nonNegativeInt(input.interval ?? 1, "El intervalo"));
  const dueDays = nonNegativeInt(input.dueDays ?? 0, "Los días de vencimiento");
  const recurringCurrency = text(input.currency)?.toUpperCase() ?? "ARS";
  const activeCurrency = (await listActiveCurrencies(companyId)).find((item) => item.code === recurringCurrency);
  if (!activeCurrency) throw new Error(`La moneda ${recurringCurrency} no existe o está inactiva.`);
  return prisma.recurringExpense.create({
    data: {
      companyId,
      ...refs,
      name,
      description: text(input.description),
      amount,
      currency: recurringCurrency,
      profitabilityType: profitabilityType(input.profitabilityType),
      frequency,
      interval,
      startDate,
      nextOccurrenceAt: startDate,
      endDate,
      dueDays,
      documentType: text(input.documentType),
      notes: text(input.notes),
    },
  });
}

export async function updateRecurringExpense(companyId: string, recurringId: string, input: Record<string, unknown>) {
  const current = await prisma.recurringExpense.findFirst({ where: { id: recurringId, companyId }, include: { _count: { select: { generatedExpenses: true } } } });
  if (!current) throw new Error("El gasto recurrente no existe.");
  const refs = await validateReferences(prisma, companyId, {
    categoryId: input.categoryId ?? current.categoryId,
    subcategoryId: input.subcategoryId === undefined ? current.subcategoryId : input.subcategoryId,
    supplierId: input.supplierId === undefined ? current.supplierId : input.supplierId,
    operationId: input.operationId === undefined ? current.operationId : input.operationId,
  });
  const frequency = input.frequency === undefined ? current.frequency : String(input.frequency) as RecurringExpenseFrequency;
  if (!Object.values(RecurringExpenseFrequency).includes(frequency)) throw new Error("La frecuencia no es válida.");
  let startDate = current.startDate;
  let nextOccurrenceAt = current.nextOccurrenceAt;
  if (input.startDate !== undefined) {
    const requestedStart = dateValue(input.startDate, "La fecha de inicio", true)!;
    if (requestedStart.getTime() !== current.startDate.getTime()) {
      if (current._count.generatedExpenses > 0) throw new Error("No se puede cambiar la fecha de inicio después de generar ocurrencias.");
      startDate = requestedStart;
      nextOccurrenceAt = requestedStart;
    }
  }
  const endDate = input.endDate === undefined ? current.endDate : dateValue(input.endDate, "La fecha de fin");
  if (endDate && endDate < startDate) throw new Error("La fecha de fin no puede ser anterior al inicio.");
  const recurringCurrency = input.currency === undefined ? current.currency : text(input.currency)?.toUpperCase() ?? "ARS";
  if (recurringCurrency !== current.currency) {
    const activeCurrencies = await listActiveCurrencies(companyId);
    if (!activeCurrencies.some((item) => item.code === recurringCurrency)) throw new Error(`La moneda ${recurringCurrency} no existe o está inactiva.`);
  }
  return prisma.recurringExpense.update({
    where: { id: recurringId },
    data: {
      ...refs,
      name: input.name === undefined ? current.name : text(input.name) ?? current.name,
      description: input.description === undefined ? current.description : text(input.description),
      amount: input.amount === undefined ? current.amount : positive(input.amount, "El importe"),
      currency: recurringCurrency,
      profitabilityType: input.profitabilityType === undefined ? current.profitabilityType : profitabilityType(input.profitabilityType),
      frequency,
      interval: input.interval === undefined ? current.interval : Math.max(1, nonNegativeInt(input.interval, "El intervalo")),
      startDate,
      nextOccurrenceAt,
      endDate,
      dueDays: input.dueDays === undefined ? current.dueDays : nonNegativeInt(input.dueDays, "Los días de vencimiento"),
      documentType: input.documentType === undefined ? current.documentType : text(input.documentType),
      notes: input.notes === undefined ? current.notes : text(input.notes),
      isActive: input.isActive === undefined ? current.isActive : input.isActive === true,
    },
  });
}

export async function generateRecurringExpense(companyId: string, recurringId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`recurring-expense:${companyId}:${recurringId}`}, 0))`;
    const recurring = await tx.recurringExpense.findFirst({ where: { id: recurringId, companyId } });
    if (!recurring) throw new Error("El gasto recurrente no existe.");
    if (!recurring.isActive) throw new Error("El gasto recurrente está inactivo.");
    if (recurring.endDate && recurring.nextOccurrenceAt > recurring.endDate) throw new Error("La recurrencia ya finalizó.");

    const issueDate = recurring.nextOccurrenceAt;
    const dueDate = new Date(issueDate);
    dueDate.setDate(dueDate.getDate() + recurring.dueDays);
    const fx = await resolveExchangeRateSnapshot(companyId, recurring.currency, issueDate, tx);
    const expense = await tx.expense.create({
      data: {
        companyId,
        categoryId: recurring.categoryId,
        subcategoryId: recurring.subcategoryId,
        supplierId: recurring.supplierId,
        operationId: recurring.operationId,
        recurringExpenseId: recurring.id,
        description: recurring.description ?? recurring.name,
        documentType: recurring.documentType,
        issueDate,
        dueDate,
        totalAmount: recurring.amount,
        currency: fx.currency,
        profitabilityType: recurring.profitabilityType,
        exchangeRateSnapshot: fx.rate,
        exchangeRateDateSnapshot: fx.rateDate,
        baseCurrencySnapshot: fx.baseCurrency,
        notes: recurring.notes,
      },
    });
    const next = addOccurrence(issueDate, recurring.frequency, recurring.interval);
    const remainsActive = !recurring.endDate || next <= recurring.endDate;
    await tx.recurringExpense.update({ where: { id: recurring.id }, data: { nextOccurrenceAt: next, isActive: remainsActive } });
    return expense;
  });
}
