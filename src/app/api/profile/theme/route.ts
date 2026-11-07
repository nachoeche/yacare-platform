import { getCurrentSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/** Save the theme independently of profile form fields, without changing permissions. */
export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "No autenticado." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); }
  catch { return Response.json({ error: "JSON inválido." }, { status: 400 }); }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Datos inválidos." }, { status: 400 });
  }
  const fields = body as Record<string, unknown>;
  if (Object.keys(fields).length !== 1 || !["system", "light", "dark"].includes(fields.theme as string)) {
    return Response.json({ error: "Tema inválido." }, { status: 400 });
  }

  try {
    const preference = await prisma.userPreference.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, theme: fields.theme as string },
      update: { theme: fields.theme as string },
      select: { theme: true },
    });
    return Response.json(preference, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "No se pudo guardar la preferencia." }, { status: 500 });
  }
}
