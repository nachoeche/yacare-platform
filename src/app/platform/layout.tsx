import type { ReactNode } from "react";
import Link from "next/link";

import { requirePlatformAdminPage } from "@/modules/platform/authorization";

export default async function PlatformLayout({ children }: Readonly<{ children: ReactNode }>) {
  const { user } = await requirePlatformAdminPage();

  return (
    <div className="min-h-dvh bg-[#f4f7f5] text-slate-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-4 md:px-8">
          <div>
            <Link href="/platform" className="text-xl font-semibold tracking-tight text-[#063b30]">
              Yacaré Platform
            </Link>
            <p className="mt-0.5 text-xs text-slate-500">Control Plane · administración global</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-slate-800">{user.name}</p>
            <p className="text-xs text-slate-500">PLATFORM_ADMIN</p>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] px-5 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
