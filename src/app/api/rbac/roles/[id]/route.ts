import { prisma } from "@/lib/prisma";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSIONS, type PermissionKey } from "@/modules/rbac/permissions";
import { deleteCustomRole, updateRole } from "@/modules/rbac/service";

async function getRoleSnapshot(companyId: string, roleId: string) {
  return prisma.role.findFirst({
    where: { id: roleId, companyId },
    select: {
      id: true,
      key: true,
      name: true,
      description: true,
      isSystem: true,
      permissions: {
        select: { permission: { select: { key: true } } },
      },
      _count: { select: { members: true } },
    },
  });
}

function normalizeRoleSnapshot(role: Awaited<ReturnType<typeof getRoleSnapshot>>) {
  if (!role) return undefined;
  return {
    id: role.id,
    key: role.key,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    permissionKeys: role.permissions.map((item) => item.permission.key).sort(),
    assignments: role._count.members,
  };
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { tenant, session } = await requirePermission(PERMISSIONS.ROLES_MANAGE);
    const { id } = await context.params;
    const body = await request.json();
    const permissionKeys = Array.isArray(body.permissionKeys)
      ? body.permissionKeys.filter((item: unknown): item is PermissionKey => typeof item === "string")
      : [];

    const before = await getRoleSnapshot(tenant.companyId, id);
    const role = await updateRole({
      companyId: tenant.companyId,
      roleId: id,
      name: typeof body.name === "string" ? body.name : "",
      description: typeof body.description === "string" ? body.description : undefined,
      permissionKeys,
    });
    const after = await getRoleSnapshot(tenant.companyId, id);

    await recordAuditLogSafe({
      companyId: tenant.companyId,
      userId: session.user.id,
      action: AUDIT_ACTIONS.ROLE_CHANGE,
      entityType: "Role",
      entityId: id,
      before: normalizeRoleSnapshot(before),
      after: normalizeRoleSnapshot(after),
      metadata: { changeType: "ROLE_UPDATED" },
    });

    return Response.json(role);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el rol." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { tenant, session } = await requirePermission(PERMISSIONS.ROLES_MANAGE);
    const { id } = await context.params;
    const before = await getRoleSnapshot(tenant.companyId, id);

    await deleteCustomRole(tenant.companyId, id);

    await recordAuditLogSafe({
      companyId: tenant.companyId,
      userId: session.user.id,
      action: AUDIT_ACTIONS.ROLE_CHANGE,
      entityType: "Role",
      entityId: id,
      before: normalizeRoleSnapshot(before),
      metadata: { changeType: "ROLE_DELETED" },
    });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar el rol." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
