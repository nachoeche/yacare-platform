import type { Prisma } from "@/generated/prisma/client";
import { controlDb } from "@/lib/control-db";
import {
  FEATURE_FLAG_DEFINITIONS,
  MODULE_VARIANT_DEFINITIONS,
  getFeatureFlagDefinition,
  getModuleVariantDefinition,
} from "@/modules/capabilities/catalog";

export type TenantCapabilities = {
  variants: Record<string, string>;
  features: Record<string, boolean>;
  featureConfigs: Record<string, unknown>;
};

type ResolveInput = {
  companyId: string;
  userId?: string;
  membershipId?: string;
  enabledModules: readonly string[];
};

export async function resolveTenantCapabilities(input: ResolveInput): Promise<TenantCapabilities> {
  const roleIds = input.membershipId
    ? (await controlDb.companyUserRole.findMany({
        where: { companyUserId: input.membershipId, companyId: input.companyId },
        select: { roleId: true },
      })).map((item) => item.roleId)
    : [];

  const flagScopes: Prisma.FeatureFlagWhereInput[] = [
    { scope: "COMPANY", subjectId: "" },
    ...(input.userId ? [{ scope: "USER" as const, subjectId: input.userId }] : []),
    ...(roleIds.length ? [{ scope: "ROLE" as const, subjectId: { in: roleIds } }] : []),
  ];

  const [variantRows, flagRows] = await Promise.all([
    controlDb.moduleVariant.findMany({ where: { companyId: input.companyId } }),
    controlDb.featureFlag.findMany({
      where: {
        companyId: input.companyId,
        OR: flagScopes,
      },
      orderBy: [{ updatedAt: "asc" }, { id: "asc" }],
    }),
  ]);

  const enabledModules = new Set(input.enabledModules);
  const variants: Record<string, string> = {};
  for (const definition of MODULE_VARIANT_DEFINITIONS) {
    if (!enabledModules.has(definition.moduleKey)) continue;
    const configured = variantRows.find((row) => row.slotKey === definition.slotKey);
    const validConfigured = configured && definition.variants.some((item) => item.key === configured.variantKey);
    variants[definition.slotKey] = validConfigured ? configured.variantKey : definition.defaultVariant;
  }

  const features: Record<string, boolean> = {};
  const featureConfigs: Record<string, unknown> = {};
  for (const definition of FEATURE_FLAG_DEFINITIONS) {
    if (definition.moduleKey && !enabledModules.has(definition.moduleKey)) {
      features[definition.key] = false;
      continue;
    }

    const companyOverride = flagRows.find((row) => row.key === definition.key && row.scope === "COMPANY");
    const roleOverrides = flagRows.filter((row) => row.key === definition.key && row.scope === "ROLE");
    const userOverride = flagRows.find((row) => row.key === definition.key && row.scope === "USER");
    const resolved = userOverride ?? roleOverrides[roleOverrides.length - 1] ?? companyOverride;

    features[definition.key] = resolved?.enabled ?? definition.defaultEnabled;
    if (resolved?.config !== null && resolved?.config !== undefined) featureConfigs[definition.key] = resolved.config;
  }

  return { variants, features, featureConfigs };
}

export function getResolvedVariant(capabilities: TenantCapabilities, slotKey: string) {
  const definition = getModuleVariantDefinition(slotKey);
  if (!definition) throw new Error(`Variante desconocida: ${slotKey}.`);
  return capabilities.variants[slotKey] ?? definition.defaultVariant;
}

export function isFeatureEnabled(capabilities: TenantCapabilities, key: string) {
  const definition = getFeatureFlagDefinition(key);
  if (!definition) return false;
  return capabilities.features[key] ?? definition.defaultEnabled;
}
