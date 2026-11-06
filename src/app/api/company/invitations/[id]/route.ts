import { getCurrentSession } from "@/lib/session";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { revokeCompanyInvitation } from "@/modules/companies/invitations";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();

  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("users.invite");
    await revokeCompanyInvitation({
      actorUserId: session.user.id,
      companyId: company.id,
      invitationId: id,
    });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo revocar la invitación." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
