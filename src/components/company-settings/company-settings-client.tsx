"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ImageUp, Save, ShieldCheck } from "lucide-react";

type Settings = { id: string; slug: string; name: string; legalName: string | null; taxId: string | null; email: string | null; phone: string | null; website: string | null; address: string | null; city: string | null; province: string | null; postalCode: string | null; country: string | null; timeZone: string; logoDocumentId: string | null };
const fields: { key: keyof Settings; label: string; placeholder?: string }[] = [
  {key:"name",label:"Nombre comercial"}, {key:"legalName",label:"Razón social"}, {key:"taxId",label:"CUIT / ID fiscal"},
  {key:"email",label:"Email de contacto"}, {key:"phone",label:"Teléfono"}, {key:"website",label:"Sitio web (https://...)"},
  {key:"address",label:"Dirección"}, {key:"city",label:"Localidad"}, {key:"province",label:"Provincia"}, {key:"postalCode",label:"Código postal"}, {key:"country",label:"País"},
];
export function CompanySettingsClient({ initial, canManage, baseCurrency }: { initial: Settings; canManage: boolean; baseCurrency: string }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving,setSaving] = useState(false);
  const [message,setMessage] = useState("");
  const [logoVersion,setLogoVersion] = useState(0);
  const [logoExists,setLogoExists] = useState(Boolean(initial.logoDocumentId));
  async function save() {
    setSaving(true);setMessage("");
    try {
      const body = Object.fromEntries(
        ([...fields.map((f) => f.key), "timeZone"] as (keyof Settings)[])
          .map((key) => [key, form[key]])
      );
      const response = await fetch("/api/company/settings",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const data = await response.json();if(!response.ok)throw new Error(data.error);
      setForm(data);setMessage("Cambios guardados correctamente.");router.refresh();
    }catch(error){setMessage(error instanceof Error?error.message:"Error al guardar.");}finally{setSaving(false);}
  }
  async function uploadLogo(file:File) {
    setSaving(true);setMessage("");
    try {const data = new FormData();data.set("file",file);const response=await fetch("/api/company/settings/logo",{method:"POST",body:data});const result=await response.json();if(!response.ok)throw new Error(result.error);setLogoExists(true);setLogoVersion(v=>v+1);setMessage("Logo actualizado.");router.refresh();}
    catch(error){setMessage(error instanceof Error?error.message:"Error al subir el logo.");}finally{setSaving(false);}
  }
  async function removeLogo() {
    if(!window.confirm("¿Quitar el logo actual de la empresa?"))return;
    setSaving(true);setMessage("");
    try {const response=await fetch("/api/company/settings/logo",{method:"DELETE"});const data=await response.json();if(!response.ok)throw new Error(data.error);setLogoExists(false);setMessage("Logo eliminado de la configuración vigente.");router.refresh();}
    catch(error){setMessage(error instanceof Error?error.message:"Error al quitar el logo.");}finally{setSaving(false);}
  }
  return <div className="mx-auto max-w-5xl space-y-6 pb-12">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-semibold text-emerald-700">Configuración</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Mi empresa</h1><p className="mt-2 text-sm text-slate-500">Administrá la identidad, el contacto y la imagen de la empresa activa.</p></div><span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"><ShieldCheck size={15}/>{canManage?"Edición autorizada":"Solo lectura"}</span></div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5 flex items-center gap-2"><Building2 className="text-emerald-700" size={20}/><h2 className="text-lg font-semibold text-slate-900">Identidad y contacto</h2></div><div className="grid grid-cols-1 gap-4 md:grid-cols-2">{fields.map(({key,label})=><label key={key} className="space-y-1.5 text-sm font-medium text-slate-700"><span>{label}</span><input type={key==="email"?"email":"text"} disabled={!canManage||saving} value={form[key]??""} onChange={event=>setForm(v=>({...v,[key]:event.target.value}))} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 disabled:bg-slate-50 disabled:text-slate-500"/></label>)}</div>
    <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-2"><label className="space-y-1.5 text-sm font-medium text-slate-700"><span>Zona horaria</span><select disabled={!canManage||saving} value={form.timeZone} onChange={e=>setForm(v=>({...v,timeZone:e.target.value}))} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm disabled:bg-slate-50"><option value="America/Argentina/Buenos_Aires">Argentina / Buenos Aires</option><option value="America/Montevideo">Uruguay / Montevideo</option><option value="America/Santiago">Chile / Santiago</option><option value="America/Sao_Paulo">Brasil / São Paulo</option><option value="America/Bogota">Colombia / Bogotá</option><option value="America/Mexico_City">México / Ciudad de México</option><option value="UTC">UTC</option></select></label><div className="space-y-1.5 text-sm text-slate-700"><span className="font-medium">Moneda base</span><div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">{baseCurrency}</div><p className="text-xs text-slate-500">Gestioná la moneda base desde el módulo Monedas para preservar el historial financiero.</p></div></div>
    <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-600">ID técnico: <code>{form.id}</code><br/>Slug estable: <code>{form.slug}</code>. No se modifican al actualizar la empresa.</div></section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-slate-900"><ImageUp size={20} className="text-emerald-700"/>Identidad visual</h2><div className="flex flex-wrap items-center gap-5"><div className="flex h-28 w-36 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">{logoExists?<img key={logoVersion} src={`/api/company/settings/logo?v=${logoVersion}`} alt="Logo de empresa" className="max-h-full max-w-full object-contain"/>:<span className="text-xs text-slate-400">Sin logo</span>}</div><div className="space-y-3"><p className="text-sm text-slate-600">PNG, JPG o WebP, hasta 2 MB. Almacenamiento privado.</p>{canManage?<div className="flex flex-wrap gap-2"><label className="cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">{saving?"Procesando...":"Subir / reemplazar"}<input type="file" className="hidden" accept="image/png,image/jpeg,image/webp" disabled={saving} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadLogo(file);e.target.value="";}}/></label>{logoExists?<button type="button" disabled={saving} onClick={removeLogo} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-rose-700">Quitar logo</button>:null}</div>:null}</div></div></section>
    <div className="flex flex-wrap items-center justify-between gap-3">{message?<p role="status" className="text-sm font-medium text-emerald-800">{message}</p>:<p className="text-xs text-slate-500">Los cambios importantes quedan auditados.</p>}{canManage?<button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Save size={17}/>{saving?"Guardando...":"Guardar cambios"}</button>:null}</div>
  </div>;
}
