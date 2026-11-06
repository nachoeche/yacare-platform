import { RolesClient } from "@/components/rbac/roles-client";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSION_DEFINITIONS, PERMISSIONS } from "@/modules/rbac/permissions";
import { listCompanyRoles } from "@/modules/rbac/service";

export default async function RolesPage() {
  const { tenant, session } = await requirePermission(PERMISSIONS.ROLES_READ);
  const [roles, members] = await Promise.all([
    listCompanyRoles(tenant.companyId),
    prisma.companyUser.findMany({
      where: { companyId: tenant.companyId },
      orderBy: { createdAt: "asc" },
      include: {
        user: { select: { id: true, name: true, email: true } },
        assignedRoles: { select: { roleId: true } },
      },
    }),
  ]);

  return (
    <RolesClient
      canManage={tenant.permissions.includes(PERMISSIONS.ROLES_MANAGE)}
      currentUserId={session.user.id}
      permissions={PERMISSION_DEFINITIONS}
      roles={roles.map((role) => ({
        id: role.id,
        key: role.key,
        name: role.name,
        description: role.description,
        isSystem: role.isSystem,
        memberCount: role._count.members,
        permissionKeys: role.permissions.map((entry) => entry.permission.key),
      }))}
      members={members.map((member) => ({
        id: member.id,
        userId: member.user.id,
        name: member.user.name,
        email: member.user.email,
        status: member.status,
        roleIds: member.assignedRoles.map((entry) => entry.roleId),
      }))}
    />
  );
}
