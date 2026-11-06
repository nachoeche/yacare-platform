import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { setPlatformTenantStatus } from "@/modules/platform/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requirePlatformAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const status = body.status === "ACTIVE" ? "ACTIVE" : body.status === "SUSPENDED" ? "SUSPENDED" : null;
    if (!status) return Response.json({ error: "Estado inválido." }, { status: 400 });
    const connection = await setPlatformTenantStatus({ actorUserId: user.id, companyId: id, status });
    return Response.json({ connection });
  } catch (error) {
    if (error instanceof PlatformAuthorizationError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el tenant." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
