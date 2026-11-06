import { getActiveCompany } from "@/modules/companies/get-active-company";
import { addEmployeeDocument } from "@/modules/employees/service";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { company } = await getActiveCompany("employees.update");
    const { id } = await context.params;
    return Response.json(await addEmployeeDocument(company.id, id, await request.json()), { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo agregar el documento." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
