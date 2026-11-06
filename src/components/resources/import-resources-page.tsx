"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Info,
  Upload,
} from "lucide-react";
import {
  ChangeEvent,
  DragEvent,
  useRef,
  useState,
} from "react";

import { parseResourceImportFile } from "@/modules/resources/parse-import-file";
import type {
  ResourceImportPreviewResult,
  ResourceImportResult,
} from "@/modules/resources/import-types";

type Props = {
  companyName: string;
};

type ImportSummary = {
  total: number;
  created: number;
  updated: number;
};

export function ImportResourcesPage({ companyName }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ResourceImportResult | null>(null);
  const [previewResult, setPreviewResult] = useState<ResourceImportPreviewResult | null>(null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);

  function validateFile(selectedFile: File) {
    const extension = selectedFile.name.split(".").pop()?.toLowerCase();
    if (!extension || !["xlsx", "csv"].includes(extension)) {
      setError("El archivo debe tener formato .xlsx o .csv.");
      setFile(null);
      setImportResult(null);
      setPreviewResult(null);
      return;
    }

    setError("");
    setFile(selectedFile);
    setImportResult(null);
    setPreviewResult(null);
    setImportSummary(null);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) validateFile(selectedFile);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const selectedFile = event.dataTransfer.files?.[0];
    if (selectedFile) validateFile(selectedFile);
  }

  function resetFile() {
    setFile(null);
    setImportResult(null);
    setPreviewResult(null);
    setImportSummary(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleContinue() {
    if (!file) return;
    setProcessing(true);
    setError("");
    setImportResult(null);
    setPreviewResult(null);

    try {
      const result = await parseResourceImportFile(file);
      setImportResult(result);
      if (result.errors.length > 0) return;

      const response = await fetch("/api/imports/resources/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: result.rows }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "No se pudo generar la vista previa.");
        return;
      }
      setPreviewResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo procesar el archivo.");
    } finally {
      setProcessing(false);
    }
  }

  async function handleConfirmImport() {
    if (!importResult || importResult.errors.length > 0) return;
    setImporting(true);
    setError("");

    try {
      const response = await fetch("/api/imports/resources/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: importResult.rows }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "No se pudieron importar los recursos.");
        return;
      }
      setImportSummary({ total: data.total, created: data.created, updated: data.updated });
    } catch {
      setError("Ocurrió un error inesperado durante la importación.");
    } finally {
      setImporting(false);
    }
  }

  if (importSummary) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl font-semibold text-emerald-700">✓</div>
          <h1 className="mt-5 text-2xl font-semibold text-slate-900">Importación completada</h1>
          <p className="mt-2 text-neutral-500">Los recursos fueron actualizados correctamente.</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <SummaryCard label="Procesados" value={importSummary.total} />
            <SummaryCard label="Creados" value={importSummary.created} />
            <SummaryCard label="Actualizados" value={importSummary.updated} />
          </div>
          <Link href="/dashboard/resources" className="mt-7 inline-flex h-11 items-center rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800">
            Volver a recursos
          </Link>
        </div>
      </div>
    );
  }

  const actionMap = new Map(previewResult?.rows.map((row) => [row.rowNumber, row.action]) ?? []);

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="mb-7">
        <Link href="/dashboard/resources" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-neutral-500 transition hover:text-emerald-700">
          <ArrowLeft size={17} /> Volver a recursos
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Importar recursos</h1>
        <p className="mt-1 text-neutral-500">Cargá recursos de {companyName} en forma masiva.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><FileSpreadsheet size={22} /></div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-slate-900">Plantilla de importación</h2>
                <p className="mt-1 text-sm leading-6 text-neutral-500">Descargá una plantilla con las columnas admitidas y ejemplos de recursos.</p>
                <a href="/templates/Plantilla_Importacion_Recursos_Yacare.xlsx" download className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700">
                  <Download size={17} /> Descargar plantilla
                </a>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Subir archivo</h2>
            <p className="mt-1 text-sm text-neutral-500">Seleccioná el Excel o CSV que contiene tus recursos.</p>

            {!importResult ? (
              <>
                <div
                  onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
                  onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                  onDragLeave={(event) => { event.preventDefault(); setDragging(false); }}
                  onDrop={handleDrop}
                  onClick={() => inputRef.current?.click()}
                  className={`mt-6 flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition ${dragging ? "border-emerald-500 bg-emerald-50" : "border-neutral-300 bg-neutral-50/50 hover:border-emerald-400 hover:bg-emerald-50/30"}`}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Upload size={26} /></div>
                  <p className="mt-4 font-medium text-slate-900">Arrastrá tu archivo acá</p>
                  <p className="mt-1 text-sm text-neutral-500">o hacé click para seleccionarlo</p>
                  <p className="mt-4 text-xs text-neutral-400">Formatos admitidos: .xlsx y .csv</p>
                  <input ref={inputRef} type="file" accept=".xlsx,.csv" onChange={handleFileChange} className="hidden" />
                </div>

                {file && (
                  <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileSpreadsheet size={21} className="shrink-0 text-emerald-700" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{file.name}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <button type="button" onClick={resetFile} className="text-sm font-medium text-neutral-500 transition hover:text-red-600">Quitar</button>
                  </div>
                )}

                <div className="mt-6 flex justify-end gap-3 border-t border-neutral-100 pt-5">
                  <Link href="/dashboard/resources" className="flex h-10 items-center rounded-xl border border-neutral-300 px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50">Cancelar</Link>
                  <button type="button" disabled={!file || processing} onClick={handleContinue} className="h-10 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
                    {processing ? "Procesando..." : "Continuar"}
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-6">
                {importResult.errors.length > 0 ? (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Encontramos {importResult.errors.length} error{importResult.errors.length === 1 ? "" : "es"}. Corregí el archivo antes de importar.</div>
                    <div className="overflow-hidden rounded-xl border border-neutral-200">
                      {importResult.errors.map((item, index) => (
                        <div key={`${item.rowNumber}-${item.field}-${index}`} className="border-b border-neutral-100 px-4 py-3 text-sm last:border-0">
                          <span className="font-medium text-slate-900">Fila {item.rowNumber} · {item.field}</span>
                          <p className="mt-0.5 text-red-600">{item.message}</p>
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={resetFile} className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-neutral-700">Elegir otro archivo</button>
                  </div>
                ) : previewResult ? (
                  <>
                    <div className="mb-4 flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-slate-900">Vista previa</h3>
                        <p className="text-sm text-neutral-500">Revisá qué recursos se crearán y cuáles se actualizarán.</p>
                      </div>
                      <button type="button" onClick={resetFile} className="text-sm font-medium text-neutral-500 hover:text-red-600">Cambiar archivo</button>
                    </div>
                    <div className="max-h-[460px] overflow-auto rounded-xl border border-neutral-200">
                      <table className="w-full min-w-[760px] text-sm">
                        <thead className="sticky top-0 bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-400">
                          <tr><th className="px-4 py-3">Acción</th><th className="px-4 py-3">Nombre</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Cantidad</th><th className="px-4 py-3">Liberación</th></tr>
                        </thead>
                        <tbody>
                          {importResult.rows.map((row) => {
                            const action = actionMap.get(row.rowNumber);
                            return (
                              <tr key={row.rowNumber} className="border-t border-neutral-100">
                                <td className="px-4 py-3"><ActionBadge action={action} /></td>
                                <td className="px-4 py-3 font-medium text-slate-900">{row.name}</td>
                                <td className="px-4 py-3 text-neutral-600">{row.type || "—"}</td>
                                <td className="px-4 py-3 text-neutral-600">{row.totalQuantity ?? 1}</td>
                                <td className="px-4 py-3 text-neutral-600">{row.releasePolicy}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-5 flex justify-end">
                      <button type="button" disabled={importing} onClick={handleConfirmImport} className="h-10 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:opacity-50">
                        {importing ? "Importando..." : `Importar ${importResult.rows.length} recurso${importResult.rows.length === 1 ? "" : "s"}`}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            )}

            {error && <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <Info size={19} className="mt-0.5 shrink-0 text-emerald-700" />
            <div>
              <h2 className="font-semibold text-slate-900">Cómo funciona</h2>
              <div className="mt-3 space-y-3 text-sm leading-6 text-neutral-500">
                <p><strong className="text-neutral-700">Nombre</strong> identifica al recurso durante la importación.</p>
                <p>Si ya existe un recurso con el mismo nombre, se <strong className="text-neutral-700">actualiza</strong>. Si no existe, se crea.</p>
                <p><strong className="text-neutral-700">Política de liberación:</strong> AUTO o MANUAL.</p>
                <p>Los campos numéricos admiten 0 y decimales. La cantidad total vacía se interpreta como 1.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-neutral-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function ActionBadge({ action }: { action?: "CREATE" | "UPDATE" }) {
  if (!action) return <span className="text-neutral-400">—</span>;
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${action === "CREATE" ? "bg-emerald-50 text-emerald-700" : "bg-sky-50 text-sky-700"}`}>
      {action === "CREATE" ? "Crear" : "Actualizar"}
    </span>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
