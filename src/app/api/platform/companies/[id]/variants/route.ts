import type { Prisma } from "@/generated/prisma/client";
import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { setPlatformModuleVariant } from "@/modules/platform/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requirePlatformAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const variant = await setPlatformModuleVariant({
      actorUserId: user.id,
      companyId: id,
      slotKey: String(body.slotKey ?? ""),
      variantKey: String(body.variantKey ?? ""),
      ...(body.config !== undefined ? { config: body.config as Prisma.InputJsonValue } : {}),
      ...(body.configVersion !== undefined ? { configVersion: Number(body.configVersion) } : {}),
    });
    return Response.json({ variant });
  } catch (error) {
    if (error instanceof PlatformAuthorizationError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar la variante." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
