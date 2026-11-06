import { NextResponse } from "next/server";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { setPreparedQuantity } from "@/modules/logistics/service";

type Context = { params: Promise<{ id: string; catalogItemId: string }> };

export async function PATCH(request: Request, context: Context) {
  try {
    const { id, catalogItemId } = await context.params;
    const { company, session } = await getActiveCompany("logistics.prepare", "logistics");
    const body = await request.json();
    const result = await setPreparedQuantity(company.id, id, catalogItemId, Number(body.preparedQuantity));
    await recordAuditLogSafe({
      companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.LOGISTICS_PREPARATION_CHANGE,
      entityType: "Operation", entityId: id, metadata: { event: "SET_PREPARED_QUANTITY", catalogItemId, preparedQuantity: Number(body.preparedQuantity) },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo actualizar la cantidad preparada." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
