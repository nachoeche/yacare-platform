"use client";
import { useEffect, useState } from "react";
import { RefreshCw, Save } from "lucide-react";

type Settings = { source: "bcra" | "frankfurter"; automatic: boolean; frequency: "daily" | "every_6h"; currencies: string[] };
type State = { settings: Settings; status: string; lastSyncAt: string | null; lastError: string | null };
const initial: Settings = { source: "bcra", automatic: false, frequency: "daily", currencies: ["USD"] };

export function ExchangeRateAutomation({ canManage }: { canManage: boolean }) {
  const [settings, setSettings] = useState<Settings>(initial);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState("DISABLED");
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [currenciesText, setCurrenciesText] = useState("USD");
  useEffect(() => {
    let active = true;
    fetch("/api/exchange-rates/automation", { cache: "no-store" }).then(async (r) => { if (!r.ok) return; const data = await r.json() as State; if (!active) return;
      setSettings(data.settings); setCurrenciesText(data.settings.currencies.join(",")); setStatus(data.status); setEnabled(data.status !== "DISABLED"); setLastSyncAt(data.lastSyncAt); setLastError(data.lastError);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  async function action(mode: "save" | "sync") {
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/exchange-rates/automation", { method: mode === "save" ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: mode === "save" ? JSON.stringify({ ...settings, currencies: currenciesText, enabled }) : undefined });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo completar la operación.");
      setNotice(mode === "sync" ? `Actualizado: ${data.result.imported} nuevas, ${data.result.duplicated} repetidas, ${data.result.preserved} existentes preservadas.` : "Preferencias guardadas.");
      if (mode === "sync") window.location.reload();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Error inesperado."); }
    finally { setBusy(false); }
  }
  const selectClass = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground";
  return <section className="rounded-2xl border border-border bg-surface p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold text-foreground">Cotizaciones automáticas</h2><p className="text-sm text-muted-foreground">Proveedor externo, actualización manual y programación por empresa.</p></div><span className="rounded-full border border-border px-3 py-1 text-xs text-foreground">{status}</span></div>
    <div className="mt-4 grid gap-3 md:grid-cols-4">
      <label className="text-xs text-muted-foreground">Proveedor<select className={selectClass} disabled={!canManage||busy} value={settings.source} onChange={(e)=>setSettings(s=>({...s,source:e.target.value as Settings["source"]}))}><option value="bcra">BCRA</option><option value="frankfurter">Frankfurter</option></select></label>
      <label className="text-xs text-muted-foreground">Monedas (ISO, separadas por coma)<input className={selectClass} disabled={!canManage||busy} value={currenciesText} onChange={(e)=>setCurrenciesText(e.target.value)} placeholder="USD,EUR"/></label>
      <label className="text-xs text-muted-foreground">Frecuencia<select className={selectClass} disabled={!canManage||busy} value={settings.frequency} onChange={(e)=>setSettings(s=>({...s,frequency:e.target.value as Settings["frequency"]}))}><option value="daily">Diaria</option><option value="every_6h">Cada 6 horas</option></select></label>
      <div className="flex flex-col justify-center gap-2 text-sm text-foreground"><label className="flex gap-2"><input type="checkbox" disabled={!canManage||busy} checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Integración habilitada</label><label className="flex gap-2"><input type="checkbox" disabled={!canManage||busy} checked={settings.automatic} onChange={e=>setSettings(s=>({...s,automatic:e.target.checked}))}/> Auto-update</label></div>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><div className="text-xs text-muted-foreground">Última sincronización: {lastSyncAt ? new Date(lastSyncAt).toLocaleString("es-AR") : "Nunca"}{lastError && <p role="alert" className="mt-1 text-red-500">Último error: {lastError}</p>}</div>{canManage && <div className="flex gap-2"><button disabled={busy} onClick={()=>void action("save")} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm text-foreground disabled:opacity-50"><Save className="h-4 w-4"/>Guardar</button><button disabled={busy||!enabled} onClick={()=>void action("sync")} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"><RefreshCw className="h-4 w-4"/>Actualizar ahora</button></div>}</div>
    {notice && <p role="status" className="mt-3 text-sm text-foreground">{notice}</p>}
    <p className="mt-2 text-xs text-muted-foreground">Los proveedores pueden publicar valores y fechas diferentes. La importación no modifica cotizaciones existentes ni snapshots emitidos.</p>
  </section>;
}
