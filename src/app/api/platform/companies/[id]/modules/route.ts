import type { Prisma } from "@/generated/prisma/client";
import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { setPlatformCompanyModule } from "@/modules/platform/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requirePlatformAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const module = await setPlatformCompanyModule({
      actorUserId: user.id,
      companyId: id,
      key: String(body.key ?? ""),
      enabled: Boolean(body.enabled),
      ...(body.config !== undefined ? { config: body.config as Prisma.InputJsonValue } : {}),
      ...(body.configVersion !== undefined ? { configVersion: Number(body.configVersion) } : {}),
    });
    return Response.json({ module });
  } catch (error) {
    if (error instanceof PlatformAuthorizationError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el módulo." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
