import {
  Boxes,
  ClipboardCheck,
  FileText,
  Home,
  Package,
  Users,
  Warehouse,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type DashboardNavigationItem = {
  name: string;
  href: string;
  icon: LucideIcon;
};

export const dashboardNavigation: DashboardNavigationItem[] = [
  {
    name: "Inicio",
    href: "/dashboard",
    icon: Home,
  },
  {
    name: "Clientes",
    href: "/dashboard/clients",
    icon: Users,
  },
  {
    name: "Productos",
    href: "/dashboard/products",
    icon: Package,
  },
  {
    name: "Recursos",
    href: "/dashboard/resources",
    icon: Wrench,
  },
  {
    name: "Menús / Packs",
    href: "/dashboard/packs",
    icon: Boxes,
  },
  {
    name: "Stock",
    href: "/dashboard/stock",
    icon: Warehouse,
  },
  {
    name: "Presupuestos",
    href: "/dashboard/quotes",
    icon: FileText,
  },
  {
    name: "Operaciones",
    href: "/dashboard/operations",
    icon: ClipboardCheck,
  },
];

export function isDashboardNavigationActive(pathname: string, href: string) {
  return href === "/dashboard"
    ? pathname === "/dashboard"
    : pathname.startsWith(href);
}
