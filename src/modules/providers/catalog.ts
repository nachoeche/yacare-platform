import { MODULE_DEFINITIONS, type ModuleKey } from "@/modules/entitlements/catalog";

export type ModuleProviderDefinition = {
  moduleKey: ModuleKey;
  slotKey: `${ModuleKey}.provider`;
  name: string;
  description: string;
  defaultProvider: "standard";
  configVersion: number;
};

export const MODULE_PROVIDER_DEFINITIONS: readonly ModuleProviderDefinition[] = MODULE_DEFINITIONS.map(
  (module) => ({
    moduleKey: module.key,
    slotKey: `${module.key}.provider` as `${ModuleKey}.provider`,
    name: `Provider de ${module.name}`,
    description: `Selecciona la implementación completa del módulo ${module.name} para este tenant.`,
    defaultProvider: "standard" as const,
    configVersion: 1,
  })
);

const PROVIDER_DEFINITION_BY_MODULE = new Map(
  MODULE_PROVIDER_DEFINITIONS.map((definition) => [definition.moduleKey, definition])
);

const PROVIDER_DEFINITION_BY_SLOT = new Map(
  MODULE_PROVIDER_DEFINITIONS.map((definition) => [definition.slotKey, definition])
);

export function getModuleProviderDefinition(moduleKey: string) {
  return PROVIDER_DEFINITION_BY_MODULE.get(moduleKey as ModuleKey) ?? null;
}

export function getModuleProviderDefinitionBySlot(slotKey: string) {
  return PROVIDER_DEFINITION_BY_SLOT.get(slotKey as `${ModuleKey}.provider`) ?? null;
}

export function getModuleProviderSlotKey(moduleKey: ModuleKey): `${ModuleKey}.provider` {
  return `${moduleKey}.provider`;
}
