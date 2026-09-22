"use client";

import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Search,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";

type TopbarProps = {
  userName: string;
  companyName: string;
};

export function Topbar({
  userName,
  companyName,
}: TopbarProps) {
  const router = useRouter();

  async function handleLogout() {
    await authClient.signOut();

    router.push("/login");
    router.refresh();
  }

  const initials = userName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="flex h-[72px] items-center justify-between border-b border-neutral-200 bg-white px-6">
      <div className="relative hidden w-full max-w-xl md:block">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
        />

        <input
          type="search"
          placeholder="Buscar productos, clientes, presupuestos..."
          className="h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-11 pr-16 text-sm outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
        />

        <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-xs text-neutral-400">
          Ctrl K
        </span>
      </div>

      <div className="ml-auto flex items-center gap-4">
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl text-neutral-500 transition hover:bg-neutral-100"
        >
          <Bell size={20} />

          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-neutral-50"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">
            {initials}
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-neutral-900">
              {userName}
            </p>

            <p className="text-xs text-neutral-500">
              {companyName}
            </p>
          </div>

          <ChevronDown
            size={16}
            className="hidden text-neutral-400 sm:block"
          />
        </button>
      </div>
    </header>
  );
}