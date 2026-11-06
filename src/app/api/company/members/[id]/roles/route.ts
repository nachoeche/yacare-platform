import { prisma } from "@/lib/prisma";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { setMembershipRoles } from "@/modules/rbac/service";

async function getMembershipRoleSnapshot(companyId: string, membershipId: string) {
  const membership = await prisma.companyUser.findFirst({
    where: { id: membershipId, companyId },
    select: {
      id: true,
      userId: true,
      role: true,
      assignedRoles: {
        select: { role: { select: { id: true, key: true, name: true } } },
      },
    },
  });

  if (!membership) return undefined;

  return {
    membershipId: membership.id,
    targetUserId: membership.userId,
    baseRole: membership.role,
    roles: membership.assignedRoles
      .map((item) => ({ id: item.role.id, key: item.role.key, name: item.role.name }))
      .sort((a, b) => a.key.localeCompare(b.key)),
  };
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { tenant, membership, session } = await requirePermission(PERMISSIONS.ROLES_MANAGE);
    const { id } = await context.params;
    const body = await request.json();
    const roleIds = Array.isArray(body.roleIds)
      ? body.roleIds.filter((item: unknown): item is string => typeof item === "string")
      : [];

    if (id === membership.id) {
      throw new Error("No podés modificar tus propios roles desde esta pantalla.");
    }

    const before = await getMembershipRoleSnapshot(tenant.companyId, id);
    await setMembershipRoles({ companyId: tenant.companyId, membershipId: id, roleIds });
    const after = await getMembershipRoleSnapshot(tenant.companyId, id);

    await recordAuditLogSafe({
      companyId: tenant.companyId,
      userId: session.user.id,
      action: AUDIT_ACTIONS.ROLE_CHANGE,
      entityType: "CompanyUser",
      entityId: id,
      before,
      after,
      metadata: { changeType: "MEMBERSHIP_ROLES_UPDATED" },
    });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron actualizar los roles." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
