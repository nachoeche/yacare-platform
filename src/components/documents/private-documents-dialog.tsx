"use client";

import { Download, FileLock2, Trash2, Upload, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type EntityType = "EMPLOYEE" | "EXPENSE";
type PrivateDocument = { id: string; originalName: string; mimeType: string; size: number; createdAt: string };

function sizeText(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function PrivateDocumentsDialog({ entityType, entityId, title, onClose }: { entityType: EntityType; entityId: string; title: string; onClose: () => void }) {
  const [documents, setDocuments] = useState<PrivateDocument[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = `entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`;
  const load = useCallback(async () => {
    const response = await fetch(`/api/documents?${query}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "No se pudieron consultar los documentos.");
    setDocuments(data.documents);
  }, [query]);

  useEffect(() => { void load().catch((e) => setError(e instanceof Error ? e.message : "No se pudieron consultar los documentos.")); }, [load]);

  async function upload() {
    if (!file) return;
    setBusy(true); setError(null);
    try {
      const formData = new FormData();
      formData.set("entityType", entityType);
      formData.set("entityId", entityId);
      formData.set("file", file);
      const response = await fetch("/api/documents", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo guardar el documento.");
      setFile(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo guardar el documento."); }
    finally { setBusy(false); }
  }

  async function remove(documentId: string) {
    if (!confirm("¿Eliminar este archivo privado?")) return;
    setBusy(true); setError(null);
    try {
      const response = await fetch(`/api/documents/${documentId}?${query}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo eliminar el documento.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo eliminar el documento."); }
    finally { setBusy(false); }
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(e)=>{ if (e.target===e.currentTarget) onClose(); }}>
    <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4"><div><div className="flex items-center gap-2"><FileLock2 className="h-5 w-5 text-emerald-700"/><h2 className="text-xl font-semibold text-slate-950">Documentos privados</h2></div><p className="mt-1 text-sm text-slate-500">{title}. Sin URLs públicas permanentes.</p></div><button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5"/></button></div>
      <div className="space-y-5 p-6">
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4"><input type="file" onChange={(e)=>setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm text-slate-600"/><div className="mt-3 flex items-center justify-between gap-3"><p className="text-xs text-slate-500">Máximo 10 MB. HTML, SVG y ejecutables se bloquean.</p><button disabled={!file||busy} onClick={()=>void upload()} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"><Upload className="h-4 w-4"/>Subir</button></div></div>
        {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}
        <div className="space-y-2">{documents.map((doc)=><div key={doc.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"><div className="min-w-0"><div className="truncate font-medium text-slate-900">{doc.originalName}</div><div className="text-xs text-slate-500">{doc.mimeType} · {sizeText(doc.size)} · {new Date(doc.createdAt).toLocaleString("es-AR")}</div></div><div className="flex shrink-0 gap-1"><a href={`/api/documents/${doc.id}/download?${query}`} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50" title="Descargar"><Download className="h-4 w-4"/></a><button disabled={busy} onClick={()=>void remove(doc.id)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" title="Eliminar"><Trash2 className="h-4 w-4"/></button></div></div>)}{!documents.length ? <p className="py-6 text-center text-sm text-slate-500">No hay archivos privados cargados.</p> : null}</div>
      </div>
    </div>
  </div>;
}
