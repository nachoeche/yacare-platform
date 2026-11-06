import { getCurrentSession } from "@/lib/session";
import { setActiveCompanyForUser } from "@/modules/companies/tenant-context";

export async function POST(request: Request) {
  const session = await getCurrentSession();

  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const companyId = typeof body.companyId === "string" ? body.companyId : "";

    if (!companyId) {
      return Response.json({ error: "companyId is required" }, { status: 400 });
    }

    await setActiveCompanyForUser(session.user.id, companyId);

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo cambiar de empresa." },
      { status: 403 }
    );
  }
}
