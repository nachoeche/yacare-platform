import { getTenantContext, type TenantContext } from "@/modules/companies/tenant-context";
import { assertModule } from "@/modules/entitlements/authorization";
import { getFeatureFlagDefinition, getModuleVariantDefinition } from "@/modules/capabilities/catalog";
import { getResolvedVariant, isFeatureEnabled } from "@/modules/capabilities/resolver";
import { requirePermission } from "@/modules/rbac/authorization";
import type { PermissionKey } from "@/modules/rbac/permissions";

export class FeatureFlagAccessError extends Error {
  status = 403;
  code = "FEATURE_NOT_ENABLED";

  constructor(public readonly featureKey: string) {
    super(`La funcionalidad '${featureKey}' no está habilitada para esta empresa o usuario.`);
    this.name = "FeatureFlagAccessError";
  }
}

export function hasFeature(tenant: TenantContext, featureKey: string) {
  return isFeatureEnabled(tenant.capabilities, featureKey);
}

export function moduleVariant(tenant: TenantContext, slotKey: string) {
  return getResolvedVariant(tenant.capabilities, slotKey);
}

export function assertFeatureFlag(tenant: TenantContext, featureKey: string) {
  const definition = getFeatureFlagDefinition(featureKey);
  if (!definition || !hasFeature(tenant, featureKey)) throw new FeatureFlagAccessError(featureKey);
  if (definition.moduleKey) assertModule(tenant, definition.moduleKey);
}

export async function requireFeatureCapability(input: {
  permission: PermissionKey;
  featureKey: string;
}) {
  const definition = getFeatureFlagDefinition(input.featureKey);
  if (!definition) throw new FeatureFlagAccessError(input.featureKey);
  const context = await requirePermission(input.permission, definition.moduleKey ?? undefined);
  assertFeatureFlag(context.tenant, input.featureKey);
  return context;
}

export async function requireVariant(slotKey: string) {
  const definition = getModuleVariantDefinition(slotKey);
  if (!definition) throw new Error(`Variante desconocida: ${slotKey}.`);
  const context = await getTenantContext();
  assertModule(context.tenant, definition.moduleKey);
  return { ...context, variant: moduleVariant(context.tenant, slotKey) };
}
