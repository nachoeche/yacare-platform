"use client";

import { useLinkStatus } from "next/link";

/** Only the clicked link displays its pending state; no global timer or router monkey-patching. */
export function NavigationLinkStatus() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" className={`ml-auto inline-block size-3 shrink-0 rounded-full border-2 border-current border-r-transparent opacity-0 ${pending ? "yacare-nav-pending" : ""}`} />;
}
