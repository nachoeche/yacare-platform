import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { setMembershipRoles } from "@/modules/rbac/service";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { tenant, membership } = await requirePermission(PERMISSIONS.ROLES_MANAGE);
    const { id } = await context.params;
    const body = await request.json();
    const roleIds = Array.isArray(body.roleIds)
      ? body.roleIds.filter((item: unknown): item is string => typeof item === "string")
      : [];

    if (id === membership.id) {
      throw new Error("No podés modificar tus propios roles desde esta pantalla.");
    }

    await setMembershipRoles({ companyId: tenant.companyId, membershipId: id, roleIds });
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron actualizar los roles." }, { status: 400 });
  }
}
