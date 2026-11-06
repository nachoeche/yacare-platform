import { getCurrentSession } from "@/lib/session";
import { acceptCompanyInvitation } from "@/modules/companies/invitations";

export async function POST(request: Request) {
  const session = await getCurrentSession();

  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token : "";

    if (!token) {
      return Response.json({ error: "Token requerido." }, { status: 400 });
    }

    await acceptCompanyInvitation({
      token,
      userId: session.user.id,
      userEmail: session.user.email,
    });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo aceptar la invitación." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
