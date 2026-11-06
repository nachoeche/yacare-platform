import { NextResponse } from "next/server";

import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import {
  createSubrental,
  listSubrentals,
} from "@/modules/subrentals/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("subrentals.read", "subrentals");
    return NextResponse.json({ subrentals: await listSubrentals(company.id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudieron obtener los subalquileres." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("subrentals.manage", "subrentals");
    const body = await request.json();

    const created = await createSubrental(company.id, {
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
      entityId: created.id,
      after: created,
      metadata: { event: "CREATE" },
    });

    return NextResponse.json({ subrental: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo crear el subalquiler." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
