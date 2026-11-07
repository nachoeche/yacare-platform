"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserRound, ShieldCheck, Save, Camera } from "lucide-react";
import { applyThemePreference, isThemePreference } from "@/components/theme/theme-controller";

type Preferences = { locale: string; dateFormat: string; timeZone: string; theme: string };
type Profile = { id: string; name: string; firstName: string; lastName: string; email: string; emailVerified: boolean; hasAvatar: boolean; preferences: Preferences };
const fieldClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 disabled:bg-slate-50";
export function UserProfileClient({ initial }: { initial: Profile }) {
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [avatarVersion, setAvatarVersion] = useState(0);
  async function save() {
    setSaving(true); setMessage("");
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ firstName: profile.firstName, lastName: profile.lastName, preferences: profile.preferences }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo guardar el perfil.");
      setProfile(data);
      if (isThemePreference(data.preferences?.theme)) applyThemePreference(data.preferences.theme);
      setMessage("Perfil guardado correctamente."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Error al guardar."); }
    finally { setSaving(false); }
  }
  async function upload(file: File) {
    setSaving(true); setMessage("");
    try {
      const data = new FormData(); data.set("file",file);
      const res = await fetch("/api/profile/avatar", { method: "POST", body: data });
      const result = await res.json(); if (!res.ok) throw new Error(result.error || "Error al subir avatar.");
      setProfile(p => ({...p, hasAvatar: true})); setAvatarVersion(v=>v+1); setMessage("Avatar actualizado."); router.refresh();
    } catch(error) { setMessage(error instanceof Error ? error.message : "Error al subir avatar."); }
    finally { setSaving(false); }
  }
  async function removeAvatar() {
    setSaving(true); setMessage("");
    try { const res = await fetch("/api/profile/avatar", { method: "DELETE" }); const result = await res.json(); if (!res.ok) throw new Error(result.error); setProfile(p=>({...p,hasAvatar:false})); setMessage("Avatar eliminado."); router.refresh(); }
    catch(error) { setMessage(error instanceof Error ? error.message : "Error al eliminar avatar."); }
    finally { setSaving(false); }
  }
  function setPreference(key: keyof Preferences,value:string) { setProfile(p => ({...p,preferences:{...p.preferences,[key]:value}})); }
  return <div className="mx-auto max-w-4xl space-y-6 pb-12">
    <div><p className="text-sm font-semibold text-emerald-700">Cuenta personal</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Mi perfil</h1><p className="mt-2 text-sm text-slate-500">Tus datos personales y preferencias son independientes de los permisos de las empresas.</p></div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-5 flex items-center gap-2 text-lg font-semibold text-slate-900"><UserRound size={20} className="text-emerald-700"/>Información personal</h2>
      <div className="mb-5 flex flex-wrap items-center gap-5"><div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-emerald-700 text-2xl font-bold text-white">{profile.hasAvatar ? <img key={avatarVersion} src={`/api/profile/avatar?v=${avatarVersion}`} alt="Mi avatar" className="h-full w-full object-cover"/> : profile.name.split(" ").slice(0,2).map(x=>x[0]).join("").toUpperCase()}</div>
      <div><p className="mb-2 text-sm text-slate-500">PNG, JPG o WebP, máximo 2 MB.</p><div className="flex flex-wrap gap-2"><label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"><Camera size={16}/>Subir avatar<input className="hidden" type="file" accept="image/png,image/jpeg,image/webp" disabled={saving} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value="";}}/></label>{profile.hasAvatar ? <button disabled={saving} onClick={()=>void removeAvatar()} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-rose-700">Quitar avatar</button>:null}</div></div></div>
      <div className="grid gap-4 md:grid-cols-2"><label className="text-sm font-medium text-slate-700">Nombre<input className={fieldClass} value={profile.firstName} disabled={saving} onChange={e=>setProfile(p=>({...p,firstName:e.target.value}))}/></label><label className="text-sm font-medium text-slate-700">Apellido<input className={fieldClass} value={profile.lastName} disabled={saving} onChange={e=>setProfile(p=>({...p,lastName:e.target.value}))}/></label></div>
      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck size={16}/>Correo electrónico</div><div className="mt-2 text-sm text-slate-700">{profile.email}</div><p className="mt-2 text-xs text-slate-500">El cambio de email está deshabilitado hasta contar con un proveedor de correo y una verificación segura. No se permite modificarlo por API.</p></div>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-5 text-lg font-semibold text-slate-900">Preferencias personales</h2><div className="grid gap-4 md:grid-cols-2">
      <label className="text-sm font-medium text-slate-700">Idioma<select className={fieldClass} value={profile.preferences.locale} onChange={e=>setPreference("locale",e.target.value)}><option value="es-AR">Español (Argentina)</option><option value="en-US">English (US)</option><option value="pt-BR">Português (Brasil)</option></select></label>
      <label className="text-sm font-medium text-slate-700">Formato de fecha<select className={fieldClass} value={profile.preferences.dateFormat} onChange={e=>setPreference("dateFormat",e.target.value)}><option value="DD/MM/YYYY">DD/MM/YYYY</option><option value="MM/DD/YYYY">MM/DD/YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option></select></label>
      <label className="text-sm font-medium text-slate-700">Zona horaria<select className={fieldClass} value={profile.preferences.timeZone} onChange={e=>setPreference("timeZone",e.target.value)}><option value="America/Argentina/Buenos_Aires">Argentina / Buenos Aires</option><option value="America/Montevideo">Uruguay / Montevideo</option><option value="America/Santiago">Chile / Santiago</option><option value="America/Sao_Paulo">Brasil / São Paulo</option><option value="America/Bogota">Colombia / Bogotá</option><option value="America/Mexico_City">México / Ciudad de México</option><option value="UTC">UTC</option></select></label>
      <label className="text-sm font-medium text-slate-700">Tema preferido<select className={fieldClass} value={profile.preferences.theme} onChange={e=>setPreference("theme",e.target.value)}><option value="system">Sistema</option><option value="light">Claro</option><option value="dark">Oscuro</option></select></label>
    </div><p className="mt-4 text-xs text-slate-500">El tema se aplica al guardar. Las demás preferencias pueden requerir integración específica por módulo.</p></section>
    <div className="flex flex-wrap items-center justify-between gap-3">{message ? <p role="status" className="text-sm text-emerald-800">{message}</p>:<span/>}<button onClick={()=>void save()} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Save size={17}/>{saving?"Guardando...":"Guardar cambios"}</button></div>
  </div>;
}
