import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { getPlatformCompany } from "@/modules/platform/service";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requirePlatformAdmin();
    const { id } = await context.params;
    const company = await getPlatformCompany(id);
    if (!company) return Response.json({ error: "Empresa inexistente." }, { status: 404 });
    return Response.json({ company });
  } catch (error) {
    if (error instanceof PlatformAuthorizationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "No se pudo consultar la empresa." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
