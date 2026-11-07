"use client";

import { useState, useTransition } from "react";
import { SecretControls } from "./secret-controls";
import { Dialog } from "@/components/ui/overlays";
import {
  AlertTriangle, CheckCircle2, Clock3, KeyRound, PauseCircle,
  PlugZap, RefreshCw, Save, Settings2, ShieldCheck,
} from "lucide-react";

type Field = {
  key: string;
  label: string;
  kind: "text" | "url" | "number" | "boolean" | "select";
  required?: boolean;
  maxLength?: number;
  help?: string;
  placeholder?: string;
  options?: readonly { value: string; label: string }[];
};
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
type Config = Record<string, string | number | boolean>;
type Tab = "general" | "credentials";

const statusLabels = {
  PENDING: "Pendiente de conexión", CONNECTED: "Conectada",
  ERROR: "Error", DISABLED: "Deshabilitada",
};
const statusColors = {
  PENDING: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  CONNECTED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  ERROR: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  DISABLED: "border-border bg-muted text-muted-foreground",
};
const statusIcon = { PENDING: Clock3, CONNECTED: CheckCircle2, ERROR: AlertTriangle, DISABLED: PauseCircle };

function safeConfig(value: unknown): Config {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Config = {};
  for (const [key, field] of Object.entries(value)) {
    if (typeof field === "string" || typeof field === "number" || typeof field === "boolean") result[key] = field;
  }
  return result;
}

export function IntegrationCenterClient({
  initial, canManage, canManageSecrets,
}: { initial: Entry[]; canManage: boolean; canManageSecrets: boolean }) {
  const [items, setItems] = useState(initial);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("general");
  const [draft, setDraft] = useState<Config>({});
  const [credentialDirty, setCredentialDirty] = useState(false);
  const [secretPending, setSecretPending] = useState(false);
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selected = items.find((item) => item.provider === selectedProvider) ?? null;
  const savedConfig = selected ? safeConfig(selected.config) : {};
  const configDirty = selected !== null && JSON.stringify(draft) !== JSON.stringify(savedConfig);

  const openEditor = (entry: Entry) => {
    setSelectedProvider(entry.provider);
    setDraft(safeConfig(entry.config));
    setCredentialDirty(false);
    setTab("general");
    setError("");
    setNotice("");
  };
  const closeEditor = () => {
    if (busy || secretPending) return;
    setSelectedProvider(null);
    setDraft({});
    setCredentialDirty(false);
    setError("");
    setNotice("");
  };

  const refresh = async () => {
    const response = await fetch("/api/integrations", { cache: "no-store" });
    if (!response.ok) throw new Error("No se pudieron actualizar las integraciones.");
    const data = await response.json() as { integrations: Entry[] };
    setItems(data.integrations);
    return data.integrations;
  };

  const save = (entry: Entry, enabled: boolean) => {
    setError("");
    setNotice("");
    startTransition(async () => {
      try {
        const response = await fetch("/api/integrations", {
          method: "PATCH",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ provider: entry.provider, enabled, config: draft }),
        });
        const body = await response.json() as { error?: string };
        if (!response.ok) throw new Error(body.error ?? "No se pudo guardar.");
        const updated = await refresh();
        const current = updated.find((item) => item.provider === entry.provider);
        if (current) setDraft(safeConfig(current.config));
        setNotice("Configuración guardada. Esto no establece una conexión externa.");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Error inesperado.");
      }
    });
  };

  const changeTab = (next: Tab) => {
    if (busy || secretPending || tab === next) return;
    if (tab === "credentials" && credentialDirty) {
      setError("Borrá el valor de la credencial antes de cambiar de pestaña, o cerrá el editor y confirmá el descarte.");
      return;
    }
    setError("");
    setNotice("");
    setTab(next);
  };

  return <div className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Integraciones</p>
        <h1 className="text-3xl font-bold text-foreground">Centro de Integraciones</h1>
        <p className="mt-1 text-sm text-muted-foreground">Disponibilidad, configuración y diagnóstico de servicios externos por empresa.</p>
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface p-3 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-emerald-600" /> Las credenciales guardadas no se muestran
      </div>
    </header>

    {items.length === 0 ? <section className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
      <PlugZap className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
      <h2 className="font-semibold text-foreground">Sin integraciones disponibles</h2>
      <p className="mt-2 text-sm text-muted-foreground">Habilitá los módulos correspondientes en la empresa para acceder a sus proveedores.</p>
    </section> : <div className="grid gap-4 lg:grid-cols-2">{items.map((entry) => {
      const Icon = statusIcon[entry.status];
      return <section key={entry.provider} className="flex min-w-0 flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="rounded-xl bg-muted p-2.5"><PlugZap className="h-5 w-5 text-emerald-600 dark:text-emerald-300" /></div>
            <div className="min-w-0"><h2 className="font-semibold text-foreground">{entry.name}</h2><p className="mt-1 text-sm text-muted-foreground">{entry.description}</p></div>
          </div>
          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusColors[entry.status]}`}>
            <Icon className="h-3.5 w-3.5" /> {statusLabels[entry.status]}
          </span>
        </div>
        <div className="mt-4 grid gap-3 rounded-xl border border-border bg-muted/25 p-3 text-xs sm:grid-cols-2">
          <div><p className="text-muted-foreground">Credencial</p><p className="mt-1 flex items-center gap-1.5 font-semibold text-foreground"><KeyRound className="h-3.5 w-3.5" />{entry.hasCredentialReference ? "Configurada" : "Sin configurar"}</p></div>
          <div><p className="text-muted-foreground">Última sincronización</p><p className="mt-1 font-semibold text-foreground">{entry.lastSyncAt ? new Date(entry.lastSyncAt).toLocaleString("es-AR") : "Nunca"}</p></div>
        </div>
        {entry.lastError && <p role="alert" className="mt-3 break-words rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-600 dark:text-red-300">Último error: {entry.lastError}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
          <p className="max-w-xs text-xs text-muted-foreground">{entry.status === "CONNECTED" ? "Conexión confirmada por el proveedor." : "La conexión real requiere un conector externo."}</p>
          <button type="button" onClick={() => openEditor(entry)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
            <Settings2 className="h-4 w-4" /> Administrar
          </button>
        </div>
      </section>;
    })}</div>}

    <p className="text-xs text-muted-foreground"><RefreshCw className="mr-1 inline h-3 w-3" /> Guardar o habilitar una configuración no conecta servicios externos. Solo los conectores reales pueden confirmar el estado Conectada.</p>

    {selected && <Dialog
      open
      title={`Administrar ${selected.name}`}
      description="Configurá el proveedor y administrá sus credenciales sin exponer valores guardados."
      onClose={closeEditor}
      pending={busy || secretPending}
      dirty={configDirty || credentialDirty}
      size="lg"
      footer={tab === "general" && canManage ? <>
        {selected.status !== "DISABLED" && <button type="button" disabled={busy} onClick={() => save(selected, false)} className="rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50">Deshabilitar</button>}
        <button type="button" disabled={busy} onClick={() => save(selected, selected.status !== "DISABLED")} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"><Save className="h-4 w-4" />{busy ? "Guardando..." : selected.status === "DISABLED" ? "Guardar y habilitar" : "Guardar configuración"}</button>
      </> : undefined}
    >
      <div className="mb-5 flex flex-wrap gap-2 border-b border-border pb-3" role="tablist" aria-label="Administrar integración">
        <button type="button" role="tab" aria-selected={tab === "general"} onClick={() => changeTab("general")} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === "general" ? "bg-emerald-700 text-white" : "bg-muted text-foreground hover:bg-muted/70"}`}>Configuración general</button>
        {canManageSecrets && <button type="button" role="tab" aria-selected={tab === "credentials"} onClick={() => changeTab("credentials")} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === "credentials" ? "bg-emerald-700 text-white" : "bg-muted text-foreground hover:bg-muted/70"}`}>Credenciales</button>}
      </div>

      {tab === "general" ? <div role="tabpanel" className="space-y-4">
        <p className="text-xs text-muted-foreground">Estos datos no establecen una conexión. Los conectores externos se implementarán por separado.</p>
        {selected.fields.map((field) => <label key={field.key} className="block text-sm text-foreground">
          {field.kind === "boolean" ? <span className="flex items-center gap-2"><input type="checkbox" disabled={!canManage || busy} checked={draft[field.key] === true} onChange={(event) => setDraft((old) => ({ ...old, [field.key]: event.target.checked }))} />{field.label}</span> : <>
            <span className="mb-1 block text-xs font-medium">{field.label}</span>
            {field.kind === "select" ? <select disabled={!canManage || busy} value={String(draft[field.key] ?? "")} onChange={(event) => setDraft((old) => ({ ...old, [field.key]: event.target.value }))} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-60">
              <option value="">Seleccionar opción</option>
              {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select> : <input type={field.kind === "number" ? "number" : field.kind === "url" ? "url" : "text"} disabled={!canManage || busy} maxLength={field.maxLength} placeholder={field.placeholder} value={String(draft[field.key] ?? "")} onChange={(event) => setDraft((old) => ({ ...old, [field.key]: field.kind === "number" ? (event.target.value === "" ? 0 : Number(event.target.value)) : event.target.value }))} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-60" />}
          </>}
          {field.help && <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{field.help}</span>}
        </label>)}
        {selected.lastError && <p className="text-xs text-red-600 dark:text-red-300" role="alert">Último error: {selected.lastError}</p>}
        {!canManage && <p className="text-xs text-muted-foreground">Solo lectura: necesitás permiso para administrar la configuración.</p>}
      </div> : <div role="tabpanel">
        <SecretControls
          key={selected.provider}
          provider={selected.provider}
          hasCredentialReference={selected.hasCredentialReference}
          canManage={canManageSecrets}
          onDirtyChange={setCredentialDirty}
          onPendingChange={setSecretPending}
          onChanged={async () => {
            await refresh();
          }}
        />
      </div>}
      {error && <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-300">{error}</p>}
      {notice && <p role="status" className="mt-4 text-sm text-emerald-700 dark:text-emerald-300">{notice}</p>}
    </Dialog>}
  </div>;
}
