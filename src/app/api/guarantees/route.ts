import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createGuarantee, listGuarantees } from "@/modules/payments/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("payments.read");
    return Response.json({ guarantees: await listGuarantees(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener las garantías." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("guarantees.manage");
    const guarantee = await createGuarantee(company.id, await request.json());
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.GUARANTEE_CHANGE,
      entityType: "Guarantee",
      entityId: guarantee.id,
      metadata: {
        change: "RECEIVE",
        amount: Number(guarantee.amount),
        currency: guarantee.currency,
        clientId: guarantee.clientId,
      },
    });
    return Response.json({ guarantee }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo registrar la garantía." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
