import { getCurrentSession } from "@/lib/session";
import { getUserProfile, updateUserProfile } from "@/modules/user-profile/service";
export const runtime = "nodejs";
export async function GET() {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "No autenticado." }, { status: 401 });
  return Response.json(await getUserProfile(session.user.id), { headers: { "Cache-Control": "private, no-store" } });
}
export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "No autenticado." }, { status: 401 });
  try { return Response.json(await updateUserProfile(session.user.id, await request.json()), { headers: { "Cache-Control": "private, no-store" } }); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Error al actualizar el perfil." }, { status: 400 }); }
}
