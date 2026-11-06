import { getActiveCompany } from "@/modules/companies/get-active-company";
import { supplierOptions } from "@/modules/suppliers/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("suppliers.read");
    return Response.json({ suppliers: await supplierOptions(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener los proveedores." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
