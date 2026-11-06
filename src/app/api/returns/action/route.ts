import { NextResponse } from "next/server";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { applyReturnInventoryAction } from "@/modules/returns/service";

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("inventory.adjust", "returns");
    const body = await request.json();
    const action = String(body.action ?? "");
    if (!["REPAIR_START", "REPAIR_COMPLETE", "WRITE_OFF_LOST"].includes(action)) {
      throw new Error("Acción de inventario inválida.");
    }
    const result = await applyReturnInventoryAction({
      companyId: company.id,
      catalogItemId: String(body.catalogItemId ?? ""),
      action: action as "REPAIR_START" | "REPAIR_COMPLETE" | "WRITE_OFF_LOST",
      quantity: Number(body.quantity ?? 0),
      note: body.note ? String(body.note) : undefined,
    });
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.RETURN_REGISTER,
      entityType: "ReturnableInventory",
      entityId: String(body.catalogItemId ?? ""),
      metadata: { action, quantity: Number(body.quantity ?? 0) },
    });
    return NextResponse.json({ inventory: result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el inventario." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
