import { getTenantContext } from "@/modules/companies/tenant-context";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { saveIntegrationSecret, revokeIntegrationSecret } from "@/modules/secret-vault/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const expected = process.env.BETTER_AUTH_URL ?? new URL(request.url).origin;
  return Boolean(origin && origin === new URL(expected).origin);
}

async function action(request: Request, revoke: boolean) {
  const { tenant } = await getTenantContext();
  if (!tenant.permissions.includes(PERMISSIONS.INTEGRATIONS_SECRETS_MANAGE)) return Response.json({ error: "Sin permiso para administrar credenciales." }, { status: 403, headers });
  if (!sameOrigin(request)) return Response.json({ error: "Origen no permitido." }, { status: 403, headers });
  const max = 70000;
  if (Number(request.headers.get("content-length") ?? 0) > max) return Response.json({ error: "Solicitud demasiado grande." }, { status: 413, headers });
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > max) return Response.json({ error: "Solicitud demasiado grande." }, { status: 413, headers });
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid body");
    body = parsed as Record<string, unknown>;
    const allowed = revoke ? ["provider"] : ["provider", "value"];
    if (Object.keys(body).some((key) => !allowed.includes(key))) throw new Error("Invalid fields");
  } catch { return Response.json({ error: "Solicitud inválida." }, { status: 400, headers }); }
  try {
    const scope = { companyId: tenant.companyId, userId: tenant.userId, enabledModules: tenant.enabledModules, provider: body.provider };
    const result = revoke ? await revokeIntegrationSecret(scope) : await saveIntegrationSecret({ ...scope, value: body.value });
    return Response.json({ credential: result }, { headers });
  } catch {
    // Never echo error details that might contain credential material or storage internals.
    return Response.json({ error: "No se pudo procesar la credencial. Verificá configuración, permisos y disponibilidad del almacén seguro." }, { status: 400, headers });
  }
}
export async function PUT(request: Request) { return action(request, false); }
export async function DELETE(request: Request) { return action(request, true); }
