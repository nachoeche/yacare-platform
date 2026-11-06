"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Activity, ArrowLeft, Building2, Check, Database, Search, ShieldCheck, Users } from "lucide-react";

type CompanyDetail = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  tenantConnection: null | {
    mode: string;
    status: string;
    migrationStatus: string;
    schemaVersion: string;
    lastHealthCheckAt: string | null;
    lastHealthCheckOk: boolean | null;
  };
  subscription: null | { planKey: string; status: string };
  modules: { key: string; enabled: boolean; configVersion: number }[];
  users: { id: string; role: string; status: string; user: { id: string; name: string; email: string } }[];
};

type ModuleDefinition = { key: string; name: string; description: string; configVersion: number };
type AuditEntry = { id: string; action: string; entityType: string; entityId: string | null; createdAt: string };
type Tab = "summary" | "modules" | "subscription" | "infrastructure" | "audit";
type ModuleFilter = "ALL" | "ENABLED" | "DISABLED";

type PendingToggle = { key: string; name: string; nextEnabled: boolean } | null;

const MODULE_GROUPS: { name: string; keys: string[] }[] = [
  { name: "Comercial", keys: ["clients", "catalog", "packs", "pricing", "quotes"] },
  { name: "Operaciones", keys: ["operations", "agenda", "resources", "inventory", "subrentals", "logistics", "delivery_notes", "returns"] },
  { name: "Personas y proveedores", keys: ["employees", "carriers", "suppliers", "purchasing"] },
  { name: "Administración y finanzas", keys: ["expenses", "accounts_payable", "payments", "invoicing", "current_accounts", "currencies"] },
  { name: "Analítica", keys: ["profitability", "reporting"] },
];

export function PlatformCompanyAdminClient({ initialCompany, initialAudit, moduleCatalog }: { initialCompany: CompanyDetail; initialAudit: AuditEntry[]; moduleCatalog: ModuleDefinition[] }) {
  const [company, setCompany] = useState(initialCompany);
  const [audit, setAudit] = useState(initialAudit);
  const [tab, setTab] = useState<Tab>("modules");
  const [moduleSearch, setModuleSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState<ModuleFilter>("ALL");
  const [groupFilter, setGroupFilter] = useState("ALL");
  const [pendingToggle, setPendingToggle] = useState<PendingToggle>(null);
  const [busyModule, setBusyModule] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const enabledMap = useMemo(() => new Map(company.modules.map((item) => [item.key, item.enabled])), [company.modules]);
  const enabledCount = company.modules.filter((item) => item.enabled).length;
  const owner = company.users.find((membership) => membership.role === "OWNER" && membership.status === "ACTIVE");

  const groupedModules = useMemo(() => {
    const term = moduleSearch.trim().toLowerCase();
    return MODULE_GROUPS.map((group) => ({
      ...group,
      modules: moduleCatalog.filter((definition) => group.keys.includes(definition.key)).filter((definition) => {
        const enabled = enabledMap.get(definition.key) === true;
        if (moduleFilter === "ENABLED" && !enabled) return false;
        if (moduleFilter === "DISABLED" && enabled) return false;
        if (groupFilter !== "ALL" && group.name !== groupFilter) return false;
        if (term && !`${definition.name} ${definition.key} ${definition.description}`.toLowerCase().includes(term)) return false;
        return true;
      }),
    })).filter((group) => group.modules.length > 0);
  }, [moduleCatalog, enabledMap, moduleSearch, moduleFilter, groupFilter]);

  async function refreshCompany() {
    const [companyResponse, auditResponse] = await Promise.all([
      fetch(`/api/platform/companies/${company.id}`, { cache: "no-store" }),
      fetch(`/api/platform/audit?take=100`, { cache: "no-store" }),
    ]);
    const companyData = await companyResponse.json();
    const auditData = await auditResponse.json();
    if (companyResponse.ok) {
      setCompany((current) => ({
        ...current,
        tenantConnection: companyData.company.tenantConnection,
        subscription: companyData.company.subscription,
        modules: (companyData.company.modules ?? []).map((item: any) => ({ key: item.key, enabled: item.enabled, configVersion: item.configVersion })),
        users: (companyData.company.users ?? []).map((membership: any) => ({ id: membership.id, role: membership.role, status: membership.status, user: membership.user })),
      }));
    }
    if (auditResponse.ok) setAudit((auditData.audit ?? []).filter((entry: any) => entry.companyId === company.id));
  }

  async function applyModuleToggle() {
    if (!pendingToggle) return;
    const target = pendingToggle;
    setBusyModule(target.key);
    setMessage(null);
    try {
      const definition = moduleCatalog.find((item) => item.key === target.key);
      const response = await fetch(`/api/platform/companies/${company.id}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: target.key, enabled: target.nextEnabled, configVersion: definition?.configVersion ?? 1 }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo actualizar el módulo.");
      setCompany((current) => ({
        ...current,
        modules: current.modules.some((item) => item.key === target.key)
          ? current.modules.map((item) => item.key === target.key ? { ...item, enabled: target.nextEnabled } : item)
          : [...current.modules, { key: target.key, enabled: target.nextEnabled, configVersion: definition?.configVersion ?? 1 }],
      }));
      setMessage(`${target.name} ${target.nextEnabled ? "habilitado" : "deshabilitado"} correctamente.`);
      setPendingToggle(null);
      await refreshCompany();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar el módulo.");
    } finally {
      setBusyModule(null);
    }
  }

  async function healthCheck() {
    setBusyAction(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/platform/companies/${company.id}/health`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Health check fallido.");
      setMessage(data.ok ? "Health check OK." : data.message);
      await refreshCompany();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Health check fallido.");
    } finally {
      setBusyAction(false);
    }
  }

  async function changeStatus() {
    const next = company.tenantConnection?.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    setBusyAction(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/platform/companies/${company.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo cambiar el estado del tenant.");
      setMessage(next === "ACTIVE" ? "Tenant reactivado." : "Tenant suspendido.");
      await refreshCompany();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo cambiar el estado del tenant.");
    } finally {
      setBusyAction(false);
    }
  }

  return <div className="space-y-6">
    <div>
      <Link href="/platform" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft size={16} /> Volver a tenants</Link>
      <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div><p className="text-sm font-medium text-emerald-700">Tenant · {company.slug}</p><h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">{company.name}</h1><p className="mt-2 text-sm text-slate-600">Administración global del tenant desde el Control Plane.</p></div>
        <div className="flex flex-wrap gap-2"><button disabled={busyAction} onClick={healthCheck} className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50"><Activity size={15} className="mr-2 inline" />Health check</button><button disabled={busyAction || !company.tenantConnection} onClick={changeStatus} className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50">{company.tenantConnection?.status === "SUSPENDED" ? "Reactivar tenant" : "Suspender tenant"}</button></div>
      </div>
    </div>

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MiniStat label="Estado" value={company.tenantConnection?.status ?? "SIN REGISTRY"} icon={<Building2 size={17} />} />
      <MiniStat label="Plan" value={company.subscription?.planKey ?? "-"} icon={<ShieldCheck size={17} />} />
      <MiniStat label="Módulos activos" value={`${enabledCount} / ${moduleCatalog.length}`} icon={<Check size={17} />} />
      <MiniStat label="Usuarios" value={String(company.users.length)} icon={<Users size={17} />} />
    </div>

    {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</div> : null}

    <div className="overflow-x-auto border-b border-neutral-200"><div className="flex min-w-max gap-1">{([
      ["summary", "Resumen"], ["modules", "Módulos"], ["subscription", "Suscripción"], ["infrastructure", "Infraestructura"], ["audit", "Auditoría"],
    ] as const).map(([key, label]) => <button key={key} onClick={() => setTab(key)} className={`border-b-2 px-4 py-3 text-sm font-medium ${tab === key ? "border-emerald-700 text-emerald-800" : "border-transparent text-slate-500 hover:text-slate-900"}`}>{label}</button>)}</div></div>

    {tab === "summary" ? <section className="grid gap-5 lg:grid-cols-2">
      <Card title="Identidad"><Definition label="Empresa" value={company.name} /><Definition label="Slug" value={company.slug} /><Definition label="Creada" value={new Date(company.createdAt).toLocaleString()} /><Definition label="OWNER" value={owner ? `${owner.user.name} · ${owner.user.email}` : "Sin OWNER activo"} /></Card>
      <Card title="Estado operativo"><Definition label="Tenant" value={company.tenantConnection?.status ?? "-"} /><Definition label="Plan" value={company.subscription?.planKey ?? "-"} /><Definition label="Módulos" value={`${enabledCount} de ${moduleCatalog.length} habilitados`} /><Definition label="Health" value={company.tenantConnection?.lastHealthCheckOk === true ? "OK" : company.tenantConnection?.lastHealthCheckOk === false ? "ERROR" : "Sin check"} /></Card>
    </section> : null}

    {tab === "modules" ? <section className="space-y-4">
      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><h2 className="text-lg font-semibold text-slate-950">Entitlements del tenant</h2><p className="mt-1 text-sm text-slate-500">Deshabilitar un módulo bloquea UI y APIs sin borrar sus datos. Reactivarlo recupera la funcionalidad existente.</p></div><div className="text-sm"><span className="font-semibold text-emerald-700">{enabledCount}</span><span className="text-slate-500"> de {moduleCatalog.length} habilitados</span></div></div>
        <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(260px,1fr)_200px_220px]">
          <label className="relative block"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={moduleSearch} onChange={(event) => setModuleSearch(event.target.value)} placeholder="Buscar módulo..." className="h-10 w-full rounded-xl border border-neutral-200 pl-9 pr-3 text-sm outline-none focus:border-emerald-600" /></label>
          <select value={moduleFilter} onChange={(event) => setModuleFilter(event.target.value as ModuleFilter)} className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm"><option value="ALL">Todos los estados</option><option value="ENABLED">Habilitados</option><option value="DISABLED">Deshabilitados</option></select>
          <select value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)} className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm"><option value="ALL">Todos los grupos</option>{MODULE_GROUPS.map((group) => <option key={group.name} value={group.name}>{group.name}</option>)}</select>
        </div>
      </div>

      {groupedModules.map((group) => <div key={group.name} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-3"><h3 className="text-sm font-semibold text-slate-800">{group.name}</h3></div>
        <div className="divide-y divide-neutral-100">{group.modules.map((definition) => {
          const enabled = enabledMap.get(definition.key) === true;
          return <div key={definition.key} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><p className="font-medium text-slate-900">{definition.name}</p><code className="rounded bg-neutral-100 px-2 py-0.5 text-[11px] text-slate-500">{definition.key}</code></div><p className="mt-1 text-sm text-slate-500">{definition.description}</p></div><button type="button" disabled={busyModule === definition.key} onClick={() => setPendingToggle({ key: definition.key, name: definition.name, nextEnabled: !enabled })} aria-pressed={enabled} className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition disabled:opacity-50 ${enabled ? "bg-emerald-700" : "bg-slate-300"}`}><span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${enabled ? "translate-x-6" : "translate-x-1"}`} /></button></div>;
        })}</div>
      </div>)}
      {!groupedModules.length ? <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-slate-500">No hay módulos que coincidan con los filtros.</div> : null}
    </section> : null}

    {tab === "subscription" ? <Card title="Suscripción"><Definition label="Plan" value={company.subscription?.planKey ?? "-"} /><Definition label="Estado" value={company.subscription?.status ?? "-"} /><p className="mt-4 text-sm text-slate-500">La administración comercial avanzada del plan puede evolucionar sobre esta misma ficha sin mezclarla con los entitlements efectivos.</p></Card> : null}

    {tab === "infrastructure" ? <Card title="Infraestructura"><Definition label="Modo" value={company.tenantConnection?.mode ?? "-"} /><Definition label="Estado" value={company.tenantConnection?.status ?? "-"} /><Definition label="Migración" value={company.tenantConnection?.migrationStatus ?? "-"} /><Definition label="Schema" value={company.tenantConnection?.schemaVersion ?? "-"} /><Definition label="Último health" value={company.tenantConnection?.lastHealthCheckAt ? new Date(company.tenantConnection.lastHealthCheckAt).toLocaleString() : "Sin check"} /><Definition label="Resultado" value={company.tenantConnection?.lastHealthCheckOk === true ? "OK" : company.tenantConnection?.lastHealthCheckOk === false ? "ERROR" : "-"} /></Card> : null}

    {tab === "audit" ? <Card title="Auditoría del tenant"><div className="space-y-2">{audit.length ? audit.map((entry) => <div key={entry.id} className="rounded-xl border border-neutral-100 bg-neutral-50 px-4 py-3"><div className="flex flex-col justify-between gap-1 sm:flex-row"><span className="font-mono text-xs font-semibold text-slate-800">{entry.action}</span><span className="text-xs text-slate-500">{new Date(entry.createdAt).toLocaleString()}</span></div><p className="mt-1 text-xs text-slate-500">{entry.entityType}{entry.entityId ? ` · ${entry.entityId}` : ""}</p></div>) : <p className="text-sm text-slate-500">No hay acciones de plataforma registradas para esta empresa.</p>}</div></Card> : null}

    {pendingToggle ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setPendingToggle(null); }}><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h2 className="text-xl font-semibold text-slate-950">{pendingToggle.nextEnabled ? "Habilitar" : "Deshabilitar"} {pendingToggle.name}</h2><p className="mt-3 text-sm leading-6 text-slate-600">{pendingToggle.nextEnabled ? "Se restaurará el acceso al módulo y a sus datos existentes para este tenant." : "El módulo dejará de estar disponible en la navegación y sus APIs quedarán bloqueadas para este tenant."}</p><div className="mt-3 rounded-xl bg-neutral-50 px-4 py-3 text-sm text-slate-600"><strong>Los datos existentes no se eliminan.</strong></div><div className="mt-6 flex justify-end gap-2"><button onClick={() => setPendingToggle(null)} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm">Cancelar</button><button onClick={applyModuleToggle} disabled={busyModule === pendingToggle.key} className="rounded-xl bg-[#063b30] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busyModule === pendingToggle.key ? "Aplicando..." : pendingToggle.nextEnabled ? "Habilitar" : "Deshabilitar"}</button></div></div></div> : null}
  </div>;
}

function MiniStat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) { return <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><span className="text-emerald-700">{icon}</span></div><p className="mt-2 text-lg font-semibold text-slate-900">{value}</p></div>; }
function Card({ title, children }: { title: string; children: React.ReactNode }) { return <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm"><h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-950"><Database size={17} className="text-emerald-700" />{title}</h2>{children}</section>; }
function Definition({ label, value }: { label: string; value: string }) { return <div className="flex items-start justify-between gap-6 border-b border-neutral-100 py-3 last:border-0"><span className="text-sm text-slate-500">{label}</span><span className="text-right text-sm font-medium text-slate-900">{value}</span></div>; }
