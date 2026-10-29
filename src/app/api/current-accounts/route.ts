import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createManualAccountEntry, listCurrentAccountEntries } from "@/modules/current-accounts/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function GET() {
  try {
    const { company } = await getActiveCompany("current_accounts.read");
    return Response.json({ entries: await listCurrentAccountEntries(company.id) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo obtener la cuenta corriente." }, { status: 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("current_accounts.adjust");
    const entry = await createManualAccountEntry(company.id, session.user.id, await request.json());
    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.ACCOUNT_ENTRY_ADJUSTMENT,
      entityType: "AccountEntry",
      entityId: entry.id,
      metadata: { type: entry.type, amount: Number(entry.amount), currency: entry.currency, clientId: entry.clientId, description: entry.description },
    });
    return Response.json({ entry }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo registrar el movimiento." }, { status: 400 });
  }
}
