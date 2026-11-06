import { NextResponse } from "next/server";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { startLogisticsPreparation } from "@/modules/logistics/service";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("logistics.prepare", "logistics");
    const operation = await startLogisticsPreparation(company.id, id);
    await recordAuditLogSafe({
      companyId: company.id, userId: session.user.id, action: AUDIT_ACTIONS.LOGISTICS_PREPARATION_CHANGE,
      entityType: "Operation", entityId: id, after: operation, metadata: { event: "START_PREPARATION" },
    });
    return NextResponse.json({ operation });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo iniciar la preparación." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
