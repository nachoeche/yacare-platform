import { MODULE_KEYS, type ModuleKey } from "@/modules/entitlements/catalog";

export const DASHBOARD_WIDGETS = [
  { id: "quotes_month", title: "Presupuestado este mes", description: "Total de presupuestos del mes", moduleKey: MODULE_KEYS.QUOTES, requiredPermission: "quotes.read", dataProvider: "quotesMonth", sizes: ["sm"] },
  { id: "active_clients", title: "Clientes activos", description: "Clientes habilitados", moduleKey: MODULE_KEYS.CLIENTS, requiredPermission: "clients.read", dataProvider: "activeClients", sizes: ["sm"] },
  { id: "active_products", title: "Productos activos", description: "Catálogo de productos", moduleKey: MODULE_KEYS.CATALOG, requiredPermission: "catalog.read", dataProvider: "activeProducts", sizes: ["sm"] },
  { id: "active_operations", title: "Operaciones activas", description: "Operaciones en ejecución o planificación", moduleKey: MODULE_KEYS.OPERATIONS, requiredPermission: "operations.read", dataProvider: "activeOperations", sizes: ["sm"] },
  { id: "quotes_trend", title: "Presupuestos · últimos 30 días", description: "Evolución diaria de presupuestos", moduleKey: MODULE_KEYS.QUOTES, requiredPermission: "quotes.read", dataProvider: "quotesTrend", sizes: ["md", "lg"] },
  { id: "stock_status", title: "Estado de stock", description: "Stock y alertas", moduleKey: MODULE_KEYS.INVENTORY, requiredPermission: "inventory.read", dataProvider: "stockStatus", sizes: ["md", "lg"] },
  { id: "recent_quotes", title: "Últimos presupuestos", description: "Presupuestos recientes", moduleKey: MODULE_KEYS.QUOTES, requiredPermission: "quotes.read", dataProvider: "recentQuotes", sizes: ["md", "lg"] },
  { id: "upcoming_operations", title: "Próximas operaciones", description: "Agenda de operaciones", moduleKey: MODULE_KEYS.OPERATIONS, requiredPermission: "operations.read", dataProvider: "upcomingOperations", sizes: ["md", "lg"] },
] as const satisfies ReadonlyArray<{id: string; title: string; description: string; moduleKey: ModuleKey; requiredPermission: string; dataProvider: string; sizes: readonly ("sm" | "md" | "lg")[] }>;

export type WidgetId = (typeof DASHBOARD_WIDGETS)[number]["id"];
export type WidgetSize = "sm" | "md" | "lg";
export type WidgetPlacement = { id: WidgetId; size: WidgetSize };
export type DashboardAccess = { permissions: readonly string[]; enabledModules: readonly string[] };

export function availableWidgets(access: DashboardAccess) {
  return DASHBOARD_WIDGETS.filter((widget) => access.permissions.includes(widget.requiredPermission) && access.enabledModules.includes(widget.moduleKey));
}

export function defaultLayout(access: DashboardAccess): WidgetPlacement[] {
  const enabled = new Set(availableWidgets(access).map((widget) => widget.id));
  const preferred: WidgetPlacement[] = [
    { id: "quotes_month", size: "sm" },
    { id: "active_clients", size: "sm" },
    { id: "active_products", size: "sm" },
    { id: "active_operations", size: "sm" },
    { id: "quotes_trend", size: "lg" },
    { id: "stock_status", size: "md" },
    { id: "recent_quotes", size: "md" },
    { id: "upcoming_operations", size: "md" },
  ];
  return preferred.filter((item) => enabled.has(item.id));
}

export function sanitizeStoredLayout(raw: unknown, access: DashboardAccess): WidgetPlacement[] {
  if (!Array.isArray(raw)) return defaultLayout(access);
  const widgets = new Map(availableWidgets(access).map((widget) => [widget.id, widget]));
  const seen = new Set<string>();
  const result: WidgetPlacement[] = [];
  for (const entry of raw.slice(0, DASHBOARD_WIDGETS.length)) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const { id, size } = entry as Record<string, unknown>;
    if (typeof id !== "string" || typeof size !== "string" || seen.has(id)) continue;
    const widget = widgets.get(id as WidgetId);
    if (!widget || !(widget.sizes as readonly string[]).includes(size)) continue;
    seen.add(id);
    result.push({ id: widget.id, size: size as WidgetSize });
  }
  return result;
}

export function validateRequestedLayout(raw: unknown, access: DashboardAccess): WidgetPlacement[] {
  if (!Array.isArray(raw) || raw.length > DASHBOARD_WIDGETS.length) throw new Error("La distribución enviada es inválida.");
  const allowed = new Map(availableWidgets(access).map((widget) => [widget.id, widget]));
  const seen = new Set<string>();
  return raw.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("Widget inválido.");
    const entry = item as Record<string, unknown>;
    if (Object.keys(entry).some((key) => key !== "id" && key !== "size")) throw new Error("Propiedades de widget no permitidas.");
    const widget = allowed.get(entry.id as WidgetId);
    if (!widget || seen.has(widget.id)) throw new Error("Widget repetido o sin autorización.");
    if (typeof entry.size !== "string" || !(widget.sizes as readonly string[]).includes(entry.size)) throw new Error("Tamaño no permitido para el widget.");
    seen.add(widget.id);
    return { id: widget.id, size: entry.size as WidgetSize };
  });
}
