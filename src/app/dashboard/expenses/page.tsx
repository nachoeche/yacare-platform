import { timeServerStep } from "@/lib/performance";
import { ExpensesClient } from "@/components/expenses/expenses-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { expenseOptions, listExpenseCategories, listExpenses, listRecurringExpenses } from "@/modules/expenses/service";

export default async function ExpensesPage() {
  const { company } = await getActiveCompany("expenses.read");
  const [expenses, recurring, categories, options] = await Promise.all([
    timeServerStep("expenses.page", "list", () => listExpenses(company.id)),
    timeServerStep("expenses.page", "recurring", () => listRecurringExpenses(company.id)),
    timeServerStep("expenses.page", "categories", () => listExpenseCategories(company.id)),
    timeServerStep("expenses.page", "options", () => expenseOptions(company.id)),
  ]);

  return (
    <ExpensesClient
      initialExpenses={JSON.parse(JSON.stringify(expenses))}
      initialRecurring={JSON.parse(JSON.stringify(recurring))}
      initialCategories={JSON.parse(JSON.stringify(categories))}
      suppliers={JSON.parse(JSON.stringify(options.suppliers))}
      operations={JSON.parse(JSON.stringify(options.operations))}
      currencies={JSON.parse(JSON.stringify(options.currencies))}
    />
  );
}
