CREATE TYPE "ExpenseStatus" AS ENUM ('PENDING', 'PARTIALLY_PAID', 'PAID', 'CANCELLED');
CREATE TYPE "RecurringExpenseFrequency" AS ENUM ('WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY');

CREATE TABLE "ExpenseCategory" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ExpenseCategory_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ExpenseSubcategory" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ExpenseSubcategory_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "RecurringExpense" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "subcategoryId" TEXT,
  "supplierId" TEXT,
  "operationId" TEXT,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "amount" DECIMAL(14,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'ARS',
  "frequency" "RecurringExpenseFrequency" NOT NULL,
  "interval" INTEGER NOT NULL DEFAULT 1,
  "startDate" TIMESTAMP(3) NOT NULL,
  "nextOccurrenceAt" TIMESTAMP(3) NOT NULL,
  "endDate" TIMESTAMP(3),
  "dueDays" INTEGER NOT NULL DEFAULT 0,
  "documentType" TEXT,
  "notes" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RecurringExpense_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Expense" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "subcategoryId" TEXT,
  "supplierId" TEXT,
  "operationId" TEXT,
  "recurringExpenseId" TEXT,
  "description" TEXT NOT NULL,
  "documentType" TEXT,
  "documentNumber" TEXT,
  "receiptFileName" TEXT,
  "receiptUrl" TEXT,
  "issueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dueDate" TIMESTAMP(3),
  "totalAmount" DECIMAL(14,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'ARS',
  "status" "ExpenseStatus" NOT NULL DEFAULT 'PENDING',
  "notes" TEXT,
  "cancelledAt" TIMESTAMP(3),
  "cancellationReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ExpensePayment" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "expenseId" TEXT NOT NULL,
  "paymentDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "amount" DECIMAL(14,2) NOT NULL,
  "method" TEXT,
  "reference" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ExpensePayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExpenseCategory_companyId_name_key" ON "ExpenseCategory"("companyId", "name");
CREATE INDEX "ExpenseCategory_companyId_isActive_idx" ON "ExpenseCategory"("companyId", "isActive");
CREATE UNIQUE INDEX "ExpenseSubcategory_categoryId_name_key" ON "ExpenseSubcategory"("categoryId", "name");
CREATE INDEX "ExpenseSubcategory_companyId_isActive_idx" ON "ExpenseSubcategory"("companyId", "isActive");
CREATE INDEX "ExpenseSubcategory_categoryId_idx" ON "ExpenseSubcategory"("categoryId");
CREATE INDEX "RecurringExpense_companyId_isActive_idx" ON "RecurringExpense"("companyId", "isActive");
CREATE INDEX "RecurringExpense_categoryId_idx" ON "RecurringExpense"("categoryId");
CREATE INDEX "RecurringExpense_supplierId_idx" ON "RecurringExpense"("supplierId");
CREATE INDEX "RecurringExpense_nextOccurrenceAt_idx" ON "RecurringExpense"("nextOccurrenceAt");
CREATE INDEX "Expense_companyId_status_idx" ON "Expense"("companyId", "status");
CREATE INDEX "Expense_categoryId_idx" ON "Expense"("categoryId");
CREATE INDEX "Expense_subcategoryId_idx" ON "Expense"("subcategoryId");
CREATE INDEX "Expense_supplierId_idx" ON "Expense"("supplierId");
CREATE INDEX "Expense_operationId_idx" ON "Expense"("operationId");
CREATE INDEX "Expense_dueDate_idx" ON "Expense"("dueDate");
CREATE INDEX "Expense_issueDate_idx" ON "Expense"("issueDate");
CREATE INDEX "ExpensePayment_companyId_paymentDate_idx" ON "ExpensePayment"("companyId", "paymentDate");
CREATE INDEX "ExpensePayment_expenseId_idx" ON "ExpensePayment"("expenseId");

ALTER TABLE "ExpenseCategory" ADD CONSTRAINT "ExpenseCategory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExpenseSubcategory" ADD CONSTRAINT "ExpenseSubcategory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExpenseSubcategory" ADD CONSTRAINT "ExpenseSubcategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ExpenseCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ExpenseCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_subcategoryId_fkey" FOREIGN KEY ("subcategoryId") REFERENCES "ExpenseSubcategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ExpenseCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_subcategoryId_fkey" FOREIGN KEY ("subcategoryId") REFERENCES "ExpenseSubcategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_recurringExpenseId_fkey" FOREIGN KEY ("recurringExpenseId") REFERENCES "RecurringExpense"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ExpensePayment" ADD CONSTRAINT "ExpensePayment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExpensePayment" ADD CONSTRAINT "ExpensePayment_expenseId_fkey" FOREIGN KEY ("expenseId") REFERENCES "Expense"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Expense" ADD CONSTRAINT "Expense_totalAmount_positive" CHECK ("totalAmount" > 0);
ALTER TABLE "ExpensePayment" ADD CONSTRAINT "ExpensePayment_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_interval_positive" CHECK ("interval" > 0);
ALTER TABLE "RecurringExpense" ADD CONSTRAINT "RecurringExpense_dueDays_nonnegative" CHECK ("dueDays" >= 0);

INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt") VALUES
  (gen_random_uuid()::text,'expenses.read','Ver gastos','Consultar gastos, categorías y recurrencias',NOW(),NOW()),
  (gen_random_uuid()::text,'expenses.create','Crear gastos','Crear gastos y gastos recurrentes',NOW(),NOW()),
  (gen_random_uuid()::text,'expenses.update','Editar gastos','Modificar gastos, categorías y recurrencias',NOW(),NOW()),
  (gen_random_uuid()::text,'expenses.pay','Registrar pagos de gastos','Registrar pagos parciales o totales sobre gastos',NOW(),NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId", "createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" IN ('expenses.read','expenses.create','expenses.update','expenses.pay')
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
