import { getCurrentSession } from "@/lib/session";
import { getUserAvatar, saveUserAvatar } from "@/modules/user-profile/service";
export const runtime = "nodejs";
export async function GET() {
  const session = await getCurrentSession();
  if (!session) return new Response(null, { status: 401 });
  try {
    const image = await getUserAvatar(session.user.id);
    if (!image) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
    return new Response(new Uint8Array(image.bytes), { headers: { "Content-Type": image.mimeType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 404 }); }
}
export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "No autenticado." }, { status: 401 });
  try {
    const data = await request.formData(); const file = data.get("file");
    if (!(file instanceof File)) throw new Error("Seleccioná un archivo.");
    return Response.json(await saveUserAvatar(session.user.id, file));
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Error al guardar avatar." }, { status: 400 }); }
}
export async function DELETE() {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "No autenticado." }, { status: 401 });
  try { return Response.json(await saveUserAvatar(session.user.id, null)); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Error al eliminar avatar." }, { status: 400 }); }
}
