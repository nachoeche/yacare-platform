import { notFound } from "next/navigation";

import { PlatformCompanyAdminClient } from "@/components/platform/platform-company-admin-client";
import { MODULE_DEFINITIONS } from "@/modules/entitlements/catalog";
import { FEATURE_FLAG_DEFINITIONS, MODULE_VARIANT_DEFINITIONS } from "@/modules/capabilities/catalog";
import { requirePlatformAdminPage } from "@/modules/platform/authorization";
import { getPlatformCompany, listPlatformCompanyAuditLogs } from "@/modules/platform/service";

export default async function PlatformCompanyPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePlatformAdminPage();
  const { id } = await params;
  const [company, audit] = await Promise.all([
    getPlatformCompany(id),
    listPlatformCompanyAuditLogs(id, 50),
  ]);

  if (!company) notFound();

  return <PlatformCompanyAdminClient
    initialCompany={{
      id: company.id,
      name: company.name,
      slug: company.slug,
      createdAt: company.createdAt.toISOString(),
      tenantConnection: company.tenantConnection ? {
        mode: company.tenantConnection.mode,
        status: company.tenantConnection.status,
        migrationStatus: company.tenantConnection.migrationStatus,
        schemaVersion: company.tenantConnection.schemaVersion,
        lastHealthCheckAt: company.tenantConnection.lastHealthCheckAt?.toISOString() ?? null,
        lastHealthCheckOk: company.tenantConnection.lastHealthCheckOk,
      } : null,
      subscription: company.subscription ? {
        planKey: company.subscription.planKey,
        status: company.subscription.status,
      } : null,
      modules: company.modules.map((module) => ({ key: module.key, enabled: module.enabled, configVersion: module.configVersion })),
      moduleVariants: company.moduleVariants.map((variant) => ({ slotKey: variant.slotKey, moduleKey: variant.moduleKey, variantKey: variant.variantKey, configVersion: variant.configVersion })),
      featureFlags: company.featureFlags.map((flag) => ({ key: flag.key, scope: flag.scope, subjectId: flag.subjectId, enabled: flag.enabled })),
      users: company.users.map((membership) => ({
        id: membership.id,
        role: membership.role,
        status: membership.status,
        user: membership.user,
      })),
    }}
    initialAudit={audit.map((entry) => ({
      id: entry.id,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      createdAt: entry.createdAt.toISOString(),
    }))}
    moduleCatalog={MODULE_DEFINITIONS.map((item) => ({ ...item }))}
    variantCatalog={MODULE_VARIANT_DEFINITIONS.map((item) => ({ ...item, variants: item.variants.map((variant) => ({ ...variant })) }))}
    featureFlagCatalog={FEATURE_FLAG_DEFINITIONS.map((item) => ({ ...item }))}
  />;
}
