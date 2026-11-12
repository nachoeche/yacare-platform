"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { MessageCircle } from "lucide-react";

const CrokyAssistant = dynamic(
  () => import("./croky-assistant").then((mod) => mod.CrokyAssistant),
  { ssr: false }
);

/** The helper is not downloaded or hydrated until the user clicks Croky. */
export function CrokyLauncher() {
  const [activated, setActivated] = useState(false);
  if (activated) return <CrokyAssistant initialOpen />;
  return (
    <button
      type="button"
      onClick={() => setActivated(true)}
      aria-label="Abrir asistente Croky"
      aria-expanded={false}
      className="fixed bottom-4 right-4 z-[70] flex items-center gap-2 rounded-full border border-emerald-400/30 bg-[#063b30] px-4 py-3 text-sm font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#09513f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:bottom-6 sm:right-6"
    >
      <MessageCircle size={20} />
      <span>Croky</span>
      <span className="flex size-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
    </button>
  );
}
