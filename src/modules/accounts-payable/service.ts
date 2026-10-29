import { prisma } from "@/lib/prisma";

export type AccountsPayableStatus = "PENDING" | "PARTIAL" | "PAID" | "OVERDUE" | "CANCELLED";

export async function listAccountsPayable(companyId: string) {
  const expenses = await prisma.expense.findMany({
    where: { companyId, supplierId: { not: null } },
    include: {
      supplier: { select: { id: true, legalName: true, tradeName: true } },
      category: { select: { id: true, name: true } },
      payments: { select: { amount: true, paymentDate: true }, orderBy: { paymentDate: "asc" } },
    },
    orderBy: [{ dueDate: "asc" }, { issueDate: "desc" }],
  });

  const now = new Date();
  return expenses.map((expense) => {
    const amount = Number(expense.totalAmount);
    const paid = expense.payments.reduce((sum, payment) => sum + Number(payment.amount), 0);
    const balance = Math.max(0, amount - paid);

    let payableStatus: AccountsPayableStatus;
    if (expense.status === "CANCELLED") payableStatus = "CANCELLED";
    else if (balance <= 0 || expense.status === "PAID") payableStatus = "PAID";
    else if (expense.dueDate && expense.dueDate < now) payableStatus = "OVERDUE";
    else if (paid > 0 || expense.status === "PARTIALLY_PAID") payableStatus = "PARTIAL";
    else payableStatus = "PENDING";

    return {
      id: expense.id,
      supplier: expense.supplier!,
      documentType: expense.documentType,
      documentNumber: expense.documentNumber,
      description: expense.description,
      issueDate: expense.issueDate,
      dueDate: expense.dueDate,
      amount,
      paid,
      balance,
      currency: expense.currency,
      status: payableStatus,
      category: expense.category,
    };
  });
}
