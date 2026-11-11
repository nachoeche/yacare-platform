"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { getVisibleNavigationGroups, isDashboardNavigationActive } from "@/components/dashboard/navigation";
import { NavigationLinkStatus } from "@/components/dashboard/navigation-link-status";

type Props = {
  pathname: string;
  permissions: string[];
  enabledModules: string[];
  onNavigate?: () => void;
  idPrefix: string;
};

/** Shared sidebar/drawer renderer. Never author additional navigation lists here. */
export function NavigationGroups({ pathname, permissions, enabledModules, onNavigate, idPrefix }: Props) {
  const groups = getVisibleNavigationGroups(permissions, enabledModules);
  const activeGroups = groups.filter((group) => group.items.some((item) => isDashboardNavigationActive(pathname, item.href))).map((group) => group.key);
  const [expanded, setExpanded] = useState<string[]>(activeGroups.length ? activeGroups : ["general"]);
  // Intent-driven prefetch: the dashboard contains many expensive dynamic routes.
  const [prefetchHref, setPrefetchHref] = useState<string | null>(null);

  // Opening a deep link keeps its section visible even after in-app navigation.
  useEffect(() => {
    setExpanded((current) => [...new Set([...current, ...activeGroups])]);
  }, [pathname]); // group membership is derived from pathname and current permissions

  return (
    <div className="space-y-1">
      {groups.map((group) => {
        const Icon = group.icon;
        const isOpen = expanded.includes(group.key);
        const hasActiveItem = group.items.some((item) => isDashboardNavigationActive(pathname, item.href));
        const panelId = `${idPrefix}-${group.key}`;
        return (
          <section key={group.key} aria-label={group.name}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setExpanded((current) => isOpen ? current.filter((key) => key !== group.key) : [...current, group.key])}
              className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 ${hasActiveItem ? "text-emerald-100" : "text-emerald-100/65 hover:bg-white/5 hover:text-white"}`}
            >
              <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
              <span className="min-w-0 flex-1">{group.name}</span>
              <ChevronDown size={15} aria-hidden="true" className={`transition-transform ${isOpen ? "" : "-rotate-90"}`} />
            </button>
            <div id={panelId} hidden={!isOpen} className="mb-1 space-y-0.5 pl-3">
              {group.items.map((item) => {
                const ItemIcon = item.icon;
                const active = isDashboardNavigationActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={prefetchHref === item.href ? null : false}
                    onMouseEnter={() => setPrefetchHref(item.href)}
                    onFocus={() => setPrefetchHref(item.href)}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 ${active ? "bg-emerald-600/80 text-white shadow-sm" : "text-emerald-50/80 hover:bg-white/5 hover:text-white"}`}
                  >
                    <ItemIcon size={18} strokeWidth={1.8} aria-hidden="true" />
                    <span>{item.name}</span>
                    <NavigationLinkStatus />
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
