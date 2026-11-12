import { timeServerStep } from "@/lib/performance";
import { apiErrorResponse } from "@/lib/api-error";
import { NextResponse } from "next/server";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getReturnOverview, registerReturn } from "@/modules/returns/service";

export async function GET() {
  try {
    const { company } = await timeServerStep("returns.list", "authorization", () => getActiveCompany("returns.read", "returns"));
    return NextResponse.json(await timeServerStep("returns.list", "query", () => getReturnOverview(company.id)));
  } catch (error) {
    return apiErrorResponse(error, "No se pudieron cargar las devoluciones.", 400);
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("returns.register", "returns");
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
    return apiErrorResponse(error, "No se pudo registrar la devolución.", 400);
  }
}
