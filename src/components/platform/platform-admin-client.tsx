"use client";

import Link from "next/link";
import type { FormEvent, ReactNode } from "react";
import { useMemo, useState } from "react";
import { Building2, CirclePause, CirclePlay, Plus, RefreshCw, Search, ShieldCheck, Users } from "lucide-react";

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

type PlatformModuleDefinition = { key: string; name: string; description: string; configVersion: number };

type AuditEntry = {
  id: string;
  action: string;
  companyId: string | null;
  userId: string | null;
  entityType: string;
  entityId: string | null;
  createdAt: string;
};

type HealthFilter = "ALL" | "OK" | "ERROR" | "UNCHECKED";

export function PlatformAdminClient({ initialCompanies, initialAudit, moduleCatalog }: { initialCompanies: PlatformCompany[]; initialAudit: AuditEntry[]; moduleCatalog: PlatformModuleDefinition[] }) {
  const [companies, setCompanies] = useState(initialCompanies);
  const [audit, setAudit] = useState(initialAudit);
  const [createOpen, setCreateOpen] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [planKey, setPlanKey] = useState("starter");
  const [initialModules, setInitialModules] = useState("clients,catalog,quotes,operations");
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [planFilter, setPlanFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [healthFilter, setHealthFilter] = useState<HealthFilter>("ALL");

  const stats = useMemo(() => ({
    total: companies.length,
    active: companies.filter((company) => company.tenantConnection?.status === "ACTIVE").length,
    suspended: companies.filter((company) => company.tenantConnection?.status === "SUSPENDED").length,
    users: companies.reduce((sum, company) => sum + company.userCount, 0),
  }), [companies]);

  const plans = useMemo(() => [...new Set(companies.map((company) => company.subscription?.planKey).filter(Boolean) as string[])].sort(), [companies]);
  const modes = useMemo(() => [...new Set(companies.map((company) => company.tenantConnection?.mode).filter(Boolean) as string[])].sort(), [companies]);

  const filteredCompanies = useMemo(() => {
    const term = search.trim().toLowerCase();
    return companies.filter((company) => {
      const ownerText = company.owners.map((owner) => `${owner.name} ${owner.email}`).join(" ").toLowerCase();
      if (term && !`${company.name} ${company.slug} ${ownerText}`.toLowerCase().includes(term)) return false;
      if (statusFilter !== "ALL" && company.tenantConnection?.status !== statusFilter) return false;
      if (planFilter !== "ALL" && company.subscription?.planKey !== planFilter) return false;
      if (modeFilter !== "ALL" && company.tenantConnection?.mode !== modeFilter) return false;
      if (healthFilter === "OK" && company.tenantConnection?.lastHealthCheckOk !== true) return false;
      if (healthFilter === "ERROR" && company.tenantConnection?.lastHealthCheckOk !== false) return false;
      if (healthFilter === "UNCHECKED" && company.tenantConnection?.lastHealthCheckOk !== null) return false;
      return true;
    });
  }, [companies, search, statusFilter, planFilter, modeFilter, healthFilter]);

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

  async function createCompany(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setMessage(null);
    try {
      const response = await fetch("/api/platform/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestKey: crypto.randomUUID(),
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

  function resetFilters() {
    setSearch("");
    setStatusFilter("ALL");
    setPlanFilter("ALL");
    setModeFilter("ALL");
    setHealthFilter("ALL");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-emerald-700">P3 · Control Plane</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Administración de plataforma</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600">Gestión global de tenants, provisioning, entitlements e infraestructura.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#063b30] px-4 text-sm font-semibold text-white hover:bg-[#0a5142]">
          <Plus size={17} /> Nueva empresa
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Empresas" value={stats.total} icon={<Building2 size={18} />} onClick={() => setStatusFilter("ALL")} active={statusFilter === "ALL"} />
        <Stat label="Tenants activos" value={stats.active} icon={<CirclePlay size={18} />} onClick={() => setStatusFilter("ACTIVE")} active={statusFilter === "ACTIVE"} />
        <Stat label="Suspendidos" value={stats.suspended} icon={<CirclePause size={18} />} onClick={() => setStatusFilter("SUSPENDED")} active={statusFilter === "SUSPENDED"} />
        <Stat label="Membresías" value={stats.users} icon={<Users size={18} />} />
      </div>

      {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</div> : null}

      <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 xl:grid-cols-[minmax(260px,1fr)_repeat(4,minmax(150px,auto))_auto]">
          <label className="relative block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar empresa, slug u OWNER..." className="h-10 w-full rounded-xl border border-neutral-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-emerald-600" />
          </label>
          <FilterSelect value={statusFilter} onChange={setStatusFilter} options={["ACTIVE", "SUSPENDED", "PROVISIONING", "ERROR", "ARCHIVED"]} label="Estado" />
          <FilterSelect value={planFilter} onChange={setPlanFilter} options={plans} label="Plan" />
          <FilterSelect value={modeFilter} onChange={setModeFilter} options={modes} label="Modo" />
          <select value={healthFilter} onChange={(event) => setHealthFilter(event.target.value as HealthFilter)} className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-emerald-600">
            <option value="ALL">Salud · Todos</option><option value="OK">Salud · OK</option><option value="ERROR">Salud · Error</option><option value="UNCHECKED">Salud · Sin check</option>
          </select>
          <button onClick={resetFilters} className="h-10 rounded-xl border border-neutral-200 px-3 text-sm font-medium text-slate-600 hover:bg-neutral-50">Limpiar</button>
        </div>
        <p className="mt-3 text-xs text-slate-500">Mostrando {filteredCompanies.length} de {companies.length} tenants.</p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div><h2 className="font-semibold text-slate-900">Tenants</h2><p className="text-xs text-slate-500">Buscá y administrá cada compañía desde su ficha de Control Plane.</p></div>
          <button onClick={refresh} className="rounded-lg p-2 text-slate-500 hover:bg-neutral-100" aria-label="Actualizar"><RefreshCw size={17} /></button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Empresa</th><th className="px-5 py-3">Estado</th><th className="px-5 py-3">Plan</th><th className="px-5 py-3">OWNER</th><th className="px-5 py-3">DB</th><th className="px-5 py-3">Módulos</th><th className="px-5 py-3">Salud</th><th className="px-5 py-3 text-right">Acciones</th></tr></thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredCompanies.map((company) => <tr key={company.id} className="hover:bg-neutral-50/60">
                <td className="px-5 py-4"><p className="font-medium text-slate-900">{company.name}</p><p className="text-xs text-slate-500">{company.slug} · {company.userCount} usuarios</p></td>
                <td className="px-5 py-4"><Badge>{company.tenantConnection?.status ?? "SIN REGISTRY"}</Badge></td>
                <td className="px-5 py-4"><p className="font-medium">{company.subscription?.planKey ?? "-"}</p><p className="text-xs text-slate-500">{company.subscription?.status ?? "-"}</p></td>
                <td className="px-5 py-4">{company.owners[0] ? <><p className="font-medium">{company.owners[0].name}</p><p className="text-xs text-slate-500">{company.owners[0].email}</p></> : <span className="text-amber-700">Sin OWNER activo</span>}</td>
                <td className="px-5 py-4"><p>{company.tenantConnection?.mode ?? "-"}</p><p className="text-xs text-slate-500">{company.tenantConnection?.schemaVersion ?? "-"}</p></td>
                <td className="px-5 py-4"><span className="font-semibold text-slate-800">{company.modules.filter((item) => item.enabled).length}</span><span className="text-slate-400"> / {moduleCatalog.length}</span></td>
                <td className="px-5 py-4">{company.tenantConnection?.lastHealthCheckOk === true ? <span className="text-emerald-700">OK</span> : company.tenantConnection?.lastHealthCheckOk === false ? <span className="text-red-700">ERROR</span> : <span className="text-slate-400">Sin check</span>}</td>
                <td className="px-5 py-4 text-right"><Link href={`/platform/companies/${company.id}`} className="inline-flex rounded-lg bg-[#063b30] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0a5142]">Administrar</Link></td>
              </tr>)}
              {!filteredCompanies.length ? <tr><td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">No hay tenants que coincidan con los filtros.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-emerald-700" /><h2 className="font-semibold">Auditoría reciente de plataforma</h2></div>
        <div className="mt-4 grid gap-2 lg:grid-cols-2">
          {audit.length ? audit.slice(0, 8).map((entry) => <div key={entry.id} className="rounded-xl border border-neutral-100 bg-neutral-50 px-4 py-3"><div className="flex justify-between gap-4"><span className="font-mono text-xs font-semibold text-slate-800">{entry.action}</span><span className="text-xs text-slate-500">{new Date(entry.createdAt).toLocaleString()}</span></div><p className="mt-1 text-xs text-slate-500">{entry.entityType}{entry.entityId ? ` · ${entry.entityId}` : ""}</p></div>) : <p className="text-sm text-slate-500">Todavía no hay acciones de plataforma registradas.</p>}
        </div>
      </section>

      {createOpen ? <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}>
        <form onSubmit={createCompany} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="text-xl font-semibold">Nueva empresa</h2>
          <p className="mt-1 text-sm text-slate-500">Crea Company, TenantConnection, Subscription, RBAC base y primer OWNER.</p>
          <label className="mt-5 block text-sm font-medium">Nombre</label><input value={companyName} onChange={(event) => setCompanyName(event.target.value)} required className="mt-1 h-10 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-emerald-600" />
          <label className="mt-4 block text-sm font-medium">Email del primer OWNER</label><input type="email" value={ownerEmail} onChange={(event) => setOwnerEmail(event.target.value)} required className="mt-1 h-10 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-emerald-600" />
          <label className="mt-4 block text-sm font-medium">Plan</label><input value={planKey} onChange={(event) => setPlanKey(event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-emerald-600" />
          <label className="mt-4 block text-sm font-medium">Módulos iniciales</label><input value={initialModules} onChange={(event) => setInitialModules(event.target.value)} placeholder="clients,catalog,quotes,operations" className="mt-1 h-10 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-emerald-600" />
          <p className="mt-1 text-xs text-slate-500">Separados por coma. Sólo se aceptan claves del catálogo estable.</p>
          <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm">Cancelar</button><button disabled={creating} className="rounded-xl bg-[#063b30] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{creating ? "Creando..." : "Crear empresa"}</button></div>
        </form>
      </div> : null}
    </div>
  );
}

function FilterSelect({ value, onChange, options, label }: { value: string; onChange: (value: string) => void; options: string[]; label: string }) {
  return <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-emerald-600"><option value="ALL">{label} · Todos</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select>;
}

function Stat({ label, value, icon, onClick, active }: { label: string; value: number; icon: ReactNode; onClick?: () => void; active?: boolean }) {
  const className = `rounded-2xl border bg-white p-5 text-left shadow-sm transition ${active ? "border-emerald-300 ring-1 ring-emerald-100" : "border-neutral-200"} ${onClick ? "cursor-pointer hover:border-emerald-300" : ""}`;
  const content = <><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{label}</p><span className="text-emerald-700">{icon}</span></div><p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p></>;
  return onClick ? <button type="button" onClick={onClick} className={className}>{content}</button> : <div className={className}>{content}</div>;
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{children}</span>;
}
