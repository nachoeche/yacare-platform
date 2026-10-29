import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createDeliveryNote, listDeliveryNotes } from "@/modules/delivery-notes/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("operations.read");
    return NextResponse.json({ deliveryNotes: await listDeliveryNotes(company.id) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudieron obtener los remitos." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("operations.update");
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
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo generar el remito." }, { status: 400 });
  }
}
