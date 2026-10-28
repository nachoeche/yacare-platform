"use client";

import { BriefcaseBusiness, FileText, Link2, Pencil, Plus, Search, Trash2, UserRound, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type ResourceOption = { id: string; name: string; type: string | null };
type EmployeeDocumentView = { id: string; name: string; type: string | null; fileName: string | null; fileUrl: string | null; expiresAt: string | null; notes: string | null };
type EmployeeView = {
  id: string; name: string; documentType: string | null; documentNumber: string | null; position: string | null;
  hireDate: string | null; terminationDate: string | null; employmentType: "EMPLOYEE" | "CONTRACTOR" | "TEMPORARY" | "OTHER";
  bankName: string | null; bankAccountType: string | null; bankAccountNumber: string | null; bankCbu: string | null; bankAlias: string | null;
  cost: string | null; status: "ACTIVE" | "INACTIVE" | "TERMINATED"; notes: string | null;
  resource: ResourceOption | null; documents: EmployeeDocumentView[]; responsibleOperationsCount: number;
};

type Props = { companyName: string; employees: EmployeeView[]; resources: ResourceOption[] };

const inputClass = "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
const labelClass = "space-y-1.5 text-sm font-medium text-slate-700";

function dateInput(value: string | null) { return value ? value.slice(0, 10) : ""; }
function employmentLabel(value: EmployeeView["employmentType"]) {
  return { EMPLOYEE: "Relación de dependencia", CONTRACTOR: "Contratista", TEMPORARY: "Temporal", OTHER: "Otra" }[value];
}
function statusLabel(value: EmployeeView["status"]) {
  return { ACTIVE: "Activo", INACTIVE: "Inactivo", TERMINATED: "Egresado" }[value];
}

export function EmployeesPageClient({ companyName, employees, resources }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<EmployeeView | null>(null);
  const [creating, setCreating] = useState(false);
  const [documentsEmployee, setDocumentsEmployee] = useState<EmployeeView | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((employee) => [employee.name, employee.documentNumber, employee.position, employee.resource?.name, employmentLabel(employee.employmentType), statusLabel(employee.status)]
      .some((value) => value?.toLowerCase().includes(q)));
  }, [employees, search]);

  async function removeEmployee(employee: EmployeeView) {
    if (!confirm(`¿Eliminar definitivamente a ${employee.name}?`)) return;
    const response = await fetch(`/api/employees/${employee.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error ?? "No se pudo eliminar el empleado."); return; }
    router.refresh();
  }

  return <div className="mx-auto max-w-[1500px] space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="text-3xl font-semibold tracking-tight text-slate-950">Empleados</h1><p className="mt-1 text-sm text-slate-500">Legajos y gestión operativa de personas de {companyName}.</p></div>
      <button onClick={() => setCreating(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"><Plus className="h-4 w-4" />Nuevo empleado</button>
    </div>

    {message ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{message}</div> : null}

    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5"><div className="relative max-w-md"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nombre, documento, puesto o recurso..." className={`${inputClass} pl-9`} /></div></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Empleado</th><th className="px-5 py-3">Puesto</th><th className="px-5 py-3">Contratación</th><th className="px-5 py-3">Recurso</th><th className="px-5 py-3">Costo</th><th className="px-5 py-3">Estado</th><th className="px-5 py-3">Documentación</th><th className="px-5 py-3 text-right">Acciones</th></tr></thead>
      <tbody className="divide-y divide-slate-100">{filtered.map((employee) => <tr key={employee.id} className="hover:bg-slate-50/70">
        <td className="px-5 py-4"><div className="font-medium text-slate-900">{employee.name}</div><div className="mt-1 text-xs text-slate-500">{[employee.documentType, employee.documentNumber].filter(Boolean).join(" ") || "Sin documento cargado"}</div></td>
        <td className="px-5 py-4 text-slate-700">{employee.position ?? "-"}</td>
        <td className="px-5 py-4 text-slate-700">{employmentLabel(employee.employmentType)}</td>
        <td className="px-5 py-4">{employee.resource ? <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"><Link2 className="h-3 w-3"/>{employee.resource.name}</span> : <span className="text-slate-400">Sin vínculo</span>}</td>
        <td className="px-5 py-4 text-slate-700">{employee.cost ? `$ ${Number(employee.cost).toLocaleString("es-AR")}` : "-"}</td>
        <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${employee.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : employee.status === "TERMINATED" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>{statusLabel(employee.status)}</span></td>
        <td className="px-5 py-4"><button onClick={() => setDocumentsEmployee(employee)} className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-800"><FileText className="h-4 w-4"/>{employee.documents.length}</button></td>
        <td className="px-5 py-4"><div className="flex justify-end gap-2"><button title="Editar" onClick={() => setEditing(employee)} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"><Pencil className="h-4 w-4"/></button><button title="Eliminar" onClick={() => void removeEmployee(employee)} className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4"/></button></div></td>
      </tr>)}{filtered.length === 0 ? <tr><td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">No hay empleados para mostrar.</td></tr> : null}</tbody></table></div>
    </div>

    {(creating || editing) ? <EmployeeDialog employee={editing} resources={resources} onClose={() => { setCreating(false); setEditing(null); }} onSaved={() => { setCreating(false); setEditing(null); router.refresh(); }} /> : null}
    {documentsEmployee ? <DocumentsDialog employee={documentsEmployee} onClose={() => setDocumentsEmployee(null)} onChanged={() => { setDocumentsEmployee(null); router.refresh(); }} /> : null}
  </div>;
}

function EmployeeDialog({ employee, resources, onClose, onSaved }: { employee: EmployeeView | null; resources: ResourceOption[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: employee?.name ?? "", documentType: employee?.documentType ?? "DNI", documentNumber: employee?.documentNumber ?? "", position: employee?.position ?? "",
    hireDate: dateInput(employee?.hireDate ?? null), terminationDate: dateInput(employee?.terminationDate ?? null), employmentType: employee?.employmentType ?? "EMPLOYEE",
    bankName: employee?.bankName ?? "", bankAccountType: employee?.bankAccountType ?? "", bankAccountNumber: employee?.bankAccountNumber ?? "", bankCbu: employee?.bankCbu ?? "", bankAlias: employee?.bankAlias ?? "",
    cost: employee?.cost ?? "", status: employee?.status ?? "ACTIVE", resourceId: employee?.resource?.id ?? "", notes: employee?.notes ?? "",
  });
  const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  async function save() {
    setSaving(true); setError(null);
    try {
      const response = await fetch(employee ? `/api/employees/${employee.id}` : "/api/employees", { method: employee ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error ?? "No se pudo guardar el empleado."); onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo guardar el empleado."); } finally { setSaving(false); }
  }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
    <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4"><div><h2 className="text-xl font-semibold text-slate-950">{employee ? "Editar empleado" : "Nuevo empleado"}</h2><p className="text-sm text-slate-500">Legajo operativo. No incluye liquidación de sueldos.</p></div><button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5"/></button></div>
    <div className="grid gap-5 p-6 md:grid-cols-2">
      <label className={labelClass}>Nombre<input className={inputClass} value={form.name} onChange={(e)=>set("name",e.target.value)} /></label>
      <label className={labelClass}>Puesto<input className={inputClass} value={form.position} onChange={(e)=>set("position",e.target.value)} /></label>
      <label className={labelClass}>Tipo documento<input className={inputClass} value={form.documentType} onChange={(e)=>set("documentType",e.target.value)} /></label>
      <label className={labelClass}>Documento<input className={inputClass} value={form.documentNumber} onChange={(e)=>set("documentNumber",e.target.value)} /></label>
      <label className={labelClass}>Fecha ingreso<input type="date" className={inputClass} value={form.hireDate} onChange={(e)=>set("hireDate",e.target.value)} /></label>
      <label className={labelClass}>Fecha egreso<input type="date" className={inputClass} value={form.terminationDate} onChange={(e)=>set("terminationDate",e.target.value)} /></label>
      <label className={labelClass}>Forma de contratación<select className={inputClass} value={form.employmentType} onChange={(e)=>set("employmentType",e.target.value)}><option value="EMPLOYEE">Relación de dependencia</option><option value="CONTRACTOR">Contratista</option><option value="TEMPORARY">Temporal</option><option value="OTHER">Otra</option></select></label>
      <label className={labelClass}>Estado<select className={inputClass} value={form.status} onChange={(e)=>set("status",e.target.value)}><option value="ACTIVE">Activo</option><option value="INACTIVE">Inactivo</option><option value="TERMINATED">Egresado</option></select></label>
      <label className={labelClass}>Costo<input type="number" min="0" step="0.01" className={inputClass} value={form.cost} onChange={(e)=>set("cost",e.target.value)} /></label>
      <label className={labelClass}>Resource vinculado (opcional)<select className={inputClass} value={form.resourceId} onChange={(e)=>set("resourceId",e.target.value)}><option value="">Sin vínculo</option>{resources.map((r)=><option key={r.id} value={r.id}>{r.name}{r.type ? ` · ${r.type}` : ""}</option>)}</select></label>
      <div className="md:col-span-2 mt-2 flex items-center gap-2 border-t border-slate-100 pt-5"><BriefcaseBusiness className="h-5 w-5 text-slate-400"/><h3 className="font-semibold text-slate-900">Datos bancarios</h3></div>
      <label className={labelClass}>Banco<input className={inputClass} value={form.bankName} onChange={(e)=>set("bankName",e.target.value)} /></label>
      <label className={labelClass}>Tipo de cuenta<input className={inputClass} value={form.bankAccountType} onChange={(e)=>set("bankAccountType",e.target.value)} /></label>
      <label className={labelClass}>Número de cuenta<input className={inputClass} value={form.bankAccountNumber} onChange={(e)=>set("bankAccountNumber",e.target.value)} /></label>
      <label className={labelClass}>CBU / CVU<input className={inputClass} value={form.bankCbu} onChange={(e)=>set("bankCbu",e.target.value)} /></label>
      <label className={labelClass}>Alias<input className={inputClass} value={form.bankAlias} onChange={(e)=>set("bankAlias",e.target.value)} /></label>
      <label className={`${labelClass} md:col-span-2`}>Notas<textarea className="min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" value={form.notes} onChange={(e)=>set("notes",e.target.value)} /></label>
      {error ? <div className="md:col-span-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}
    </div>
    <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4"><button onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">Cancelar</button><button disabled={saving || !form.name.trim()} onClick={() => void save()} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Guardando..." : "Guardar"}</button></div>
  </div></div>;
}

function DocumentsDialog({ employee, onClose, onChanged }: { employee: EmployeeView; onClose: () => void; onChanged: () => void }) {
  const [name, setName] = useState(""); const [type, setType] = useState(""); const [fileUrl, setFileUrl] = useState(""); const [expiresAt, setExpiresAt] = useState(""); const [error, setError] = useState<string | null>(null);
  async function add() { const response = await fetch(`/api/employees/${employee.id}/documents`, { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ name, type, fileUrl, expiresAt }) }); const data=await response.json(); if(!response.ok){setError(data.error??"No se pudo agregar el documento.");return;} onChanged(); }
  async function remove(id:string){ const response=await fetch(`/api/employees/${employee.id}/documents/${id}`,{method:"DELETE"}); if(response.ok) onChanged(); }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><div><h2 className="text-xl font-semibold">Documentación · {employee.name}</h2><p className="text-sm text-slate-500">Metadata y referencia del archivo del legajo.</p></div><button onClick={onClose}><X className="h-5 w-5"/></button></div><div className="space-y-5 p-6">
    <div className="grid gap-3 md:grid-cols-2"><label className={labelClass}>Nombre<input className={inputClass} value={name} onChange={(e)=>setName(e.target.value)} /></label><label className={labelClass}>Tipo<input className={inputClass} value={type} onChange={(e)=>setType(e.target.value)} placeholder="DNI, contrato, apto médico..." /></label><label className={labelClass}>URL / referencia<input className={inputClass} value={fileUrl} onChange={(e)=>setFileUrl(e.target.value)} placeholder="https://..." /></label><label className={labelClass}>Vencimiento<input type="date" className={inputClass} value={expiresAt} onChange={(e)=>setExpiresAt(e.target.value)} /></label></div>
    <button disabled={!name.trim()} onClick={() => void add()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Plus className="h-4 w-4"/>Agregar documento</button>{error ? <p className="text-sm text-rose-600">{error}</p>:null}
    <div className="space-y-2">{employee.documents.map((doc)=><div key={doc.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3"><div><div className="font-medium text-slate-900">{doc.name}</div><div className="text-xs text-slate-500">{doc.type ?? "Sin tipo"}{doc.expiresAt ? ` · vence ${new Date(doc.expiresAt).toLocaleDateString("es-AR")}` : ""}</div>{doc.fileUrl ? <a className="text-xs text-emerald-700 underline" href={doc.fileUrl} target="_blank" rel="noreferrer">Abrir referencia</a> : null}</div><button onClick={()=>void remove(doc.id)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4"/></button></div>)}{employee.documents.length===0?<p className="text-sm text-slate-500">No hay documentación cargada.</p>:null}</div>
  </div></div></div>;
}
