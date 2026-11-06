import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSION_DEFINITIONS, PERMISSIONS, type PermissionKey } from "@/modules/rbac/permissions";
import { createCustomRole, listCompanyRoles } from "@/modules/rbac/service";

export async function GET() {
  try {
    const { tenant } = await requirePermission(PERMISSIONS.ROLES_READ);
    const roles = await listCompanyRoles(tenant.companyId);
    return Response.json({ roles, permissions: PERMISSION_DEFINITIONS });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron obtener los roles." }, { status: 403 });
  }
}

export async function POST(request: Request) {
  try {
    const { tenant, session } = await requirePermission(PERMISSIONS.ROLES_MANAGE);
    const body = await request.json();
    const permissionKeys = Array.isArray(body.permissionKeys)
      ? body.permissionKeys.filter((item: unknown): item is PermissionKey => typeof item === "string")
      : [];

    const role = await createCustomRole({
      companyId: tenant.companyId,
      name: typeof body.name === "string" ? body.name : "",
      description: typeof body.description === "string" ? body.description : undefined,
      permissionKeys,
    });

    await recordAuditLogSafe({
      companyId: tenant.companyId,
      userId: session.user.id,
      action: AUDIT_ACTIONS.ROLE_CHANGE,
      entityType: "Role",
      entityId: role.id,
      after: {
        id: role.id,
        key: role.key,
        name: role.name,
        description: role.description,
        permissionKeys,
      },
      metadata: { changeType: "ROLE_CREATED" },
    });

    return Response.json(role, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo crear el rol." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
