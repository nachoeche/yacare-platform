import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { checkPlatformTenantHealth } from "@/modules/platform/service";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requirePlatformAdmin();
    const { id } = await context.params;
    return Response.json(await checkPlatformTenantHealth({ actorUserId: user.id, companyId: id }));
  } catch (error) {
    if (error instanceof PlatformAuthorizationError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo ejecutar el health check." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
