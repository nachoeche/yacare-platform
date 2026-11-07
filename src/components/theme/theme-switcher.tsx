"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import {
  applyThemePreference,
  isThemePreference,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/components/theme/theme-controller";

type Variant = "sidebar" | "login";
const THEME_CHANGE_EVENT = "yacare-theme-change";

function readTheme(): ThemePreference {
  if (typeof window === "undefined") return "system";

  const fromDom = document.documentElement.dataset.themePreference;
  if (isThemePreference(fromDom)) return fromDom;

  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(stored)) return stored;
  } catch {
    // Storage can be blocked by browser privacy settings.
  }

  return "system";
}

function isDarkActive(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

/**
 * Quick two-position light/dark switch shared by login and sidebar.
 * The full System / Light / Dark preference remains available in My Profile.
 */
export function ThemeSwitcher({ variant }: { variant: Variant }) {
  const [selected, setSelected] = useState<ThemePreference>("system");
  const [darkActive, setDarkActive] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const update = () => {
      setSelected(readTheme());
      setDarkActive(isDarkActive());
    };

    update();
    window.addEventListener(THEME_CHANGE_EVENT, update);
    window.addEventListener("storage", update);

    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme-preference", "class"],
    });

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", update);

    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, update);
      window.removeEventListener("storage", update);
      media.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);

  async function toggle() {
    if (pending) return;

    const previous = selected;
    const next: ThemePreference = darkActive ? "light" : "dark";

    setError("");
    setSelected(next);
    setDarkActive(next === "dark");
    applyThemePreference(next);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));

    // Anonymous changes stay local. Authenticated changes are also saved per user.
    if (variant === "login") return;

    setPending(true);
    try {
      const response = await fetch("/api/profile/theme", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "No se pudo guardar el tema.");
      }
    } catch (cause) {
      applyThemePreference(previous);
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
      setSelected(previous);
      setDarkActive(isDarkActive());
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el tema.");
    } finally {
      setPending(false);
    }
  }

  const sidebar = variant === "sidebar";
  const action = darkActive ? "Activar modo claro" : "Activar modo oscuro";

  return (
    <div className="relative inline-flex shrink-0 items-center">
      <button
        type="button"
        role="switch"
        aria-checked={darkActive}
        aria-label="Modo oscuro"
        aria-busy={pending}
        title={action}
        onClick={() => void toggle()}
        disabled={pending}
        className={[
          "group relative inline-flex h-9 w-[76px] shrink-0 items-center rounded-full border p-[3px]",
          "transition-colors duration-200 ease-out",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400",
          "disabled:cursor-wait disabled:opacity-60",
          sidebar
            ? "border-emerald-300/30 bg-[#042d25] hover:border-emerald-200/55"
            : darkActive
              ? "border-emerald-500/50 bg-[#064e3b] hover:border-emerald-400/70"
              : "border-emerald-700/25 bg-emerald-50 hover:border-emerald-700/45 dark:border-emerald-300/35 dark:bg-[#064e3b]",
        ].join(" ")}
      >
        {/* Inactive symbols remain visible in the track, as in the reference. */}
        <span className="pointer-events-none absolute inset-0 flex items-center justify-between px-[10px]" aria-hidden="true">
          <Sun size={14} className={darkActive ? "text-emerald-100/45" : "text-emerald-900/45"} />
          <Moon size={14} className={darkActive ? "text-emerald-100/45" : "text-emerald-900/45"} />
        </span>

        {/* The thumb moves between sun (light) and moon (dark). */}
        <span
          aria-hidden="true"
          className={[
            "relative z-10 flex h-[28px] w-[32px] shrink-0 items-center justify-center rounded-full",
            "bg-emerald-50 text-emerald-900 shadow-[0_1px_5px_rgba(0,0,0,0.28)] ring-1 ring-emerald-900/10",
            "transition-transform duration-200 ease-out motion-reduce:transition-none",
            darkActive ? "translate-x-[36px]" : "translate-x-0",
          ].join(" ")}
        >
          {darkActive ? <Moon size={17} strokeWidth={2.2} /> : <Sun size={17} strokeWidth={2.2} />}
        </span>
      </button>

      {error ? (
        <span
          role="alert"
          className={[
            "absolute bottom-full right-0 z-20 mb-2 w-56 rounded-lg border p-2 text-xs shadow-lg",
            sidebar ? "border-white/20 bg-[#063b30] text-rose-100" : "border-border bg-surface text-danger",
          ].join(" ")}
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}
