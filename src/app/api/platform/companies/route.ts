import { PlatformAuthorizationError, requirePlatformAdmin } from "@/modules/platform/authorization";
import { createPlatformCompany, listPlatformCompanies } from "@/modules/platform/service";

function errorResponse(error: unknown) {
  if (error instanceof PlatformAuthorizationError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return Response.json(
    { error: error instanceof Error ? error.message : "Error inesperado." },
    { status: 400 }
  );
}

export async function GET() {
  try {
    await requirePlatformAdmin();
    return Response.json({ companies: await listPlatformCompanies() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requirePlatformAdmin();
    const body = await request.json();
    const modules = Array.isArray(body.modules) ? body.modules.map(String) : [];
    const result = await createPlatformCompany({
      requestKey: String(body.requestKey ?? ""),
      actorUserId: user.id,
      companyName: String(body.companyName ?? ""),
      ownerEmail: String(body.ownerEmail ?? ""),
      planKey: body.planKey ? String(body.planKey) : undefined,
      modules,
    });
    return Response.json(result, { status: result.replayed ? 200 : 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
