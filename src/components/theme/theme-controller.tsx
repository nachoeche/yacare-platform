"use client";

import { useEffect } from "react";

export type ThemePreference = "system" | "light" | "dark";
export const THEME_STORAGE_KEY = "yacare-theme";

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

function getSystemDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyThemePreference(theme: ThemePreference): void {
  if (typeof window === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark" || (theme === "system" && getSystemDark()));
  document.documentElement.dataset.themePreference = theme;
  document.documentElement.style.colorScheme = theme === "dark" || (theme === "system" && getSystemDark()) ? "dark" : "light";
  try { window.localStorage.setItem(THEME_STORAGE_KEY, theme); } catch { /* Storage can be unavailable. */ }
}

/** Keeps the persisted user setting in sync with OS changes and other tabs. */
export function ThemeController({ initialTheme }: { initialTheme: string }) {
  useEffect(() => {
    const theme: ThemePreference = isThemePreference(initialTheme) ? initialTheme : "system";
    applyThemePreference(theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      const current = document.documentElement.dataset.themePreference;
      if (current === "system") applyThemePreference("system");
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY && isThemePreference(event.newValue)) applyThemePreference(event.newValue);
    };
    media.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [initialTheme]);
  return null;
}
