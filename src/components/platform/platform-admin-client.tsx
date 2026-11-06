"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { Activity, Building2, CirclePause, CirclePlay, Plus, RefreshCw, ShieldCheck, Users } from "lucide-react";

export type PlatformCompany = {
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
  modules: { key: string; enabled: boolean }[];
  owners: { id: string; name: string; email: string }[];
  userCount: number;
};

type AuditEntry = {
  id: string;
  action: string;
  companyId: string | null;
  userId: string | null;
  entityType: string;
  entityId: string | null;
  createdAt: string;
};

export function PlatformAdminClient({ initialCompanies, initialAudit }: { initialCompanies: PlatformCompany[]; initialAudit: AuditEntry[] }) {
  const [companies, setCompanies] = useState(initialCompanies);
  const [audit, setAudit] = useState(initialAudit);
  const [createOpen, setCreateOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [planKey, setPlanKey] = useState("starter");
  const [initialModules, setInitialModules] = useState("clients,catalog,quotes,operations");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [modulesCompany, setModulesCompany] = useState<PlatformCompany | null>(null);
  const [moduleKey, setModuleKey] = useState("");
  const [moduleEnabled, setModuleEnabled] = useState(true);

  const stats = useMemo(() => ({
    total: companies.length,
    active: companies.filter((company) => company.tenantConnection?.status === "ACTIVE").length,
    suspended: companies.filter((company) => company.tenantConnection?.status === "SUSPENDED").length,
    users: companies.reduce((sum, company) => sum + company.userCount, 0),
  }), [companies]);

  async function refresh() {
    const [companiesResponse, auditResponse] = await Promise.all([
      fetch("/api/platform/companies", { cache: "no-store" }),
      fetch("/api/platform/audit?take=20", { cache: "no-store" }),
    ]);
    const companiesData = await companiesResponse.json();
    const auditData = await auditResponse.json();
    if (companiesResponse.ok) {
      setCompanies(companiesData.companies.map((company: any) => ({
        ...company,
        createdAt: String(company.createdAt),
        tenantConnection: company.tenantConnection ? {
          ...company.tenantConnection,
          lastHealthCheckAt: company.tenantConnection.lastHealthCheckAt ? String(company.tenantConnection.lastHealthCheckAt) : null,
        } : null,
        owners: (company.users ?? []).map((membership: any) => membership.user),
        userCount: company._count?.users ?? 0,
      })));
    }
    if (auditResponse.ok) setAudit(auditData.audit);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setCreateOpen(false);
      setModulesCompany(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  async function createCompany(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setMessage(null);
    try {
      const requestKey = crypto.randomUUID();
      const response = await fetch("/api/platform/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestKey,
          companyName,
          ownerEmail,
          planKey,
          modules: initialModules.split(",").map((value) => value.trim()).filter(Boolean),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo crear la empresa.");
      setCompanyName("");
      setOwnerEmail("");
      setPlanKey("starter");
      setInitialModules("clients,catalog,quotes,operations");
      setCreateOpen(false);
      setMessage(data.invitationUrl ? `Empresa creada. Invitación OWNER: ${data.invitationUrl}` : "Empresa creada y OWNER asignado.");
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo crear la empresa.");
    } finally {
      setCreating(false);
    }
  }


  async function saveModule(event: FormEvent) {
    event.preventDefault();
    if (!modulesCompany) return;
    setBusyId(modulesCompany.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/platform/companies/${modulesCompany.id}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: moduleKey, enabled: moduleEnabled }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo actualizar el módulo.");
      setModuleKey("");
      await refresh();
      const refreshed = await fetch(`/api/platform/companies/${modulesCompany.id}`, { cache: "no-store" });
      const detail = await refreshed.json();
      if (refreshed.ok) {
        setModulesCompany((current) => current ? {
          ...current,
          modules: (detail.company.modules ?? []).map((item: any) => ({ key: item.key, enabled: item.enabled })),
        } : current);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar el módulo.");
    } finally {
      setBusyId(null);
    }
  }

  async function changeStatus(company: PlatformCompany) {
    const next = company.tenantConnection?.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    setBusyId(company.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/platform/companies/${company.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo cambiar el estado.");
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo cambiar el estado.");
    } finally {
      setBusyId(null);
    }
  }

  async function healthCheck(company: PlatformCompany) {
    setBusyId(company.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/platform/companies/${company.id}/health`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Health check fallido.");
      setMessage(data.ok ? `${company.name}: health check OK.` : `${company.name}: ${data.message}`);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Health check fallido.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-emerald-700">P3 · Control Plane</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Administración de plataforma</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600">Gestión global de tenants. Este contexto no utiliza el RBAC de una empresa y no implica acceso silencioso a sus datos.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#063b30] px-4 text-sm font-semibold text-white hover:bg-[#0a5142]">
          <Plus size={17} /> Nueva empresa
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Empresas" value={stats.total} icon={<Building2 size={18} />} />
        <Stat label="Tenants activos" value={stats.active} icon={<CirclePlay size={18} />} />
        <Stat label="Suspendidos" value={stats.suspended} icon={<CirclePause size={18} />} />
        <Stat label="Membresías" value={stats.users} icon={<Users size={18} />} />
      </div>

      {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</div> : null}

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-slate-900">Tenants</h2>
            <p className="text-xs text-slate-500">Estado, plan, OWNER, infraestructura y salud.</p>
          </div>
          <button onClick={refresh} className="rounded-lg p-2 text-slate-500 hover:bg-neutral-100" aria-label="Actualizar"><RefreshCw size={17} /></button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Empresa</th><th className="px-5 py-3">Estado</th><th className="px-5 py-3">Plan</th><th className="px-5 py-3">OWNER</th><th className="px-5 py-3">DB</th><th className="px-5 py-3">Salud</th><th className="px-5 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {companies.map((company) => {
                const suspended = company.tenantConnection?.status === "SUSPENDED";
                return <tr key={company.id} className="align-top">
                  <td className="px-5 py-4"><p className="font-medium text-slate-900">{company.name}</p><p className="text-xs text-slate-500">{company.slug} · {company.userCount} usuarios</p></td>
                  <td className="px-5 py-4"><Badge>{company.tenantConnection?.status ?? "SIN REGISTRY"}</Badge></td>
                  <td className="px-5 py-4"><p className="font-medium">{company.subscription?.planKey ?? "-"}</p><p className="text-xs text-slate-500">{company.subscription?.status ?? "-"}</p></td>
                  <td className="px-5 py-4">{company.owners[0] ? <><p className="font-medium">{company.owners[0].name}</p><p className="text-xs text-slate-500">{company.owners[0].email}</p></> : <span className="text-amber-700">Invitación pendiente / sin OWNER</span>}</td>
                  <td className="px-5 py-4"><p>{company.tenantConnection?.mode ?? "-"}</p><p className="text-xs text-slate-500">{company.tenantConnection?.schemaVersion ?? "-"}</p></td>
                  <td className="px-5 py-4">{company.tenantConnection?.lastHealthCheckOk === true ? <span className="text-emerald-700">OK</span> : company.tenantConnection?.lastHealthCheckOk === false ? <span className="text-red-700">ERROR</span> : <span className="text-slate-400">Sin check</span>}</td>
                  <td className="px-5 py-4"><div className="flex justify-end gap-2">
                    <button disabled={busyId === company.id} onClick={() => { setModulesCompany(company); setModuleKey(""); }} className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 disabled:opacity-50">Módulos ({company.modules.filter((item) => item.enabled).length})</button>
                    <button disabled={busyId === company.id} onClick={() => healthCheck(company)} className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 disabled:opacity-50"><Activity size={14} className="mr-1 inline" /> Health</button>
                    <button disabled={busyId === company.id || !company.tenantConnection} onClick={() => changeStatus(company)} className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 disabled:opacity-50">{suspended ? "Reactivar" : "Suspender"}</button>
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-emerald-700" /><h2 className="font-semibold">Auditoría de plataforma</h2></div>
          <div className="mt-4 space-y-2">
            {audit.length ? audit.map((entry) => <div key={entry.id} className="rounded-xl border border-neutral-100 bg-neutral-50 px-4 py-3"><div className="flex justify-between gap-4"><span className="font-mono text-xs font-semibold text-slate-800">{entry.action}</span><span className="text-xs text-slate-500">{new Date(entry.createdAt).toLocaleString()}</span></div><p className="mt-1 text-xs text-slate-500">{entry.entityType}{entry.entityId ? ` · ${entry.entityId}` : ""}</p></div>) : <p className="text-sm text-slate-500">Todavía no hay acciones de plataforma registradas.</p>}
          </div>
        </section>
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-semibold text-amber-950">Impersonación</h2>
          <p className="mt-2 text-sm leading-6 text-amber-900">Preparada como decisión arquitectónica, pero deshabilitada en esta etapa. Cuando se implemente deberá exigir motivo, expiración y auditoría explícita. Un Platform Admin no obtiene acceso silencioso a datos del tenant.</p>
        </section>
      </div>


      {modulesCompany ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setModulesCompany(null); }}>
        <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="text-xl font-semibold">Módulos · {modulesCompany.name}</h2>
          <p className="mt-1 text-sm text-slate-500">Configuración básica de capacidades contratadas. El enforcement completo por módulo se profundiza en P3.32.</p>
          <div className="mt-5 space-y-2">
            {modulesCompany.modules.length ? modulesCompany.modules.map((item) => <div key={item.key} className="flex items-center justify-between rounded-xl border border-neutral-200 px-4 py-3"><span className="font-mono text-sm">{item.key}</span><span className={item.enabled ? "text-sm font-semibold text-emerald-700" : "text-sm font-semibold text-slate-400"}>{item.enabled ? "Habilitado" : "Deshabilitado"}</span></div>) : <p className="rounded-xl bg-neutral-50 px-4 py-3 text-sm text-slate-500">Todavía no hay CompanyModule configurados.</p>}
          </div>
          <form onSubmit={saveModule} className="mt-5 rounded-xl bg-neutral-50 p-4">
            <label className="block text-sm font-medium">Clave de módulo</label><input value={moduleKey} onChange={(e) => setModuleKey(e.target.value)} placeholder="ej. carriers" required className="mt-1 h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 outline-none focus:border-emerald-600" />
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={moduleEnabled} onChange={(e) => setModuleEnabled(e.target.checked)} /> Habilitado</label>
            <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setModulesCompany(null)} className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm">Cerrar</button><button disabled={busyId === modulesCompany.id} className="rounded-xl bg-[#063b30] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Guardar módulo</button></div>
          </form>
        </div>
      </div> : null}

      {createOpen ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setCreateOpen(false); }}>
        <form onSubmit={createCompany} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="text-xl font-semibold">Nueva empresa</h2>
          <p className="mt-1 text-sm text-slate-500">Crea Company, TenantConnection, Subscription, RBAC base y primer OWNER.</p>
          <label className="mt-5 block text-sm font-medium">Nombre</label><input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required className="mt-1 h-10 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-emerald-600" />
          <label className="mt-4 block text-sm font-medium">Email del primer OWNER</label><input type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} required className="mt-1 h-10 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-emerald-600" />
          <label className="mt-4 block text-sm font-medium">Plan</label><input value={planKey} onChange={(e) => setPlanKey(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-emerald-600" />
          <label className="mt-4 block text-sm font-medium">Módulos iniciales</label><input value={initialModules} onChange={(e) => setInitialModules(e.target.value)} placeholder="clients,catalog,quotes,operations" className="mt-1 h-10 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-emerald-600" /><p className="mt-1 text-xs text-slate-500">Separados por coma. Se registran como CompanyModule habilitados durante el provisioning.</p>
          <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm">Cancelar</button><button disabled={creating} className="rounded-xl bg-[#063b30] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{creating ? "Creando..." : "Crear empresa"}</button></div>
        </form>
      </div> : null}
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><span className="text-emerald-700">{icon}</span></div><p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p></div>;
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{children}</span>;
}
