import { getCurrentSession } from "@/lib/session";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { resendCompanyInvitation } from "@/modules/companies/invitations";

export async function POST(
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
    const result = await resendCompanyInvitation({
      actorUserId: session.user.id,
      companyId: company.id,
      invitationId: id,
    });

    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo reenviar la invitación." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
