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
  },
  {
    name: "Productos",
    href: "/dashboard/products",
    icon: Package,
    permission: "catalog.read",
  },
  {
    name: "Recursos",
    href: "/dashboard/resources",
    icon: Wrench,
    permission: "resources.read",
  },
  {
    name: "Empleados",
    href: "/dashboard/employees",
    icon: UserRoundCog,
    permission: "employees.read",
  },
  {
    name: "Transportistas",
    href: "/dashboard/carriers",
    icon: Route,
    permission: "carriers.read",
  },
  {
    name: "Proveedores",
    href: "/dashboard/suppliers",
    icon: Building2,
    permission: "suppliers.read",
  },
  {
    name: "Compras",
    href: "/dashboard/purchasing",
    icon: ShoppingCart,
    permission: "purchasing.read",
  },
  {
    name: "Gastos",
    href: "/dashboard/expenses",
    icon: ReceiptText,
    permission: "expenses.read",
  },
  {
    name: "Cuentas por pagar",
    href: "/dashboard/accounts-payable",
    icon: Landmark,
    permission: "accounts_payable.read",
  },
  {
    name: "Cobros y garantías",
    href: "/dashboard/payments",
    icon: CircleDollarSign,
    permission: "payments.read",
  },
  {
    name: "Facturación",
    href: "/dashboard/invoices",
    icon: BadgeDollarSign,
    permission: "invoices.read",
  },
  {
    name: "Cuenta corriente",
    href: "/dashboard/current-accounts",
    icon: FileText,
    permission: "current_accounts.read",
  },
  {
    name: "Monedas",
    href: "/dashboard/currencies",
    icon: Coins,
    permission: "currencies.read",
  },
  {
    name: "Rentabilidad",
    href: "/dashboard/profitability",
    icon: CircleDollarSign,
    permission: "profitability.read",
  },
  {
    name: "Reportes",
    href: "/dashboard/reports",
    icon: BarChart3,
    permission: "reporting.read",
  },
  {
    name: "Menús / Packs",
    href: "/dashboard/packs",
    icon: Boxes,
    permission: "packs.read",
  },
  {
    name: "Stock",
    href: "/dashboard/stock",
    icon: Warehouse,
    permission: "inventory.read",
  },
  {
    name: "Tarifas",
    href: "/dashboard/pricing",
    icon: Tags,
    permission: "catalog.read",
  },
  {
    name: "Subalquileres",
    href: "/dashboard/subrentals",
    icon: Truck,
    permission: "inventory.read",
  },
  {
    name: "Preparación",
    href: "/dashboard/logistics",
    icon: PackageCheck,
    permission: "operations.read",
  },
  {
    name: "Remitos",
    href: "/dashboard/delivery-notes",
    icon: FileCheck2,
    permission: "operations.read",
  },
  {
    name: "Devoluciones",
    href: "/dashboard/returns",
    icon: RotateCcw,
    permission: "operations.read",
  },
  {
    name: "Agenda",
    href: "/dashboard/agenda",
    icon: CalendarDays,
    permission: "operations.read",
  },
  {
    name: "Presupuestos",
    href: "/dashboard/quotes",
    icon: FileText,
    permission: "quotes.read",
  },
  {
    name: "Operaciones",
    href: "/dashboard/operations",
    icon: ClipboardCheck,
    permission: "operations.read",
  },
];

export function isDashboardNavigationActive(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === "/dashboard"
    : pathname.startsWith(href);
}
