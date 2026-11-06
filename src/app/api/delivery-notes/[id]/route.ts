import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getDeliveryNote, updateDeliveryNote } from "@/modules/delivery-notes/service";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("delivery_notes.read", "delivery_notes");
    return NextResponse.json({ deliveryNote: await getDeliveryNote(company.id, id) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo obtener el remito." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("delivery_notes.update", "delivery_notes");
    const body = await request.json();
    const deliveryNote = await updateDeliveryNote({
      companyId: company.id,
      id,
      carrierName: body.carrierName,
      notes: body.notes,
      items: Array.isArray(body.items) ? body.items.map((item: { id: string; deliveredQuantity: unknown }) => ({ id: String(item.id), deliveredQuantity: Number(item.deliveredQuantity) })) : undefined,
    });
    return NextResponse.json({ deliveryNote });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el remito." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
