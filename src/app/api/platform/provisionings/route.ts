import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { listCompanyProvisionings } from "@/modules/provisioning/service";

export async function GET(request: Request) {
  try {
    await requirePlatformAdmin();
    const take = Number(new URL(request.url).searchParams.get("take") ?? "50");
    return Response.json({ provisionings: await listCompanyProvisionings(Number.isFinite(take) ? take : 50) });
  } catch (error) {
    if (error instanceof PlatformAuthorizationError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "No se pudo consultar el historial de provisioning." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
