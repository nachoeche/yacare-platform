import type { ImportModuleDescriptor, ImportType } from "./types";

export const IMPORT_MODULES: ImportModuleDescriptor[] = [
  { type: "CATALOG", label: "Catálogo", enabled: true, permission: "catalog.import" },
  { type: "RESOURCES", label: "Recursos", enabled: true, permission: "resources.import" },
  { type: "CLIENTS", label: "Clientes", enabled: false, permission: null },
  { type: "SUPPLIERS", label: "Proveedores", enabled: false, permission: null },
  { type: "EMPLOYEES", label: "Empleados", enabled: false, permission: null },
  { type: "STOCK", label: "Stock", enabled: false, permission: null },
  { type: "PRICING", label: "Tarifas", enabled: false, permission: null },
];

export function getImportModule(type: string) {
  return IMPORT_MODULES.find((item) => item.type === type.toUpperCase() as ImportType) ?? null;
}
