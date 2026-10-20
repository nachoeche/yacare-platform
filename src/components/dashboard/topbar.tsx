"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Boxes,
  ChevronDown,
  FileText,
  Package,
  Search,
  UserRound,
  Users,
  Wrench,
  X,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";

type TopbarProps = {
  userName: string;
  companyName: string;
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
  companyName,
}: TopbarProps) {
  const router = useRouter();
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => inputRef.current?.focus(), 0);
        return;
      }

      if (event.key === "Escape") {
        setSearchOpen(false);
        inputRef.current?.blur();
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
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleMouseDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleMouseDown);
    };
  }, [searchOpen]);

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
    await authClient.signOut();

    router.push("/login");
    router.refresh();
  }

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
    setResults([]);
    setSearchError(null);
  }

  const initials = userName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="flex h-[72px] items-center justify-between border-b border-neutral-200 bg-white px-6">
      <div
        ref={searchRef}
        className="relative hidden w-full max-w-xl md:block"
      >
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
            onClick={closeSearch}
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
          <div className="absolute left-0 right-0 top-[48px] z-50 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl">
            <div className="border-b border-neutral-100 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Búsqueda global
              </p>
            </div>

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
              ) : searchError ? (
                <div className="m-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                  {searchError}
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
                      onClick={closeSearch}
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
          </div>
        ) : null}
      </div>

      <div className="ml-auto flex items-center gap-4">
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl text-neutral-500 transition hover:bg-neutral-100"
          title="Notificaciones"
        >
          <Bell size={20} />
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-neutral-50"
          title="Cerrar sesión"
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

function SearchResultIcon({
  type,
}: {
  type: SearchResult["type"];
}) {
  const classes =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700";

  if (type === "CLIENT") {
    return <div className={classes}><Users size={17} /></div>;
  }

  if (type === "CATALOG_ITEM") {
    return <div className={classes}><Package size={17} /></div>;
  }

  if (type === "RESOURCE") {
    return <div className={classes}><Wrench size={17} /></div>;
  }

  if (type === "PACK") {
    return <div className={classes}><Boxes size={17} /></div>;
  }

  if (type === "QUOTE") {
    return <div className={classes}><FileText size={17} /></div>;
  }

  return <div className={classes}><UserRound size={17} /></div>;
}
