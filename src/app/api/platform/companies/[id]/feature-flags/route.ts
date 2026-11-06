import type { Prisma } from "@/generated/prisma/client";
import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { setPlatformFeatureFlag } from "@/modules/platform/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requirePlatformAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const flag = await setPlatformFeatureFlag({
      actorUserId: user.id,
      companyId: id,
      key: String(body.key ?? ""),
      enabled: Boolean(body.enabled),
      scope: body.scope === "USER" || body.scope === "ROLE" ? body.scope : "COMPANY",
      subjectId: body.subjectId !== undefined ? String(body.subjectId) : undefined,
      ...(body.config !== undefined ? { config: body.config as Prisma.InputJsonValue } : {}),
    });
    return Response.json({ flag });
  } catch (error) {
    if (error instanceof PlatformAuthorizationError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el feature flag." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
