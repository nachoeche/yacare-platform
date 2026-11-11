import { timeServerStep } from "@/lib/performance";
import { NextResponse } from "next/server";

import { apiErrorResponse } from "@/lib/api-error";
import { carrierOptions } from "@/modules/carriers/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listLogisticsOperations } from "@/modules/logistics/service";

export async function GET() {
  try {
    const { company } = await timeServerStep("delivery-notes.options", "authorization", () => getActiveCompany("delivery_notes.create", "delivery_notes"));
    const [operations, carriers] = await Promise.all([
      timeServerStep("delivery-notes.options", "operations", () => listLogisticsOperations(company.id)),
      timeServerStep("delivery-notes.options", "carriers", () => carrierOptions(company.id)),
    ]);

    return NextResponse.json({ operations, carriers });
  } catch (error) {
    return apiErrorResponse(error, "No se pudieron cargar las opciones para generar el remito.", 400);
  }
}
