import { NextResponse } from "next/server";

import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import {
  changeSubrentalStatus,
  deleteDraftSubrental,
  updateDraftSubrental,
} from "@/modules/subrentals/service";

type Context = { params: Promise<{ id: string }> };

const statuses = ["CONFIRMED", "CANCELLED", "COMPLETED"] as const;

export async function PUT(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("subrentals.manage", "subrentals");
    const body = await request.json();

    const updated = await updateDraftSubrental(company.id, id, {
      catalogItemId: String(body.catalogItemId ?? ""),
      operationId: typeof body.operationId === "string" && body.operationId ? body.operationId : null,
      supplierId: typeof body.supplierId === "string" && body.supplierId ? body.supplierId : null,
      providerName: String(body.providerName ?? ""),
      quantity: Number(body.quantity),
      startsAt: String(body.startsAt ?? ""),
      endsAt: String(body.endsAt ?? ""),
      totalCost: Number(body.totalCost ?? 0),
      notes: typeof body.notes === "string" ? body.notes : null,
    });

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.SUBRENTAL_CHANGE,
      entityType: "Subrental",
      entityId: id,
      after: updated,
      metadata: { event: "UPDATE" },
    });

    return NextResponse.json({ subrental: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo actualizar el subalquiler." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("subrentals.manage", "subrentals");
    const body = await request.json();
    const status = body.status;

    if (!statuses.includes(status)) {
      return NextResponse.json({ error: "El estado solicitado es inválido." }, { status: 400 });
    }

    const updated = await changeSubrentalStatus(company.id, id, status);

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.SUBRENTAL_CHANGE,
      entityType: "Subrental",
      entityId: id,
      after: updated,
      metadata: { event: "STATUS_CHANGE", status },
    });

    return NextResponse.json({ subrental: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo cambiar el estado del subalquiler." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("subrentals.manage", "subrentals");
    await deleteDraftSubrental(company.id, id);

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELETE,
      entityType: "Subrental",
      entityId: id,
      metadata: { event: "DELETE_DRAFT" },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo eliminar el subalquiler." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
