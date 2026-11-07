import type { ModuleKey } from "@/modules/entitlements/catalog";
import { MODULE_KEYS } from "@/modules/entitlements/catalog";

import {
  Boxes,
  ClipboardCheck,
  FileText,
  Home,
  Package,
  Users,
  Warehouse,
  Truck,
  Wrench,
  Tags,
  PackageCheck,
  FileCheck2,
  RotateCcw,
  CalendarDays,
  UserRoundCog,
  Route,
  Building2,
  ShoppingCart,
  ReceiptText,
  Landmark,
  CircleDollarSign,
  BadgeDollarSign,
  Coins,
  BarChart3,
  type LucideIcon,
  LayoutDashboard, ShoppingBag, CalendarRange, LibraryBig, TruckElectric, HeartHandshake, UserRound, WalletCards, PlugZap,
} from "lucide-react";

export const NAVIGATION_GROUPS = [
  { key: "general", name: "General", icon: LayoutDashboard, order: 10 },
  { key: "sales", name: "Ventas", icon: ShoppingBag, order: 20 },
  { key: "operations", name: "Operaciones", icon: CalendarRange, order: 30 },
  { key: "inventory", name: "Inventario", icon: LibraryBig, order: 40 },
  { key: "logistics", name: "Logística", icon: TruckElectric, order: 50 },
  { key: "purchasing", name: "Compras", icon: HeartHandshake, order: 60 },
  { key: "hr", name: "RRHH", icon: UserRound, order: 70 },
  { key: "administration", name: "Administración", icon: WalletCards, order: 80 },
  { key: "integrations", name: "Integraciones", icon: PlugZap, order: 90 },
] as const;

export type NavigationGroupKey = (typeof NAVIGATION_GROUPS)[number]["key"];

export type DashboardNavigationItem = {
  group: NavigationGroupKey;
  order: number;
  name: string;
  href: string;
  icon: LucideIcon;
  permission: string;
  moduleKey?: ModuleKey;
};

export const dashboardNavigation: DashboardNavigationItem[] = [
  { name: "Centro de Integraciones", href: "/dashboard/integrations", group: "integrations", order: 10, icon: PlugZap, permission: "company.read" },
  {
    name: "Inicio",
    href: "/dashboard",
    group: "general",
    order: 10,
    icon: Home,
    permission: "dashboard.read",
  },
  {
    name: "Clientes",
    href: "/dashboard/clients",
    group: "sales",
    order: 10,
    icon: Users,
    permission: "clients.read",
    moduleKey: MODULE_KEYS.CLIENTS,
  },
  {
    name: "Productos",
    href: "/dashboard/products",
    group: "inventory",
    order: 10,
    icon: Package,
    permission: "catalog.read",
    moduleKey: MODULE_KEYS.CATALOG,
  },
  {
    name: "Recursos",
    href: "/dashboard/resources",
    group: "inventory",
    order: 30,
    icon: Wrench,
    permission: "resources.read",
    moduleKey: MODULE_KEYS.RESOURCES,
  },
  {
    name: "Empleados",
    href: "/dashboard/employees",
    group: "hr",
    order: 10,
    icon: UserRoundCog,
    permission: "employees.read",
    moduleKey: MODULE_KEYS.EMPLOYEES,
  },
  {
    name: "Transportistas",
    href: "/dashboard/carriers",
    group: "logistics",
    order: 40,
    icon: Route,
    permission: "carriers.read",
    moduleKey: MODULE_KEYS.CARRIERS,
  },
  {
    name: "Proveedores",
    href: "/dashboard/suppliers",
    group: "purchasing",
    order: 10,
    icon: Building2,
    permission: "suppliers.read",
    moduleKey: MODULE_KEYS.SUPPLIERS,
  },
  {
    name: "Compras",
    href: "/dashboard/purchasing",
    group: "purchasing",
    order: 20,
    icon: ShoppingCart,
    permission: "purchasing.read",
    moduleKey: MODULE_KEYS.PURCHASING,
  },
  {
    name: "Gastos",
    href: "/dashboard/expenses",
    group: "administration",
    order: 40,
    icon: ReceiptText,
    permission: "expenses.read",
    moduleKey: MODULE_KEYS.EXPENSES,
  },
  {
    name: "Cuentas por pagar",
    href: "/dashboard/accounts-payable",
    group: "administration",
    order: 50,
    icon: Landmark,
    permission: "accounts_payable.read",
    moduleKey: MODULE_KEYS.ACCOUNTS_PAYABLE,
  },
  {
    name: "Cobros y garantías",
    href: "/dashboard/payments",
    group: "administration",
    order: 20,
    icon: CircleDollarSign,
    permission: "payments.read",
    moduleKey: MODULE_KEYS.PAYMENTS,
  },
  {
    name: "Facturación",
    href: "/dashboard/invoices",
    group: "administration",
    order: 10,
    icon: BadgeDollarSign,
    permission: "invoices.read",
    moduleKey: MODULE_KEYS.INVOICING,
  },
  {
    name: "Cuenta corriente",
    href: "/dashboard/current-accounts",
    group: "administration",
    order: 30,
    icon: FileText,
    permission: "current_accounts.read",
    moduleKey: MODULE_KEYS.CURRENT_ACCOUNTS,
  },
  {
    name: "Monedas",
    href: "/dashboard/currencies",
    group: "administration",
    order: 60,
    icon: Coins,
    permission: "currencies.read",
    moduleKey: MODULE_KEYS.CURRENCIES,
  },
  {
    name: "Rentabilidad",
    href: "/dashboard/profitability",
    group: "administration",
    order: 70,
    icon: CircleDollarSign,
    permission: "profitability.read",
    moduleKey: MODULE_KEYS.PROFITABILITY,
  },
  {
    name: "Reportes",
    href: "/dashboard/reports",
    group: "general",
    order: 20,
    icon: BarChart3,
    permission: "reporting.read",
    moduleKey: MODULE_KEYS.REPORTING,
  },
  {
    name: "Menús / Packs",
    href: "/dashboard/packs",
    group: "sales",
    order: 30,
    icon: Boxes,
    permission: "packs.read",
    moduleKey: MODULE_KEYS.PACKS,
  },
  {
    name: "Stock",
    href: "/dashboard/stock",
    group: "inventory",
    order: 20,
    icon: Warehouse,
    permission: "inventory.read",
    moduleKey: MODULE_KEYS.INVENTORY,
  },
  {
    name: "Tarifas",
    href: "/dashboard/pricing",
    group: "sales",
    order: 40,
    icon: Tags,
    permission: "pricing.read",
    moduleKey: MODULE_KEYS.PRICING,
  },
  {
    name: "Subalquileres",
    href: "/dashboard/subrentals",
    group: "operations",
    order: 30,
    icon: Truck,
    permission: "subrentals.read",
    moduleKey: MODULE_KEYS.SUBRENTALS,
  },
  {
    name: "Preparación",
    href: "/dashboard/logistics",
    group: "logistics",
    order: 10,
    icon: PackageCheck,
    permission: "logistics.read",
    moduleKey: MODULE_KEYS.LOGISTICS,
  },
  {
    name: "Remitos",
    href: "/dashboard/delivery-notes",
    group: "logistics",
    order: 20,
    icon: FileCheck2,
    permission: "delivery_notes.read",
    moduleKey: MODULE_KEYS.DELIVERY_NOTES,
  },
  {
    name: "Devoluciones",
    href: "/dashboard/returns",
    group: "logistics",
    order: 30,
    icon: RotateCcw,
    permission: "returns.read",
    moduleKey: MODULE_KEYS.RETURNS,
  },
  {
    name: "Agenda",
    href: "/dashboard/agenda",
    group: "operations",
    order: 20,
    icon: CalendarDays,
    permission: "agenda.read",
    moduleKey: MODULE_KEYS.AGENDA,
  },
  {
    name: "Presupuestos",
    href: "/dashboard/quotes",
    group: "sales",
    order: 20,
    icon: FileText,
    permission: "quotes.read",
    moduleKey: MODULE_KEYS.QUOTES,
  },
  {
    name: "Operaciones",
    href: "/dashboard/operations",
    group: "operations",
    order: 10,
    icon: ClipboardCheck,
    permission: "operations.read",
    moduleKey: MODULE_KEYS.OPERATIONS,
  },
];

export function isDashboardNavigationActive(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === "/dashboard"
    : pathname === href || pathname.startsWith(`${href}/`);
}

/** Module entitlements are checked before RBAC; the same result feeds both menus. */
export function getVisibleNavigationGroups(permissions: readonly string[], enabledModules: readonly string[]) {
  const allowedPermissions = new Set(permissions);
  const allowedModules = new Set(enabledModules);
  const visibleItems = dashboardNavigation.filter((item) =>
    (!item.moduleKey || allowedModules.has(item.moduleKey)) && allowedPermissions.has(item.permission)
  );
  return [...NAVIGATION_GROUPS]
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      ...group,
      items: visibleItems.filter((item) => item.group === group.key).sort((a, b) => a.order - b.order),
    }))
    .filter((group) => group.items.length > 0);
}
