import { NextResponse } from "next/server";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { voidDeliveryNote } from "@/modules/delivery-notes/service";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("delivery_notes.void", "delivery_notes");
    const body = await request.json();
    const deliveryNote = await voidDeliveryNote(company.id, id, String(body.reason ?? ""));
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELIVERY_NOTE_VOID,
      entityType: "DeliveryNote",
      entityId: id,
      metadata: { reason: deliveryNote.voidReason },
    });
    return NextResponse.json({ deliveryNote });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo anular el remito." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
