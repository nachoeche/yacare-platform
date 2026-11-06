import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createExpenseCategory, listExpenseCategories } from "@/modules/expenses/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("expenses.read");
    return Response.json({ categories: await listExpenseCategories(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener las categorías." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("expenses.update");
    return Response.json({ category: await createExpenseCategory(company.id, await request.json()) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear la categoría." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
