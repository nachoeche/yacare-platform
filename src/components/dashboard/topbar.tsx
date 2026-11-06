"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  Building2,
  Check,
  ChevronDown,
  FileText,
  LogOut,
  Menu,
  Package,
  Search,
  UserRound,
  UserCog,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";

import {
  dashboardNavigation,
  isDashboardNavigationActive,
} from "@/components/dashboard/navigation";
import { authClient } from "@/lib/auth-client";

type TopbarProps = {
  userName: string;
  userHasAvatar: boolean;
  companyName: string;
  activeCompanyId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  permissions: string[];
  enabledModules: string[];
  companies: { id: string; name: string }[];
};

type SearchResult = {
  id: string;
  type:
    | "CLIENT"
    | "CATALOG_ITEM"
    | "RESOURCE"
    | "PACK"
    | "QUOTE"
    | "OPERATION";
  title: string;
  subtitle: string | null;
  href: string;
};

const typeLabels: Record<SearchResult["type"], string> = {
  CLIENT: "Cliente",
  CATALOG_ITEM: "Producto / Servicio",
  RESOURCE: "Recurso",
  PACK: "Pack",
  QUOTE: "Presupuesto",
  OPERATION: "Operación",
};

export function Topbar({
  userName,
  userHasAvatar,
  companyName,
  activeCompanyId,
  role,
  permissions,
  enabledModules,
  companies,
}: TopbarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [switchingCompanyId, setSwitchingCompanyId] = useState<string | null>(null);
  const [companySwitchError, setCompanySwitchError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();

        if (window.innerWidth < 768) {
          setMobileSearchOpen(true);
          setMobileNavOpen(false);
          setUserMenuOpen(false);
          window.setTimeout(() => mobileInputRef.current?.focus(), 0);
        } else {
          setSearchOpen(true);
          setUserMenuOpen(false);
          window.setTimeout(() => inputRef.current?.focus(), 0);
        }

        return;
      }

      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileSearchOpen(false);
        setMobileNavOpen(false);
        setUserMenuOpen(false);
        inputRef.current?.blur();
        mobileInputRef.current?.blur();
      }
    }

    function handleMouseDown(event: MouseEvent) {
      if (
        searchOpen &&
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }

      if (
        userMenuOpen &&
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [searchOpen, userMenuOpen]);

  useEffect(() => {
    setMobileNavOpen(false);
    setMobileSearchOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const normalized = query.trim();

    if (normalized.length < 2) {
      setResults([]);
      setLoading(false);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setSearchError(null);

      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(normalized)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "No se pudo realizar la búsqueda.");
        }

        setResults(Array.isArray(data.results) ? data.results : []);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setSearchError(
          error instanceof Error
            ? error.message
            : "No se pudo realizar la búsqueda."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [query]);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }


  async function handleCompanyChange(companyId: string) {
    if (companyId === activeCompanyId || switchingCompanyId) {
      return;
    }

    setSwitchingCompanyId(companyId);
    setCompanySwitchError(null);

    try {
      const response = await fetch("/api/tenant/active", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo cambiar de empresa.");
      }

      setUserMenuOpen(false);
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setCompanySwitchError(
        error instanceof Error ? error.message : "No se pudo cambiar de empresa."
      );
    } finally {
      setSwitchingCompanyId(null);
    }
  }

  function clearSearch() {
    setQuery("");
    setResults([]);
    setSearchError(null);
  }

  function closeSearch() {
    setSearchOpen(false);
    setMobileSearchOpen(false);
    clearSearch();
  }

  const initials = userName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="relative z-40 flex h-[72px] shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(true);
              setMobileSearchOpen(false);
              setUserMenuOpen(false);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-neutral-100"
            aria-label="Abrir navegación"
          >
            <Menu size={21} />
          </button>

          <Link
            href="/dashboard"
            className="truncate text-lg font-semibold tracking-tight text-[#063b30]"
          >
            Yacaré
          </Link>
        </div>

        <div ref={searchRef} className="relative hidden w-full max-w-xl md:block">
          <Search
            size={18}
            className="absolute left-4 top-1/2 z-10 -translate-y-1/2 text-neutral-500"
          />

          <input
            ref={inputRef}
            type="search"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchOpen(true);
            }}
            placeholder="Buscar en Yacaré..."
            className="h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-11 pr-20 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10"
          />

          {query ? (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-14 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-neutral-100 hover:text-slate-700"
              aria-label="Limpiar búsqueda"
            >
              <X size={15} />
            </button>
          ) : null}

          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-xs font-medium text-neutral-500">
            Ctrl K
          </span>

          {searchOpen ? (
            <SearchResultsPanel
              query={query}
              results={results}
              loading={loading}
              error={searchError}
              onSelect={closeSearch}
            />
          ) : null}
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen(true);
              setMobileNavOpen(false);
              setUserMenuOpen(false);
              window.setTimeout(() => mobileInputRef.current?.focus(), 0);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-neutral-100 md:hidden"
            aria-label="Buscar en Yacaré"
          >
            <Search size={20} />
          </button>

          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((current) => !current)}
              className="flex items-center gap-3 rounded-xl px-1.5 py-1.5 text-left transition hover:bg-neutral-50 sm:px-2"
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-sm font-semibold text-white">
                {userHasAvatar ? <img src="/api/profile/avatar" alt="Mi avatar" className="h-full w-full rounded-full object-cover" /> : initials}
              </div>

              <div className="hidden sm:block">
                <p className="max-w-[180px] truncate text-sm font-semibold text-neutral-900">
                  {userName}
                </p>

                <p className="max-w-[180px] truncate text-xs text-neutral-500">
                  {companyName}
                </p>
              </div>

              <ChevronDown
                size={16}
                className={`hidden text-neutral-400 transition sm:block ${
                  userMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {userMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-[52px] z-50 w-64 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
              >
                <div className="border-b border-neutral-100 px-4 py-3 sm:hidden">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {userName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {companyName}
                  </p>
                </div>

                {companySwitchError ? (
                  <div className="border-b border-red-100 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                    {companySwitchError}
                  </div>
                ) : null}

                {companies.length > 1 ? (
                  <div className="border-b border-neutral-100 py-2">
                    <p className="px-4 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Empresa activa
                    </p>
                    {companies.map((company) => {
                      const active = company.id === activeCompanyId;
                      const switching = switchingCompanyId === company.id;

                      return (
                        <button
                          key={company.id}
                          type="button"
                          role="menuitem"
                          disabled={Boolean(switchingCompanyId)}
                          onClick={() => handleCompanyChange(company.id)}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-neutral-50 disabled:opacity-60"
                        >
                          <Building2 size={16} className="text-slate-400" />
                          <span className="min-w-0 flex-1 truncate">{company.name}</span>
                          {active ? <Check size={16} className="text-emerald-700" /> : null}
                          {switching ? <span className="text-xs text-slate-400">Cambiando...</span> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <Link href="/dashboard/profile" role="menuitem" onClick={() => setUserMenuOpen(false)} className="flex w-full items-center gap-3 border-b border-neutral-100 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-neutral-50">
                  <UserRound size={17} className="text-slate-400" />
                  Mi perfil
                </Link>

                {permissions.includes("company.read") ? (
                  <Link href="/dashboard/settings/company" role="menuitem" onClick={() => setUserMenuOpen(false)} className="flex w-full items-center gap-3 border-b border-neutral-100 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-neutral-50">
                    <Building2 size={17} className="text-slate-400" />
                    Mi empresa
                  </Link>
                ) : null}

                {permissions.includes("users.read") ? (
                  <Link
                    href="/dashboard/settings/users"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex w-full items-center gap-3 border-b border-neutral-100 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
                  >
                    <UserCog size={17} className="text-slate-400" />
                    Administrar usuarios
                  </Link>
                ) : null}

                {permissions.includes("roles.read") ? (
                  <Link
                    href="/dashboard/settings/roles"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex w-full items-center gap-3 border-b border-neutral-100 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-neutral-50"
                  >
                    <ShieldCheck size={17} className="text-slate-400" />
                    Roles y permisos
                  </Link>
                ) : null}

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut size={17} className="text-slate-400" />
                  {loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {mobileNavOpen ? (
        <MobileNavigation
          pathname={pathname}
          companyName={companyName}
          onClose={() => setMobileNavOpen(false)}
          permissions={permissions}
          enabledModules={enabledModules}
        />
      ) : null}

      {mobileSearchOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-950/40 p-3 md:hidden" onMouseDown={() => setMobileSearchOpen(false)}>
          <div
            className="mx-auto mt-2 w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-neutral-200 p-3">
              <Search size={18} className="shrink-0 text-slate-400" />
              <input
                ref={mobileInputRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar en Yacaré..."
                className="h-10 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
              />
              {query ? (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-neutral-100"
                  aria-label="Limpiar búsqueda"
                >
                  <X size={17} />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                className="shrink-0 px-2 text-sm font-medium text-emerald-700"
              >
                Cerrar
              </button>
            </div>

            <SearchResultsContent
              query={query}
              results={results}
              loading={loading}
              error={searchError}
              onSelect={closeSearch}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}

function MobileNavigation({
  pathname,
  companyName,
  onClose,
  permissions,
  enabledModules,
}: {
  pathname: string;
  companyName: string;
  onClose: () => void;
  permissions: string[];
  enabledModules: string[];
}) {
  return (
    <div className="fixed inset-0 z-50 lg:hidden" onMouseDown={onClose}>
      <div className="absolute inset-0 bg-slate-950/40" />

      <aside
        className="relative flex h-full w-[min(86vw,320px)] flex-col bg-[#063b30] text-white shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="min-w-0">
            <Link href="/dashboard" onClick={onClose} className="text-xl font-semibold">
              Yacaré
            </Link>
            <p className="mt-1 truncate text-xs text-emerald-100/60">
              {companyName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-emerald-50/80 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar navegación"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
          {dashboardNavigation.filter((item) => permissions.includes(item.permission) && (!item.moduleKey || enabledModules.includes(item.moduleKey))).map((item) => {
            const Icon = item.icon;
            const active = isDashboardNavigationActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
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
        </nav>

        <div className="border-t border-white/10 px-5 py-4 text-xs text-emerald-100/50">
          Yacaré v0.1.0
        </div>
      </aside>
    </div>
  );
}

function SearchResultsPanel({
  query,
  results,
  loading,
  error,
  onSelect,
}: {
  query: string;
  results: SearchResult[];
  loading: boolean;
  error: string | null;
  onSelect: () => void;
}) {
  return (
    <div className="absolute left-0 right-0 top-[48px] z-50 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl">
      <div className="border-b border-neutral-100 px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Búsqueda global
        </p>
      </div>

      <SearchResultsContent
        query={query}
        results={results}
        loading={loading}
        error={error}
        onSelect={onSelect}
      />
    </div>
  );
}

function SearchResultsContent({
  query,
  results,
  loading,
  error,
  onSelect,
}: {
  query: string;
  results: SearchResult[];
  loading: boolean;
  error: string | null;
  onSelect: () => void;
}) {
  return (
    <div className="max-h-[420px] overflow-y-auto p-2">
      {query.trim().length < 2 ? (
        <div className="px-4 py-8 text-center">
          <Search className="mx-auto text-slate-300" size={24} />
          <p className="mt-3 text-sm font-medium text-slate-700">
            Buscá en todo Yacaré
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Clientes, productos, recursos, packs, presupuestos y operaciones.
          </p>
        </div>
      ) : loading ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500">
          Buscando...
        </div>
      ) : error ? (
        <div className="m-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : results.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500">
          No encontramos resultados para “{query.trim()}”.
        </div>
      ) : (
        <div className="space-y-1">
          {results.map((result) => (
            <Link
              key={`${result.type}-${result.id}`}
              href={result.href}
              onClick={onSelect}
              className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-emerald-50"
            >
              <SearchResultIcon type={result.type} />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {result.title}
                  </p>

                  <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                    {typeLabels[result.type]}
                  </span>
                </div>

                {result.subtitle ? (
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {result.subtitle}
                  </p>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function SearchResultIcon({ type }: { type: SearchResult["type"] }) {
  const classes =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700";

  if (type === "CLIENT") {
    return (
      <div className={classes}>
        <Users size={17} />
      </div>
    );
  }

  if (type === "CATALOG_ITEM") {
    return (
      <div className={classes}>
        <Package size={17} />
      </div>
    );
  }

  if (type === "RESOURCE") {
    return (
      <div className={classes}>
        <Wrench size={17} />
      </div>
    );
  }

  if (type === "PACK") {
    return (
      <div className={classes}>
        <Boxes size={17} />
      </div>
    );
  }

  if (type === "QUOTE") {
    return (
      <div className={classes}>
        <FileText size={17} />
      </div>
    );
  }

  return (
    <div className={classes}>
      <UserRound size={17} />
    </div>
  );
}
