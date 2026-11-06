import { getActiveCompany } from "@/modules/companies/get-active-company";
import { resolveGuarantee } from "@/modules/payments/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { company, session } = await getActiveCompany("guarantees.manage");
    const { id } = await params;
    const guarantee = await resolveGuarantee(company.id, id, await request.json());
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.GUARANTEE_CHANGE,
      entityType: "Guarantee",
      entityId: id,
      metadata: {
        change: "RESOLVE",
        status: guarantee.status,
        retainedAmount: Number(guarantee.retainedAmount),
        currency: guarantee.currency,
      },
    });
    return Response.json({ guarantee });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo resolver la garantía." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
