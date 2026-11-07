"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, AlertTriangle, Clock3, PauseCircle, PlugZap, Save, RefreshCw, ShieldCheck } from "lucide-react";

type Field = { key: string; label: string; kind: "text" | "url" | "number" | "boolean" | "select"; required?: boolean; maxLength?: number; help?: string; placeholder?: string; options?: readonly { value: string; label: string }[] };
type Entry = {
  id: string | null;
  provider: string;
  name: string;
  description: string;
  fields: readonly Field[];
  status: "PENDING" | "CONNECTED" | "ERROR" | "DISABLED";
  config: unknown;
  hasCredentialReference: boolean;
  lastSyncAt: string | null;
  lastError: string | null;
  updatedAt: string | null;
};
const statusLabels = { PENDING: "Pendiente de conexión", CONNECTED: "Conectada", ERROR: "Error", DISABLED: "Deshabilitada" };
const statusColors = {
  PENDING: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  CONNECTED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  ERROR: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  DISABLED: "border-border bg-muted text-muted-foreground",
};
const statusIcon = { PENDING: Clock3, CONNECTED: CheckCircle2, ERROR: AlertTriangle, DISABLED: PauseCircle };

function safeConfig(config: unknown): Record<string, string | number | boolean> {
  if (!config || typeof config !== "object" || Array.isArray(config)) return {};
  const output: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(config)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") output[key] = value;
  }
  return output;
}

export function IntegrationCenterClient({ initial, canManage }: { initial: Entry[]; canManage: boolean }) {
  const [items, setItems] = useState(initial);
  const [drafts, setDrafts] = useState<Record<string, Record<string, string | number | boolean>>>(() =>
    Object.fromEntries(initial.map((entry) => [entry.provider, safeConfig(entry.config)]))
  );
  const [busy, startTransition] = useTransition();
  const [active, setActive] = useState<string | null>(null);
  const [notice, setNotice] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const refresh = async () => {
    const response = await fetch("/api/integrations", { cache: "no-store" });
    if (!response.ok) throw new Error("No se pudieron actualizar los estados.");
    const data = await response.json() as { integrations: Entry[] };
    setItems(data.integrations);
    setDrafts(Object.fromEntries(data.integrations.map((entry) => [entry.provider, safeConfig(entry.config)])));
  };

  const save = (entry: Entry, enabled: boolean) => {
    setActive(entry.provider);
    setErrors((previous) => ({ ...previous, [entry.provider]: "" }));
    setNotice((previous) => ({ ...previous, [entry.provider]: "" }));
    startTransition(async () => {
      try {
        const response = await fetch("/api/integrations", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ provider: entry.provider, enabled, config: drafts[entry.provider] ?? {} }),
        });
        const body = await response.json() as { error?: string };
        if (!response.ok) throw new Error(body.error ?? "No se pudo guardar.");
        await refresh();
        setNotice((previous) => ({ ...previous, [entry.provider]: "Configuración guardada. Esto no establece una conexión externa." }));
      } catch (error) {
        setErrors((previous) => ({ ...previous, [entry.provider]: error instanceof Error ? error.message : "Error inesperado." }));
      } finally { setActive(null); }
    });
  };

  return <div className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Integraciones</p>
        <h1 className="text-3xl font-bold text-foreground">Centro de Integraciones</h1>
        <p className="mt-1 text-sm text-muted-foreground">Configuración general, disponibilidad y diagnóstico de servicios externos por empresa.</p>
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface p-3 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-emerald-600"/> Las credenciales no se muestran aquí</div>
    </div>

    {items.length === 0 ? <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center"><PlugZap className="mx-auto mb-3 h-8 w-8 text-muted-foreground"/><h2 className="font-semibold text-foreground">Sin integraciones disponibles</h2><p className="mt-2 text-sm text-muted-foreground">Habilitá los módulos correspondientes en la empresa para acceder a sus proveedores.</p></div> :
      <div className="grid gap-4 lg:grid-cols-2">{items.map((entry) => {
        const Icon = statusIcon[entry.status];
        const config = drafts[entry.provider] ?? {};
        return <section key={entry.provider} className="min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3"><div className="rounded-xl bg-muted p-2.5"><PlugZap className="h-5 w-5 text-emerald-600 dark:text-emerald-300"/></div><div className="min-w-0"><h2 className="font-semibold text-foreground">{entry.name}</h2><p className="mt-1 text-sm text-muted-foreground">{entry.description}</p></div></div>
            <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusColors[entry.status]}`}><Icon className="h-3.5 w-3.5" />{statusLabels[entry.status]}</span>
          </div>
          <div className="mt-4 rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
            <div className="flex flex-wrap gap-x-5 gap-y-1"><span>Última sincronización: {entry.lastSyncAt ? new Date(entry.lastSyncAt).toLocaleString("es-AR") : "Nunca"}</span><span>Credenciales vinculadas: {entry.hasCredentialReference ? "Sí" : "No"}</span></div>
            {entry.lastError && <p className="mt-2 break-words text-red-600 dark:text-red-300" role="alert">Último error: {entry.lastError}</p>}
          </div>
          <div className="mt-4 space-y-3">
            <div><h3 className="text-sm font-semibold text-foreground">Configuración general</h3><p className="mt-1 text-xs text-muted-foreground">Podés preparar estos datos sin vincular credenciales. Las conexiones externas se implementarán por separado.</p></div>
            {entry.fields.map((field) => <label key={field.key} className="block text-sm text-foreground">
              {field.kind === "boolean" ? <span className="flex items-center gap-2"><input type="checkbox" disabled={!canManage || busy} checked={config[field.key] === true} onChange={(event) => setDrafts((old) => ({ ...old, [entry.provider]: { ...old[entry.provider], [field.key]: event.target.checked } }))}/>{field.label}</span> : <>
                <span className="mb-1 block text-xs font-medium">{field.label}</span>
                {field.kind === "select" ? (
                  <select disabled={!canManage || busy} value={String(config[field.key] ?? "")} onChange={(event) => setDrafts((old) => ({ ...old, [entry.provider]: { ...old[entry.provider], [field.key]: event.target.value } }))} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-60">
                    <option value="">Seleccionar ambiente</option>
                    {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                ) : (
                  <input type={field.kind === "number" ? "number" : field.kind === "url" ? "url" : "text"} disabled={!canManage || busy} maxLength={field.maxLength} placeholder={field.placeholder} value={String(config[field.key] ?? "")} onChange={(event) => setDrafts((old) => ({ ...old, [entry.provider]: { ...old[entry.provider], [field.key]: field.kind === "number" ? (event.target.value === "" ? 0 : Number(event.target.value)) : event.target.value } }))} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-60" />
                )}
              </>}
              {field.help && <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{field.help}</span>}
            </label>)}
          </div>
          {errors[entry.provider] && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-300">{errors[entry.provider]}</p>}
          {notice[entry.provider] && <p role="status" className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">{notice[entry.provider]}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">{canManage ? "Solo se guarda la configuración. La conexión real se habilitará cuando exista el conector del proveedor." : "Solo lectura · Requiere permiso de administración."}</p>
            {canManage && <div className="flex gap-2">
              {entry.status !== "DISABLED" && <button type="button" disabled={busy} onClick={() => save(entry, false)} className="rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">Deshabilitar</button>}
              <button type="button" disabled={busy} onClick={() => save(entry, entry.status !== "DISABLED")} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"><Save className="h-4 w-4"/>{busy && active === entry.provider ? "Guardando..." : entry.status === "DISABLED" ? "Guardar y habilitar" : "Guardar configuración"}</button>
            </div>}
          </div>
        </section>;
      })}</div>}
    <p className="text-xs text-muted-foreground"><RefreshCw className="mr-1 inline h-3 w-3"/> Guardar o habilitar una configuración no conecta servicios externos. Los estados Conectada y Error serán actualizados únicamente por conectores reales.</p>
  </div>;
}
