import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSIONS, type PermissionKey } from "@/modules/rbac/permissions";
import { deleteCustomRole, updateRole } from "@/modules/rbac/service";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { tenant } = await requirePermission(PERMISSIONS.ROLES_MANAGE);
    const { id } = await context.params;
    const body = await request.json();
    const permissionKeys = Array.isArray(body.permissionKeys)
      ? body.permissionKeys.filter((item: unknown): item is PermissionKey => typeof item === "string")
      : [];
    const role = await updateRole({
      companyId: tenant.companyId,
      roleId: id,
      name: typeof body.name === "string" ? body.name : "",
      description: typeof body.description === "string" ? body.description : undefined,
      permissionKeys,
    });
    return Response.json(role);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el rol." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { tenant } = await requirePermission(PERMISSIONS.ROLES_MANAGE);
    const { id } = await context.params;
    await deleteCustomRole(tenant.companyId, id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar el rol." }, { status: 400 });
  }
}
