import { getActiveCompany } from "@/modules/companies/get-active-company";
import { updateRecurringExpense } from "@/modules/expenses/service";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company } = await getActiveCompany("expenses.update");
    const { id } = await params;
    return Response.json({ recurring: await updateRecurringExpense(company.id, id, await request.json()) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el gasto recurrente." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
