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
} from "lucide-react";

export type DashboardNavigationItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  permission: string;
  moduleKey?: ModuleKey;
};

export const dashboardNavigation: DashboardNavigationItem[] = [
  {
    name: "Inicio",
    href: "/dashboard",
    icon: Home,
    permission: "dashboard.read",
  },
  {
    name: "Clientes",
    href: "/dashboard/clients",
    icon: Users,
    permission: "clients.read",
    moduleKey: MODULE_KEYS.CLIENTS,
  },
  {
    name: "Productos",
    href: "/dashboard/products",
    icon: Package,
    permission: "catalog.read",
    moduleKey: MODULE_KEYS.CATALOG,
  },
  {
    name: "Recursos",
    href: "/dashboard/resources",
    icon: Wrench,
    permission: "resources.read",
    moduleKey: MODULE_KEYS.RESOURCES,
  },
  {
    name: "Empleados",
    href: "/dashboard/employees",
    icon: UserRoundCog,
    permission: "employees.read",
    moduleKey: MODULE_KEYS.EMPLOYEES,
  },
  {
    name: "Transportistas",
    href: "/dashboard/carriers",
    icon: Route,
    permission: "carriers.read",
    moduleKey: MODULE_KEYS.CARRIERS,
  },
  {
    name: "Proveedores",
    href: "/dashboard/suppliers",
    icon: Building2,
    permission: "suppliers.read",
    moduleKey: MODULE_KEYS.SUPPLIERS,
  },
  {
    name: "Compras",
    href: "/dashboard/purchasing",
    icon: ShoppingCart,
    permission: "purchasing.read",
    moduleKey: MODULE_KEYS.PURCHASING,
  },
  {
    name: "Gastos",
    href: "/dashboard/expenses",
    icon: ReceiptText,
    permission: "expenses.read",
    moduleKey: MODULE_KEYS.EXPENSES,
  },
  {
    name: "Cuentas por pagar",
    href: "/dashboard/accounts-payable",
    icon: Landmark,
    permission: "accounts_payable.read",
    moduleKey: MODULE_KEYS.ACCOUNTS_PAYABLE,
  },
  {
    name: "Cobros y garantías",
    href: "/dashboard/payments",
    icon: CircleDollarSign,
    permission: "payments.read",
    moduleKey: MODULE_KEYS.PAYMENTS,
  },
  {
    name: "Facturación",
    href: "/dashboard/invoices",
    icon: BadgeDollarSign,
    permission: "invoices.read",
    moduleKey: MODULE_KEYS.INVOICING,
  },
  {
    name: "Cuenta corriente",
    href: "/dashboard/current-accounts",
    icon: FileText,
    permission: "current_accounts.read",
    moduleKey: MODULE_KEYS.CURRENT_ACCOUNTS,
  },
  {
    name: "Monedas",
    href: "/dashboard/currencies",
    icon: Coins,
    permission: "currencies.read",
    moduleKey: MODULE_KEYS.CURRENCIES,
  },
  {
    name: "Rentabilidad",
    href: "/dashboard/profitability",
    icon: CircleDollarSign,
    permission: "profitability.read",
    moduleKey: MODULE_KEYS.PROFITABILITY,
  },
  {
    name: "Reportes",
    href: "/dashboard/reports",
    icon: BarChart3,
    permission: "reporting.read",
    moduleKey: MODULE_KEYS.REPORTING,
  },
  {
    name: "Menús / Packs",
    href: "/dashboard/packs",
    icon: Boxes,
    permission: "packs.read",
    moduleKey: MODULE_KEYS.PACKS,
  },
  {
    name: "Stock",
    href: "/dashboard/stock",
    icon: Warehouse,
    permission: "inventory.read",
    moduleKey: MODULE_KEYS.INVENTORY,
  },
  {
    name: "Tarifas",
    href: "/dashboard/pricing",
    icon: Tags,
    permission: "catalog.read",
    moduleKey: MODULE_KEYS.PRICING,
  },
  {
    name: "Subalquileres",
    href: "/dashboard/subrentals",
    icon: Truck,
    permission: "inventory.read",
    moduleKey: MODULE_KEYS.SUBRENTALS,
  },
  {
    name: "Preparación",
    href: "/dashboard/logistics",
    icon: PackageCheck,
    permission: "operations.read",
    moduleKey: MODULE_KEYS.LOGISTICS,
  },
  {
    name: "Remitos",
    href: "/dashboard/delivery-notes",
    icon: FileCheck2,
    permission: "operations.read",
    moduleKey: MODULE_KEYS.DELIVERY_NOTES,
  },
  {
    name: "Devoluciones",
    href: "/dashboard/returns",
    icon: RotateCcw,
    permission: "operations.read",
    moduleKey: MODULE_KEYS.RETURNS,
  },
  {
    name: "Agenda",
    href: "/dashboard/agenda",
    icon: CalendarDays,
    permission: "operations.read",
    moduleKey: MODULE_KEYS.AGENDA,
  },
  {
    name: "Presupuestos",
    href: "/dashboard/quotes",
    icon: FileText,
    permission: "quotes.read",
    moduleKey: MODULE_KEYS.QUOTES,
  },
  {
    name: "Operaciones",
    href: "/dashboard/operations",
    icon: ClipboardCheck,
    permission: "operations.read",
    moduleKey: MODULE_KEYS.OPERATIONS,
  },
];

export function isDashboardNavigationActive(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === "/dashboard"
    : pathname.startsWith(href);
}
