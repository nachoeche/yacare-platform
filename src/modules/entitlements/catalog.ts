export const MODULE_KEYS = {
  CLIENTS: "clients",
  CATALOG: "catalog",
  RESOURCES: "resources",
  EMPLOYEES: "employees",
  CARRIERS: "carriers",
  SUPPLIERS: "suppliers",
  PURCHASING: "purchasing",
  EXPENSES: "expenses",
  ACCOUNTS_PAYABLE: "accounts_payable",
  PAYMENTS: "payments",
  INVOICING: "invoicing",
  CURRENT_ACCOUNTS: "current_accounts",
  CURRENCIES: "currencies",
  PROFITABILITY: "profitability",
  REPORTING: "reporting",
  PACKS: "packs",
  INVENTORY: "inventory",
  PRICING: "pricing",
  SUBRENTALS: "subrentals",
  LOGISTICS: "logistics",
  DELIVERY_NOTES: "delivery_notes",
  RETURNS: "returns",
  AGENDA: "agenda",
  QUOTES: "quotes",
  OPERATIONS: "operations",
} as const;

export type ModuleKey = (typeof MODULE_KEYS)[keyof typeof MODULE_KEYS];

export type ModuleDefinition = {
  key: ModuleKey;
  name: string;
  description: string;
  configVersion: number;
};

export const MODULE_DEFINITIONS: readonly ModuleDefinition[] = [
  { key: MODULE_KEYS.CLIENTS, name: "Clientes", description: "Maestro y gestión de clientes.", configVersion: 1 },
  { key: MODULE_KEYS.CATALOG, name: "Catálogo", description: "Productos, servicios e importación de catálogo.", configVersion: 1 },
  { key: MODULE_KEYS.RESOURCES, name: "Recursos", description: "Recursos operativos e importación.", configVersion: 1 },
  { key: MODULE_KEYS.EMPLOYEES, name: "Empleados", description: "Legajos y documentación de empleados.", configVersion: 1 },
  { key: MODULE_KEYS.CARRIERS, name: "Transportistas", description: "Transportistas y vehículos.", configVersion: 1 },
  { key: MODULE_KEYS.SUPPLIERS, name: "Proveedores", description: "Maestro y contactos de proveedores.", configVersion: 1 },
  { key: MODULE_KEYS.PURCHASING, name: "Compras", description: "Órdenes de compra y recepciones.", configVersion: 1 },
  { key: MODULE_KEYS.EXPENSES, name: "Gastos", description: "Gastos, recurrencias y pagos.", configVersion: 1 },
  { key: MODULE_KEYS.ACCOUNTS_PAYABLE, name: "Cuentas por pagar", description: "Obligaciones y saldos con proveedores.", configVersion: 1 },
  { key: MODULE_KEYS.PAYMENTS, name: "Cobros y garantías", description: "Cobros comerciales y garantías.", configVersion: 1 },
  { key: MODULE_KEYS.INVOICING, name: "Facturación", description: "Facturación administrativa.", configVersion: 1 },
  { key: MODULE_KEYS.CURRENT_ACCOUNTS, name: "Cuenta corriente", description: "Ledger y saldos de clientes.", configVersion: 1 },
  { key: MODULE_KEYS.CURRENCIES, name: "Monedas", description: "Monedas y tipos de cambio.", configVersion: 1 },
  { key: MODULE_KEYS.PROFITABILITY, name: "Rentabilidad", description: "Análisis de margen y rentabilidad.", configVersion: 1 },
  { key: MODULE_KEYS.REPORTING, name: "Reportes", description: "Reporting y exportaciones.", configVersion: 1 },
  { key: MODULE_KEYS.PACKS, name: "Menús / Packs", description: "Composiciones reutilizables.", configVersion: 1 },
  { key: MODULE_KEYS.INVENTORY, name: "Stock", description: "Inventario y movimientos.", configVersion: 1 },
  { key: MODULE_KEYS.PRICING, name: "Tarifas", description: "Listas de precios y períodos.", configVersion: 1 },
  { key: MODULE_KEYS.SUBRENTALS, name: "Subalquileres", description: "Capacidad temporal de terceros.", configVersion: 1 },
  { key: MODULE_KEYS.LOGISTICS, name: "Preparación logística", description: "Preparación de operaciones.", configVersion: 1 },
  { key: MODULE_KEYS.DELIVERY_NOTES, name: "Remitos", description: "Remitos y entregas.", configVersion: 1 },
  { key: MODULE_KEYS.RETURNS, name: "Devoluciones", description: "Devoluciones, daños y pérdidas.", configVersion: 1 },
  { key: MODULE_KEYS.AGENDA, name: "Agenda", description: "Agenda operativa.", configVersion: 1 },
  { key: MODULE_KEYS.QUOTES, name: "Presupuestos", description: "Presupuestos y versionado.", configVersion: 1 },
  { key: MODULE_KEYS.OPERATIONS, name: "Operaciones", description: "Operaciones, reservas y ejecución.", configVersion: 1 },
] as const;

export const ALL_MODULE_KEYS = MODULE_DEFINITIONS.map((item) => item.key) as readonly ModuleKey[];

const MODULE_KEY_SET = new Set<string>(ALL_MODULE_KEYS);

export function isModuleKey(value: string): value is ModuleKey {
  return MODULE_KEY_SET.has(value);
}

export function getModuleDefinition(key: string) {
  return MODULE_DEFINITIONS.find((item) => item.key === key) ?? null;
}

export function normalizeModuleKeys(values: readonly string[] | undefined): ModuleKey[] {
  const normalized = [...new Set((values ?? []).map((value) => value.trim().toLowerCase()).filter(Boolean))];
  const invalid = normalized.filter((value) => !isModuleKey(value));
  if (invalid.length) {
    throw new Error(`Módulos no reconocidos: ${invalid.join(", ")}.`);
  }
  return normalized as ModuleKey[];
}
