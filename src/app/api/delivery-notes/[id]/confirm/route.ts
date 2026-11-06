import { NextResponse } from "next/server";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { confirmDelivery } from "@/modules/delivery-notes/service";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("delivery_notes.confirm", "delivery_notes");
    const body = await request.json();
    const result = await confirmDelivery({
      companyId: company.id,
      id,
      responsibleName: String(body.responsibleName ?? ""),
      deliveredAt: body.deliveredAt ? new Date(body.deliveredAt) : undefined,
      carrierName: body.carrierName ?? null,
      carrierId: body.carrierId ?? null,
      vehicleId: body.vehicleId ?? null,
      notes: body.notes ?? null,
    });
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELIVERY_CONFIRM,
      entityType: "DeliveryNote",
      entityId: id,
      metadata: { deliveryId: result.delivery.id, operationId: result.delivery.operationId, responsibleName: result.delivery.responsibleName },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo confirmar la entrega." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
