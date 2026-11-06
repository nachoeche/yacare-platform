import { getCurrentSession } from "@/lib/session";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { updateMembershipStatus } from "@/modules/companies/memberships";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();

  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("users.manage");
    const body = await request.json();

    if (body.status !== "ACTIVE" && body.status !== "INACTIVE") {
      return Response.json({ error: "Estado inválido." }, { status: 400 });
    }

    await updateMembershipStatus({
      actorUserId: session.user.id,
      companyId: company.id,
      membershipId: id,
      status: body.status,
    });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo actualizar la membresía." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
