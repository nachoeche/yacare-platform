import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listLogisticsOperations } from "@/modules/logistics/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("operations.read");
    return NextResponse.json({ operations: await listLogisticsOperations(company.id) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo obtener la preparación logística." }, { status: 400 });
  }
}
