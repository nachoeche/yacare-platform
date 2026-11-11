import { timeServerStep } from "@/lib/performance";
import { apiErrorResponse } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createDeliveryNote, listDeliveryNotes } from "@/modules/delivery-notes/service";

export async function GET() {
  try {
    const { company } = await timeServerStep("delivery-notes.list", "authorization", () => getActiveCompany("delivery_notes.read", "delivery_notes"));
    return NextResponse.json({ deliveryNotes: await timeServerStep("delivery-notes.list", "query", () => listDeliveryNotes(company.id)) });
  } catch (error) {
    return apiErrorResponse(error, "No se pudieron obtener los remitos.", 400);
  }
}

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("delivery_notes.create", "delivery_notes");
    const body = await request.json();
    const deliveryNote = await createDeliveryNote({
      companyId: company.id,
      operationId: String(body.operationId ?? ""),
      carrierName: body.carrierName ?? null,
      carrierId: body.carrierId ?? null,
      vehicleId: body.vehicleId ?? null,
      notes: body.notes ?? null,
    });
    return NextResponse.json({ deliveryNote }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error, "No se pudo generar el remito.", 400);
  }
}
