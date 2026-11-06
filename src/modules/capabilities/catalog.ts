import { MODULE_KEYS, type ModuleKey } from "@/modules/entitlements/catalog";
import { MODULE_PROVIDER_DEFINITIONS } from "@/modules/providers/catalog";
import { getRegisteredProviderKeys } from "@/modules/providers/manifest";

export type ModuleVariantDefinition = {
  slotKey: string;
  moduleKey: ModuleKey;
  name: string;
  description: string;
  defaultVariant: string;
  variants: readonly { key: string; name: string; description: string }[];
  configVersion: number;
};

const PROVIDER_VARIANT_DEFINITIONS: readonly ModuleVariantDefinition[] = MODULE_PROVIDER_DEFINITIONS.map(
  (provider) => ({
    slotKey: provider.slotKey,
    moduleKey: provider.moduleKey,
    name: provider.name,
    description: provider.description,
    defaultVariant: provider.defaultProvider,
    variants: getRegisteredProviderKeys(provider.moduleKey).map((key) => ({
      key,
      name: key === "standard" ? "Standard" : key === "demo" ? "Demo" : key,
      description:
        key === "standard"
          ? "Implementación base de Yacaré."
          : key === "demo"
            ? "Variante de prueba para validar providers aislados por tenant."
            : `Provider ${key} registrado para este módulo.`,
    })),
    configVersion: provider.configVersion,
  })
);

export const MODULE_VARIANT_DEFINITIONS: readonly ModuleVariantDefinition[] = [
  ...PROVIDER_VARIANT_DEFINITIONS,
  {
    slotKey: "quotes.editor",
    moduleKey: MODULE_KEYS.QUOTES,
    name: "Editor de Presupuestos",
    description: "Define la variante funcional del constructor de Presupuestos.",
    defaultVariant: "standard",
    configVersion: 1,
    variants: [
      { key: "standard", name: "Standard", description: "Flujo estable y predeterminado." },
      { key: "compact", name: "Compact", description: "Variante compacta para flujos simplificados o pilotos." },
    ],
  },
  {
    slotKey: "operations.requirements",
    moduleKey: MODULE_KEYS.OPERATIONS,
    name: "Necesidades de Operación",
    description: "Define cómo se presenta y organiza la vista de necesidades operativas.",
    defaultVariant: "standard",
    configVersion: 1,
    variants: [
      { key: "standard", name: "Standard", description: "Vista estable actual." },
      { key: "detailed", name: "Detailed", description: "Variante preparada para una visualización ampliada." },
    ],
  },
  {
    slotKey: "reporting.workspace",
    moduleKey: MODULE_KEYS.REPORTING,
    name: "Workspace de Reportes",
    description: "Permite evolucionar Reporting sin duplicar el módulo completo.",
    defaultVariant: "standard",
    configVersion: 1,
    variants: [
      { key: "standard", name: "Standard", description: "Workspace estable actual." },
      { key: "executive", name: "Executive", description: "Variante preparada para vistas ejecutivas." },
    ],
  },
] as const;

export type FeatureFlagDefinition = {
  key: string;
  moduleKey: ModuleKey | null;
  name: string;
  description: string;
  defaultEnabled: boolean;
};

export const FEATURE_FLAG_DEFINITIONS: readonly FeatureFlagDefinition[] = [
  {
    key: "quotes.margin_guard_v2",
    moduleKey: MODULE_KEYS.QUOTES,
    name: "Margin guard v2",
    description: "Piloto para una futura validación comercial de margen en Presupuestos.",
    defaultEnabled: false,
  },
  {
    key: "operations.requirements_v2",
    moduleKey: MODULE_KEYS.OPERATIONS,
    name: "Requirements v2",
    description: "Piloto para capacidades avanzadas de necesidades operativas.",
    defaultEnabled: false,
  },
  {
    key: "reporting.executive_kpis",
    moduleKey: MODULE_KEYS.REPORTING,
    name: "Executive KPIs",
    description: "Piloto para indicadores ejecutivos adicionales en Reporting.",
    defaultEnabled: false,
  },
  {
    key: "platform.experimental_tenant_notes",
    moduleKey: null,
    name: "Tenant notes pilot",
    description: "Flag transversal de ejemplo con default seguro deshabilitado.",
    defaultEnabled: false,
  },
] as const;

const VARIANT_BY_SLOT = new Map(MODULE_VARIANT_DEFINITIONS.map((item) => [item.slotKey, item]));
const FLAG_BY_KEY = new Map(FEATURE_FLAG_DEFINITIONS.map((item) => [item.key, item]));

export function getModuleVariantDefinition(slotKey: string) {
  return VARIANT_BY_SLOT.get(slotKey) ?? null;
}

export function getFeatureFlagDefinition(key: string) {
  return FLAG_BY_KEY.get(key) ?? null;
}

export function isFeatureFlagKey(key: string) {
  return FLAG_BY_KEY.has(key);
}

export function isModuleVariant(slotKey: string, variantKey: string) {
  const definition = getModuleVariantDefinition(slotKey);
  return Boolean(definition?.variants.some((variant) => variant.key === variantKey));
}
