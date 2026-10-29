"use client";

import { GitCompareArrows, History, Plus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { QuoteDetailView } from "./types";

type VersionRecord = {
  id: string;
  versionNumber: number;
  trigger: "MANUAL" | "SENT" | "ACCEPTED";
  statusSnapshot: string;
  createdAt: string;
  snapshot: {
    quote: { title: string; status: string; finalPrice: number | null };
    groups: Array<{ id: string; name: string; quantity: number }>;
    items: Array<{ id: string; name: string; quantity: number; unitCost: number; unitPrice: number }>;
    totals: { cost: number; basePrice: number; finalPrice: number; profit: number; marginPercentage: number };
  };
};

type Props = { open: boolean; onClose: () => void; quote: QuoteDetailView };

export function QuoteVersionHistoryDialog({ open, onClose, quote }: Props) {
  const [versions, setVersions] = useState<VersionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true); setError(null);
    try {
      const response = await fetch(`/api/quotes/${quote.id}/versions`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo cargar el historial.");
      setVersions(data);
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo cargar el historial."); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (open) void load(); }, [open, quote.id]);

  async function createVersion() {
    setCreating(true); setError(null);
    try {
      const response = await fetch(`/api/quotes/${quote.id}/versions`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo crear la versión.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo crear la versión."); }
    finally { setCreating(false); }
  }

  const selected = versions.find((v) => v.id === selectedId) ?? null;
  const changes = useMemo(() => {
    if (!selected) return [] as string[];
    const result: string[] = [];
    const snap = selected.snapshot;
    if (snap.quote.title !== quote.title) result.push(`Título: “${snap.quote.title}” → “${quote.title}”`);
    if (snap.totals.finalPrice !== quote.totals.finalPrice) result.push(`Precio final: ${money(snap.totals.finalPrice, quote.currency)} → ${money(quote.totals.finalPrice, quote.currency)}`);
    if (snap.totals.cost !== quote.totals.cost) result.push(`Costo: ${money(snap.totals.cost, quote.currency)} → ${money(quote.totals.cost, quote.currency)}`);
    if (snap.items.length !== quote.items.length) result.push(`Ítems: ${snap.items.length} → ${quote.items.length}`);
    const currentById = new Map(quote.items.map((i) => [i.id, i]));
    for (const oldItem of snap.items) {
      const current = currentById.get(oldItem.id);
      if (!current) result.push(`Eliminado: ${oldItem.name}`);
      else if (oldItem.quantity !== current.quantity || oldItem.unitCost !== current.unitCost || oldItem.unitPrice !== current.unitPrice || oldItem.name !== current.name) result.push(`Modificado: ${oldItem.name}`);
    }
    const oldIds = new Set(snap.items.map((i) => i.id));
    for (const current of quote.items) if (!oldIds.has(current.id)) result.push(`Agregado: ${current.name}`);
    return result;
  }, [selected, quote]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div><h2 className="flex items-center gap-2 font-semibold text-slate-950"><History size={18}/> Historial de versiones</h2><p className="mt-1 text-sm text-neutral-500">Capturas inmutables del presupuesto.</p></div>
          <button onClick={onClose} className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"><X size={18}/></button>
        </div>
        <div className="grid max-h-[70vh] gap-0 overflow-hidden md:grid-cols-[320px_1fr]">
          <div className="overflow-y-auto border-r border-neutral-200 p-4">
            <button onClick={() => void createVersion()} disabled={creating} className="mb-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"><Plus size={16}/>{creating ? "Creando..." : "Crear versión"}</button>
            {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {loading ? <p className="text-sm text-neutral-500">Cargando...</p> : versions.length === 0 ? <p className="text-sm text-neutral-500">Todavía no hay versiones.</p> : <div className="space-y-2">{versions.map((v) => <button key={v.id} onClick={() => setSelectedId(v.id)} className={`w-full rounded-xl border p-3 text-left transition ${selectedId === v.id ? "border-emerald-300 bg-emerald-50" : "border-neutral-200 hover:bg-neutral-50"}`}><div className="flex items-center justify-between"><span className="font-medium text-slate-900">Versión {v.versionNumber}</span><span className="text-xs text-neutral-500">{triggerLabel(v.trigger)}</span></div><p className="mt-1 text-xs text-neutral-500">{v.statusSnapshot} · {new Date(v.createdAt).toLocaleString("es-AR")}</p><p className="mt-2 text-sm font-medium text-slate-700">{money(v.snapshot.totals.finalPrice, quote.currency)}</p></button>)}</div>}
          </div>
          <div className="overflow-y-auto p-5">
            {!selected ? <div className="flex h-full min-h-64 items-center justify-center text-center text-sm text-neutral-500">Seleccioná una versión para compararla con el presupuesto actual.</div> : <div className="space-y-5"><div className="flex items-center gap-2"><GitCompareArrows size={18} className="text-emerald-800"/><h3 className="font-semibold text-slate-900">Versión {selected.versionNumber} vs. actual</h3></div><div className="grid gap-3 sm:grid-cols-2"><Metric label="Costo" oldValue={money(selected.snapshot.totals.cost, quote.currency)} newValue={money(quote.totals.cost, quote.currency)}/><Metric label="Precio final" oldValue={money(selected.snapshot.totals.finalPrice, quote.currency)} newValue={money(quote.totals.finalPrice, quote.currency)}/><Metric label="Ítems" oldValue={String(selected.snapshot.items.length)} newValue={String(quote.items.length)}/><Metric label="Grupos" oldValue={String(selected.snapshot.groups.length)} newValue={String(quote.groups.length)}/></div><div><h4 className="text-sm font-semibold text-slate-900">Cambios detectados</h4>{changes.length === 0 ? <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">No hay diferencias comerciales respecto de esta versión.</p> : <ul className="mt-2 space-y-2">{changes.map((change, index) => <li key={`${change}-${index}`} className="rounded-xl border border-neutral-200 px-3 py-2 text-sm text-slate-700">{change}</li>)}</ul>}</div></div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, oldValue, newValue }: { label: string; oldValue: string; newValue: string }) { return <div className="rounded-xl border border-neutral-200 p-3"><p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p><div className="mt-2 grid grid-cols-2 gap-2 text-sm"><div><span className="text-neutral-400">Versión</span><p className="font-medium text-slate-800">{oldValue}</p></div><div><span className="text-neutral-400">Actual</span><p className="font-medium text-slate-800">{newValue}</p></div></div></div>; }
function money(value: number, currency: string) { return new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 2 }).format(value); }
function triggerLabel(trigger: VersionRecord["trigger"]) { return trigger === "SENT" ? "Envío" : trigger === "ACCEPTED" ? "Aceptación" : "Manual"; }
