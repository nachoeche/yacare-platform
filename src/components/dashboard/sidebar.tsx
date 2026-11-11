"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sprout } from "lucide-react";

import { NavigationGroups } from "@/components/dashboard/navigation-groups";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { NavigationLinkStatus } from "@/components/dashboard/navigation-link-status";

export function Sidebar({ permissions, enabledModules }: { permissions: string[]; enabledModules: string[] }) {
  const pathname = usePathname();

  return (
    <aside className="hidden h-full w-[250px] shrink-0 flex-col overflow-hidden bg-[#063b30] text-white lg:flex">
      <div className="px-6 pb-6 pt-7">
        <Link
          href="/dashboard"
          aria-label="Ir al inicio de Yacaré"
          className="inline-flex items-center gap-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-300/60"
        >
          <Image
            src="/images/yacare-logo.png"
            alt="Yacaré"
            width={170}
            height={60}
            priority
            className="h-auto w-36 transition hover:opacity-90"
          />
          <NavigationLinkStatus />
        </Link>

        <p className="mt-2 pl-1 text-xs text-emerald-100/60">
          Tu negocio, en equilibrio.
        </p>
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3">
        <NavigationGroups pathname={pathname} permissions={permissions} enabledModules={enabledModules} idPrefix="desktop-nav" />
      </nav>

      <div className="m-4 rounded-2xl border border-emerald-400/20 bg-white/5 p-5">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
          <Sprout size={21} />
        </div>

        <p className="font-semibold">Hacé crecer tu negocio</p>

        <p className="mt-2 text-xs leading-5 text-emerald-100/60">
          Organizá. Controlá. Hacé crecer.
        </p>
      </div>

      <div className="flex items-center justify-between px-5 pb-4">
        <p className="text-[11px] text-emerald-100/40">Yacaré v0.2.0</p>
        <ThemeSwitcher variant="sidebar" />
      </div>
    </aside>
  );
}
