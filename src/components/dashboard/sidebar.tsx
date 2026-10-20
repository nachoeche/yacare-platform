"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  ClipboardCheck,
  FileText,
  HelpCircle,
  Home,
  Package,
  Settings,
  Users,
  Warehouse,
  Sprout,
  Wrench,
} from "lucide-react";

const navigation = [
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

const secondaryNavigation = [
  {
    name: "Configuración",
    href: "/dashboard/settings",
    icon: Settings,
  },
  {
    name: "Ayuda",
    href: "/dashboard/help",
    icon: HelpCircle,
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden h-full w-[250px] shrink-0 flex-col overflow-hidden bg-[#063b30] text-white lg:flex">
      <div className="px-6 pb-6 pt-7">
        <Link
          href="/dashboard"
          aria-label="Ir al inicio de Yacaré"
          className="inline-block rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-300/60"
        >
          <Image
            src="/images/yacare-logo.png"
            alt="Yacaré"
            width={170}
            height={60}
            priority
            className="h-auto w-36 transition hover:opacity-90"
          />
        </Link>

        <p className="mt-2 pl-1 text-xs text-emerald-100/60">
          Tu negocio, en equilibrio.
        </p>
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3">
        {navigation.map((item) => {
          const Icon = item.icon;

          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                active
                  ? "bg-emerald-600/80 text-white shadow-sm"
                  : "text-emerald-50/80 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={20} strokeWidth={1.8} />
              {item.name}
            </Link>
          );
        })}

        <div className="my-4 h-px bg-white/10" />

        {secondaryNavigation.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-emerald-50/80 transition hover:bg-white/5 hover:text-white"
            >
              <Icon size={20} strokeWidth={1.8} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="m-4 rounded-2xl border border-emerald-400/20 bg-white/5 p-5">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
          <Sprout size={21} />
        </div>

        <p className="font-semibold">
          Hacé crecer tu negocio
        </p>

        <p className="mt-2 text-xs leading-5 text-emerald-100/60">
          Organizá. Controlá. Hacé crecer.
        </p>
      </div>

      <p className="px-6 pb-5 text-[11px] text-emerald-100/40">
        Yacaré v0.1.0
      </p>
    </aside>
  );
}