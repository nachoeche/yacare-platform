import { getCurrentSession } from "@/lib/session";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createCompanyInvitation } from "@/modules/companies/invitations";

export async function POST(request: Request) {
  const session = await getCurrentSession();

  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { company } = await getActiveCompany("users.invite");
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email : "";
    const role = body.role === "ADMIN" ? "ADMIN" : "MEMBER";

    const result = await createCompanyInvitation({
      actorUserId: session.user.id,
      companyId: company.id,
      email,
      role,
    });

    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo crear la invitación." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
