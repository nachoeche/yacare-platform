import { NextResponse } from "next/server";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getReturnOverview, registerReturn } from "@/modules/returns/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("operations.read");
    return NextResponse.json(await getReturnOverview(company.id));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudieron cargar las devoluciones." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("inventory.adjust");
    const body = await request.json();
    const record = await registerReturn({
      companyId: company.id,
      operationId: String(body.operationId ?? ""),
      responsibleName: String(body.responsibleName ?? ""),
      returnedAt: body.returnedAt ? new Date(body.returnedAt) : undefined,
      notes: body.notes ?? null,
      items: Array.isArray(body.items) ? body.items.map((item: Record<string, unknown>) => ({
        catalogItemId: String(item.catalogItemId ?? ""),
        source: item.source === "EXTERNAL" ? "EXTERNAL" : "OWNED",
        returnedOkQuantity: Number(item.returnedOkQuantity ?? 0),
        damagedQuantity: Number(item.damagedQuantity ?? 0),
        lostQuantity: Number(item.lostQuantity ?? 0),
      })) : [],
    });
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.RETURN_REGISTER,
      entityType: "ReturnRecord",
      entityId: record?.id ?? null,
      metadata: { operationId: body.operationId },
    });
    return NextResponse.json({ returnRecord: record });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo registrar la devolución." }, { status: 400 });
  }
}
