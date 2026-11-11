import { cache } from "react";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { getMembershipAuthorization } from "@/modules/rbac/service";
import { effectivePermissions } from "@/modules/entitlements/permission-map";
import { loadTenantVariantRows, resolveTenantCapabilities, type TenantCapabilities } from "@/modules/capabilities/resolver";
import { getUserWorkspaceSnapshot } from "@/modules/companies/user-workspace-snapshot";

export type TenantContext = {
  userId: string;
  companyId: string;
  membershipId: string;
  membershipStatus: "ACTIVE";
  role: "OWNER" | "ADMIN" | "MEMBER";
  permissions: string[];
  enabledModules: string[];
  capabilities: TenantCapabilities;
  company: {
    id: string;
    name: string;
    slug: string;
  };
};

export async function resolveActiveMembership(userId: string) {
  // One request-scoped read supplies both the active membership and the
  // workspace switcher in DashboardLayout. Previously this path issued a
  // user lookup followed by a separate companyUser lookup on every request.
  const user = await getUserWorkspaceSnapshot(userId);

  if (!user) {
    return null;
  }

  const activeMembership = user.activeCompanyId
    ? user.companies.find((item) => item.companyId === user.activeCompanyId)
    : undefined;

  if (activeMembership) {
    return activeMembership;
  }

  // The database query already orders memberships by role and creation time.
  const fallbackMembership = user.companies[0] ?? null;

  if (!fallbackMembership) {
    if (user.activeCompanyId) {
      await prisma.user.update({
        where: { id: userId },
        data: { activeCompanyId: null },
      });
    }

    return null;
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { activeCompanyId: fallbackMembership.companyId },
    }),
    prisma.companyUser.update({
      where: { id: fallbackMembership.id },
      data: { lastAccessedAt: new Date() },
    }),
  ]);

  return fallbackMembership;
}

export const getTenantContext = cache(async function getTenantContext(): Promise<{
  session: NonNullable<Awaited<ReturnType<typeof getCurrentSession>>>;
  tenant: TenantContext;
  membership: NonNullable<Awaited<ReturnType<typeof resolveActiveMembership>>>;
}> {
  const contextStartedAt = performance.now();
  const session = await getCurrentSession();
  const sessionDurationMs = performance.now() - contextStartedAt;

  if (!session?.user) {
    redirect("/login");
  }

  const membership = await resolveActiveMembership(session.user.id);
  const membershipDurationMs = performance.now() - contextStartedAt - sessionDurationMs;

  if (!membership) {
    redirect("/register");
  }

  // These three reads are independent once membership is resolved. In
  // particular, variants must not wait for RBAC even though feature flags do.
  const variantRowsPromise = loadTenantVariantRows(membership.companyId);
  const authorizationStartedAt = performance.now();
  const authorizationPromise = getMembershipAuthorization(membership.id).then((value) => ({
    value,
    durationMs: performance.now() - authorizationStartedAt,
  }));
  const modulesStartedAt = performance.now();
  const modulesPromise = prisma.companyModule.findMany({
    where: { companyId: membership.companyId, enabled: true },
    select: { key: true },
    orderBy: { key: "asc" },
  }).then((value) => ({ value, durationMs: performance.now() - modulesStartedAt }));

  const [authorizationResult, modulesResult] = await Promise.all([
    authorizationPromise,
    modulesPromise,
  ]);
  const authorization = authorizationResult.value;
  const enabledModules = modulesResult.value;
  const authorizationCompletedAt = performance.now();
  const enabledModuleKeys = enabledModules.map((item) => item.key);
  const permissions = effectivePermissions(authorization.permissions, enabledModuleKeys);
  const capabilities = await resolveTenantCapabilities({
    companyId: membership.companyId,
    userId: session.user.id,
    membershipId: membership.id,
    roleIds: authorization.roleIds,
    enabledModules: enabledModuleKeys,
  }, { variantRowsPromise });

  if (process.env.YACARE_PERF_LOGS === "1") {
    // No identifying fields, session tokens, SQL or connection strings.
    console.info(
      `[PERF] tenant.context session=${sessionDurationMs.toFixed(0)}ms` +
      ` membership=${membershipDurationMs.toFixed(0)}ms` +
      ` auth+modules=${(authorizationCompletedAt - contextStartedAt - sessionDurationMs - membershipDurationMs).toFixed(0)}ms` +
      ` capabilities=${(performance.now() - authorizationCompletedAt).toFixed(0)}ms` +
      ` total=${(performance.now() - contextStartedAt).toFixed(0)}ms` +
      ` rbac=${authorizationResult.durationMs.toFixed(0)}ms` +
      ` modules=${modulesResult.durationMs.toFixed(0)}ms`,
    );
  }

  return {
    session,
    membership,
    tenant: {
      userId: session.user.id,
      companyId: membership.companyId,
      membershipId: membership.id,
      membershipStatus: "ACTIVE",
      role: membership.role,
      permissions,
      enabledModules: enabledModuleKeys,
      capabilities,
      company: {
        id: membership.company.id,
        name: membership.company.name,
        slug: membership.company.slug,
      },
    },
  };
});

export async function setActiveCompanyForUser(userId: string, companyId: string) {
  const membership = await prisma.companyUser.findFirst({
    where: {
      userId,
      companyId,
      status: "ACTIVE",
    },
    select: {
      id: true,
      companyId: true,
    },
  });

  if (!membership) {
    throw new Error("No tenés acceso activo a esa empresa.");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { activeCompanyId: companyId },
    }),
    prisma.companyUser.update({
      where: { id: membership.id },
      data: { lastAccessedAt: new Date() },
    }),
  ]);

  return membership;
}
