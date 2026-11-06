import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { listPlatformAuditLogs } from "@/modules/platform/service";

export async function GET(request: Request) {
  try {
    await requirePlatformAdmin();
    const take = Number(new URL(request.url).searchParams.get("take") ?? "100");
    return Response.json({ audit: await listPlatformAuditLogs(Number.isFinite(take) ? take : 100) });
  } catch (error) {
    if (error instanceof PlatformAuthorizationError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "No se pudo consultar la auditoría de plataforma." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
