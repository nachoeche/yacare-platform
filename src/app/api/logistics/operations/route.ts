import { apiErrorResponse } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listLogisticsOperations } from "@/modules/logistics/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("operations.read", "logistics");
    return NextResponse.json({ operations: await listLogisticsOperations(company.id) });
  } catch (error) {
    return apiErrorResponse(error, "No se pudo obtener la preparación logística.", 400);
  }
}
