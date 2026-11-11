import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  PERMISSION_DEFINITIONS,
  SYSTEM_ROLE_LABELS,
  SYSTEM_ROLE_PERMISSIONS,
  type PermissionKey,
} from "@/modules/rbac/permissions";

type TransactionClient = Prisma.TransactionClient;
type DbClient = TransactionClient | typeof prisma;

export async function ensurePermissionCatalog(db: DbClient = prisma) {
  for (const permission of PERMISSION_DEFINITIONS) {
    await db.permission.upsert({
      where: { key: permission.key },
      create: permission,
      update: {
        name: permission.name,
        description: permission.description,
      },
    });
  }
}

export async function ensureSystemRolesForCompany(
  companyId: string,
  db: DbClient = prisma
) {
  await ensurePermissionCatalog(db);

  const permissions = await db.permission.findMany({
    select: { id: true, key: true },
  });
  const permissionByKey = new Map(permissions.map((item) => [item.key, item.id]));

  const result: Partial<Record<"OWNER" | "ADMIN" | "MEMBER", string>> = {};

  for (const roleKey of ["OWNER", "ADMIN", "MEMBER"] as const) {
    const existingRole = await db.role.findUnique({
      where: { companyId_key: { companyId, key: roleKey } },
      select: { id: true },
    });

    const role = existingRole
      ? await db.role.update({
          where: { id: existingRole.id },
          data: { isSystem: true },
        })
      : await db.role.create({
          data: {
            companyId,
            key: roleKey,
            name: SYSTEM_ROLE_LABELS[roleKey],
            description: `Rol base ${SYSTEM_ROLE_LABELS[roleKey]} de Yacaré.`,
            isSystem: true,
          },
        });

    result[roleKey] = role.id;

    // OWNER is the only immutable super-role and is always synchronized with
    // the complete permission catalog. ADMIN and MEMBER are seeded once and
    // then remain customizable per company.
    if (!existingRole || roleKey === "OWNER") {
      const desiredPermissionIds = SYSTEM_ROLE_PERMISSIONS[roleKey]
        .map((key) => permissionByKey.get(key))
        .filter((id): id is string => Boolean(id));

      await db.rolePermission.deleteMany({ where: { roleId: role.id } });
      if (desiredPermissionIds.length) {
        await db.rolePermission.createMany({
          data: desiredPermissionIds.map((permissionId) => ({
            roleId: role.id,
            permissionId,
          })),
          skipDuplicates: true,
        });
      }
    }
  }

  return result as Record<"OWNER" | "ADMIN" | "MEMBER", string>;
}

export async function assignSystemRoleToMembership(input: {
  companyUserId: string;
  companyId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  db?: DbClient;
}) {
  const db = input.db ?? prisma;
  const roles = await ensureSystemRolesForCompany(input.companyId, db);

  await db.companyUserRole.deleteMany({
    where: {
      companyUserId: input.companyUserId,
      role: { isSystem: true },
    },
  });

  await db.companyUserRole.upsert({
    where: {
      companyUserId_roleId: {
        companyUserId: input.companyUserId,
        roleId: roles[input.role],
      },
    },
    create: {
      companyUserId: input.companyUserId,
      roleId: roles[input.role],
      companyId: input.companyId,
    },
    update: {},
  });
}

export async function getMembershipAuthorization(companyUserId: string) {
  // A single parameterized PostgreSQL read replaces nested Prisma relation
  // loading (membership roles -> role permissions -> permission keys).
  // LEFT JOIN is intentional: roles with no permissions must still be returned
  // because role-scoped feature flags depend on their IDs.
  const rows = await prisma.$queryRaw<
    Array<{ roleId: string; permissionKey: string | null }>
  >`
    SELECT cur."roleId" AS "roleId", p."key" AS "permissionKey"
    FROM "CompanyUserRole" AS cur
    LEFT JOIN "RolePermission" AS rp ON rp."roleId" = cur."roleId"
    LEFT JOIN "Permission" AS p ON p."id" = rp."permissionId"
    WHERE cur."companyUserId" = ${companyUserId}
  `;

  const permissions = new Set<string>();
  const roleIds = new Set<string>();
  for (const row of rows) {
    roleIds.add(row.roleId);
    if (row.permissionKey !== null) permissions.add(row.permissionKey);
  }

  return {
    permissions: [...permissions].sort() as PermissionKey[],
    roleIds: [...roleIds],
  };
}

export async function getMembershipPermissions(companyUserId: string) {
  return (await getMembershipAuthorization(companyUserId)).permissions;
}

export async function listCompanyRoles(companyId: string) {
  return prisma.role.findMany({
    where: { companyId },
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
    include: {
      permissions: {
        include: { permission: true },
        orderBy: { permission: { key: "asc" } },
      },
      _count: { select: { members: true } },
    },
  });
}

export async function createCustomRole(input: {
  companyId: string;
  name: string;
  description?: string;
  permissionKeys: PermissionKey[];
}) {
  const name = input.name.trim();
  if (!name) throw new Error("El nombre del rol es obligatorio.");

  const keyBase = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "CUSTOM";

  let key = keyBase;
  let suffix = 2;
  while (await prisma.role.findUnique({ where: { companyId_key: { companyId: input.companyId, key } } })) {
    key = `${keyBase}_${suffix++}`;
  }

  const permissions = await prisma.permission.findMany({
    where: { key: { in: input.permissionKeys } },
    select: { id: true, key: true },
  });

  if (permissions.length !== new Set(input.permissionKeys).size) {
    throw new Error("Uno o más permisos no existen.");
  }

  return prisma.role.create({
    data: {
      companyId: input.companyId,
      key,
      name,
      description: input.description?.trim() || null,
      isSystem: false,
      permissions: {
        create: permissions.map((permission) => ({ permissionId: permission.id })),
      },
    },
  });
}

export async function updateRole(input: {
  companyId: string;
  roleId: string;
  name: string;
  description?: string;
  permissionKeys: PermissionKey[];
}) {
  const role = await prisma.role.findFirst({
    where: { id: input.roleId, companyId: input.companyId },
  });
  if (!role) throw new Error("El rol no existe.");
  if (role.key === "OWNER") throw new Error("El rol OWNER es un rol de sistema inmutable.");

  const name = input.name.trim();
  if (!name) throw new Error("El nombre del rol es obligatorio.");

  const permissions = await prisma.permission.findMany({
    where: { key: { in: input.permissionKeys } },
    select: { id: true },
  });
  if (permissions.length !== new Set(input.permissionKeys).size) {
    throw new Error("Uno o más permisos no existen.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
    return tx.role.update({
      where: { id: role.id },
      data: {
        name,
        description: input.description?.trim() || null,
        permissions: {
          create: permissions.map((permission) => ({ permissionId: permission.id })),
        },
      },
    });
  });
}

export async function deleteCustomRole(companyId: string, roleId: string) {
  const role = await prisma.role.findFirst({
    where: { id: roleId, companyId },
    include: { _count: { select: { members: true } } },
  });
  if (!role) throw new Error("El rol no existe.");
  if (role.isSystem) throw new Error("Los roles base no pueden eliminarse.");

  // CompanyUserRole and RolePermission use ON DELETE CASCADE. Deleting a
  // custom role therefore removes its assignments and permission links, while
  // every affected membership keeps its mandatory base role.
  await prisma.role.delete({ where: { id: role.id } });
}

export async function setMembershipRoles(input: {
  companyId: string;
  membershipId: string;
  roleIds: string[];
}) {
  const membership = await prisma.companyUser.findFirst({
    where: { id: input.membershipId, companyId: input.companyId },
  });
  if (!membership) throw new Error("La membresía no pertenece a esta empresa.");

  const roles = await prisma.role.findMany({
    where: { id: { in: input.roleIds }, companyId: input.companyId },
    select: { id: true, key: true, isSystem: true },
  });
  if (roles.length !== new Set(input.roleIds).size) {
    throw new Error("Uno o más roles no pertenecen a esta empresa.");
  }

  const systemKeys = roles.filter((role) => role.isSystem).map((role) => role.key);
  if (systemKeys.length !== 1) {
    throw new Error("Cada usuario debe tener exactamente un rol base (OWNER, ADMIN o MEMBER).");
  }

  const nextLegacyRole: "OWNER" | "ADMIN" | "MEMBER" = systemKeys.includes("OWNER")
    ? "OWNER"
    : systemKeys.includes("ADMIN")
      ? "ADMIN"
      : "MEMBER";

  if (membership.role === "OWNER" && nextLegacyRole !== "OWNER" && membership.status === "ACTIVE") {
    const activeOwners = await prisma.companyUser.count({
      where: { companyId: input.companyId, role: "OWNER", status: "ACTIVE" },
    });
    if (activeOwners <= 1) {
      throw new Error("La empresa debe conservar al menos un OWNER activo.");
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.companyUserRole.deleteMany({ where: { companyUserId: membership.id } });
    if (roles.length) {
      await tx.companyUserRole.createMany({
        data: roles.map((role) => ({ companyUserId: membership.id, roleId: role.id, companyId: input.companyId })),
        skipDuplicates: true,
      });
    }
    await tx.companyUser.update({
      where: { id: membership.id },
      data: { role: nextLegacyRole },
    });
  });
}

