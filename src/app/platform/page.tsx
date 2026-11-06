import { PlatformAdminClient } from "@/components/platform/platform-admin-client";
import { MODULE_DEFINITIONS } from "@/modules/entitlements/catalog";
import { requirePlatformAdminPage } from "@/modules/platform/authorization";
import { listPlatformAuditLogs, listPlatformCompanies } from "@/modules/platform/service";

export default async function PlatformPage() {
  await requirePlatformAdminPage();
  const [companies, audit] = await Promise.all([
    listPlatformCompanies(),
    listPlatformAuditLogs(20),
  ]);

  const serializedCompanies = companies.map((company) => ({
    id: company.id,
    name: company.name,
    slug: company.slug,
    createdAt: company.createdAt.toISOString(),
    tenantConnection: company.tenantConnection
      ? {
          mode: company.tenantConnection.mode,
          status: company.tenantConnection.status,
          migrationStatus: company.tenantConnection.migrationStatus,
          schemaVersion: company.tenantConnection.schemaVersion,
          lastHealthCheckAt: company.tenantConnection.lastHealthCheckAt?.toISOString() ?? null,
          lastHealthCheckOk: company.tenantConnection.lastHealthCheckOk,
        }
      : null,
    subscription: company.subscription
      ? { planKey: company.subscription.planKey, status: company.subscription.status }
      : null,
    modules: company.modules.map((module) => ({ key: module.key, enabled: module.enabled })),
    owners: company.users.map((membership) => ({
      id: membership.user.id,
      name: membership.user.name,
      email: membership.user.email,
    })),
    userCount: company._count.users,
  }));

  const serializedAudit = audit.map((entry) => ({
    id: entry.id,
    action: entry.action,
    companyId: entry.companyId,
    userId: entry.userId,
    entityType: entry.entityType,
    entityId: entry.entityId,
    createdAt: entry.createdAt.toISOString(),
  }));

  return <PlatformAdminClient initialCompanies={serializedCompanies} initialAudit={serializedAudit} moduleCatalog={MODULE_DEFINITIONS.map((item) => ({ ...item }))} />;
}
