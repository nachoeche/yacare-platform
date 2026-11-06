import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createExpenseSubcategory } from "@/modules/expenses/service";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("expenses.update");
    return Response.json({ subcategory: await createExpenseSubcategory(company.id, await request.json()) }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear la subcategoría." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
