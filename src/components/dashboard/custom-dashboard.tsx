"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, GripVertical, LayoutGrid, Plus, RotateCcw, Settings2, Trash2, X } from "lucide-react";
import type { WidgetId, WidgetPlacement, WidgetSize } from "@/modules/custom-dashboard/catalog";
import type { WidgetData } from "@/modules/custom-dashboard/providers";

type CatalogEntry = { id: WidgetId; title: string; description: string; sizes: readonly WidgetSize[] };
type DashboardWidget = { placement: WidgetPlacement; data: WidgetData | null };

export function CustomDashboard({ initial, catalog, firstName, companyName, canCreateQuote, renderedWidgets }: { initial: DashboardWidget[]; catalog: CatalogEntry[]; firstName: string; companyName: string; canCreateQuote: boolean; renderedWidgets?: Partial<Record<WidgetId, React.ReactNode>> }) {
  const [widgets, setWidgets] = useState(initial.map((item) => item.placement));
  const [data] = useState(() => new Map(initial.map((item) => [item.placement.id, item.data])));
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [draggedId, setDraggedId] = useState<WidgetId | null>(null);
  const [dropTargetId, setDropTargetId] = useState<WidgetId | null>(null);
  const dragIdRef = useRef<WidgetId | null>(null);
  const [savedWidgets, setSavedWidgets] = useState<WidgetPlacement[]>(initial.map((item) => item.placement));
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const metadata = new Map(catalog.map((item) => [item.id, item]));
  const available = catalog.filter((item) => !widgets.some((w) => w.id === item.id));
  const enterEdit = () => {
    if (editing) {
      setWidgets(savedWidgets.map((widget) => ({ ...widget })));
      setEditing(false);
    } else {
      setEditing(true);
    }
    dragIdRef.current = null;
    setDraggedId(null);
    setDropTargetId(null);
    setError("");
    setFeedback("");
  };
  const resetToDefault = () => {
    // The catalog order mirrors the server default for supported widgets.
    const existing = new Map(widgets.map((item) => [item.id, item]));
    setWidgets(catalog.map((item) => existing.get(item.id) ?? { id: item.id, size: item.sizes[0] }));
    setError("");
  };
  const addWidget = (id: WidgetId, size: WidgetSize) => {
    setWidgets((old) => old.some((item) => item.id === id) ? old : [...old, { id, size }]);
    setError("");
  };
  const onDragStart = (event: React.DragEvent<HTMLButtonElement>, id: WidgetId) => {
    dragIdRef.current = id;
    setDraggedId(id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  };
  const onDragOver = (event: React.DragEvent<HTMLElement>, target: WidgetId) => {
    if (!editing || !dragIdRef.current || dragIdRef.current === target) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTargetId(target);
  };
  const onDrop = (event: React.DragEvent<HTMLElement>, target: WidgetId) => {
    event.preventDefault();
    const source = dragIdRef.current;
    if (source && source !== target) {
      setWidgets((old) => {
        const from = old.findIndex((item) => item.id === source);
        const to = old.findIndex((item) => item.id === target);
        if (from < 0 || to < 0) return old;
        const next = [...old];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      });
    }
    dragIdRef.current = null;
    setDraggedId(null);
    setDropTargetId(null);
  };
  const onDragEnd = () => {
    dragIdRef.current = null;
    setDraggedId(null);
    setDropTargetId(null);
  };
  const move = (index: number, offset: number) => setWidgets((old) => {
    const next = [...old]; const to = index + offset;
    if (to < 0 || to >= next.length) return old;
    [next[index], next[to]] = [next[to], next[index]];
    return next;
  });
  const save = () => {
    setError(""); setFeedback("");
    startTransition(async () => {
      try {
        const response = await fetch("/api/dashboard/layout", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ widgets }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "No se pudo guardar la distribución.");
        setWidgets(result.widgets);
        setSavedWidgets(result.widgets);
        setEditing(false);
        setFeedback("Distribución guardada. Los cambios se mantienen para esta empresa.");
        // Newly added widgets have no data in the previous server render.
        // Reload to fetch only their newly authorized providers.
        window.location.reload();
      } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar."); }
    });
  };
  return <div className="mx-auto max-w-[1500px] space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-semibold text-foreground">¡Buenos días, {firstName}!</h1><p className="mt-1 text-muted-foreground">Tu espacio de trabajo en {companyName}.</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={enterEdit} disabled={pending} className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-muted" aria-pressed={editing}><Settings2 className="h-4 w-4" />{editing ? "Cancelar edición" : "Personalizar"}</button>
        {canCreateQuote && <Link href="/dashboard/quotes" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"><Plus className="h-4 w-4"/>Nuevo presupuesto</Link>}
      </div>
    </header>
    {editing && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4" aria-label="Controles de personalización">
      <div>
        <h2 className="font-semibold text-foreground">Personalizar mi inicio</h2>
        <p className="text-sm text-muted-foreground">Arrastrá widgets para ordenar, o utilizá las flechas. Los cambios se guardan al confirmar.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={resetToDefault} disabled={pending} className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-xs text-foreground hover:bg-muted disabled:opacity-50"><RotateCcw className="h-3.5 w-3.5"/>Mostrar todos</button>
        <button type="button" onClick={enterEdit} disabled={pending} className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-2 text-sm text-foreground hover:bg-muted disabled:opacity-50"><X className="h-4 w-4"/>Cancelar</button>
        <button type="button" disabled={pending} onClick={save} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{pending ? "Guardando..." : "Guardar cambios"}</button>
      </div>
      {error && <p role="alert" className="w-full text-sm text-red-600">{error}</p>}
    </div>}
    {feedback && <p role="status" className="text-sm text-emerald-700">{feedback}</p>}
    <div className={editing ? "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_290px]" : ""}>
      <div className="min-w-0">
        {widgets.length === 0 ? <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center"><LayoutGrid className="mx-auto mb-3 text-muted-foreground"/><p className="font-semibold text-foreground">Tu dashboard todavía está vacío</p><p className="mt-1 text-sm text-muted-foreground">{catalog.length ? "Elegí Personalizar y agregá widgets desde el catálogo lateral." : "No hay widgets disponibles para tus permisos y módulos habilitados."}</p></div> :
          <div className={editing ? "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" : "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"}>{widgets.map((widget, index) => {
            const meta = metadata.get(widget.id);
            if (!meta) return null;
            return <section
              key={widget.id}
              onDragOver={(event) => onDragOver(event, widget.id)}
              onDrop={(event) => onDrop(event, widget.id)}
              className={`min-w-0 overflow-hidden rounded-2xl border bg-surface p-5 shadow-sm transition-colors ${dropTargetId === widget.id && draggedId !== widget.id ? "border-emerald-500 ring-2 ring-emerald-500/30" : "border-border"} ${draggedId === widget.id ? "opacity-60" : ""} ${widget.size === "lg" ? "md:col-span-2 xl:col-span-3" : widget.size === "md" ? "md:col-span-2" : ""}`}
            >
              {editing && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3" aria-label={`Controles de ${meta.title}`}>
                <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Editar widget</span>
                <div className="flex min-w-0 flex-wrap items-center justify-end gap-1">
                  <button type="button" draggable onDragStart={(event) => onDragStart(event, widget.id)} onDragEnd={onDragEnd} aria-label={`Arrastrar ${meta.title} para reordenar`} title="Arrastrar para reordenar" className="cursor-grab touch-none rounded-md border border-border bg-muted p-1.5 text-foreground active:cursor-grabbing"><GripVertical className="h-4 w-4"/></button>
                  <button type="button" aria-label={`Subir ${meta.title}`} title="Subir" disabled={index === 0} onClick={() => move(index, -1)} className="rounded-md border border-border p-1.5 text-foreground disabled:opacity-30"><ArrowUp className="h-4 w-4"/></button>
                  <button type="button" aria-label={`Bajar ${meta.title}`} title="Bajar" disabled={index === widgets.length - 1} onClick={() => move(index, 1)} className="rounded-md border border-border p-1.5 text-foreground disabled:opacity-30"><ArrowDown className="h-4 w-4"/></button>
                  <select aria-label={`Tamaño de ${meta.title}`} value={widget.size} onChange={(event) => setWidgets((old) => old.map((item) => item.id === widget.id ? { ...item, size: event.target.value as WidgetSize } : item))} className="rounded-md border border-border bg-surface px-1.5 py-1 text-xs text-foreground">{meta.sizes.map((size) => <option key={size} value={size}>{size === "sm" ? "Chico" : size === "md" ? "Mediano" : "Grande"}</option>)}</select>
                  <button type="button" aria-label={`Quitar ${meta.title}`} title="Quitar" onClick={() => setWidgets((old) => old.filter((item) => item.id !== widget.id))} className="rounded-md p-1.5 text-red-600 hover:bg-red-500/10"><Trash2 className="h-4 w-4"/></button>
                </div>
              </div>}
              <div className="mb-4 min-w-0">
                <h2 className="break-words text-base font-semibold leading-snug text-foreground">{meta.title}</h2>
                <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">{meta.description}</p>
              </div>
              {renderedWidgets?.[widget.id] ?? <WidgetContent data={data.get(widget.id) ?? null} />}
            </section>;
          })}</div>}
      </div>
      {editing && <aside className="min-w-0 rounded-2xl border border-border bg-surface p-4 lg:sticky lg:top-4" aria-label="Widgets disponibles">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div><h3 className="font-semibold text-foreground">Widgets disponibles</h3><p className="text-xs text-muted-foreground">Agregá los que necesites</p></div>
          <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">{available.length}</span>
        </div>
        {available.length ? <div className="max-h-[65vh] space-y-2 overflow-y-auto pr-1">{available.map((widget) => <div key={widget.id} className="flex items-start gap-2 rounded-xl border border-border bg-background p-3">
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-foreground">{widget.title}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{widget.description}</p></div>
          <button type="button" onClick={() => addWidget(widget.id, widget.sizes[0])} aria-label={`Agregar ${widget.title}`} title={`Agregar ${widget.title}`} className="shrink-0 rounded-lg border border-emerald-600/30 bg-emerald-600/10 p-2 text-emerald-700 hover:bg-emerald-600/20 dark:text-emerald-300"><Plus className="h-4 w-4"/></button>
        </div>)}</div> : <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">Ya agregaste todos los widgets disponibles para tu rol y empresa.</p>}
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">El catálogo muestra únicamente widgets habilitados para tus permisos y los módulos de esta empresa.</p>
      </aside>}
    </div>
  </div>;
}

export function WidgetContent({ data }: { data: WidgetData | null }) {
  if (!data) return <p className="text-sm text-muted-foreground">Guardá la distribución para cargar este widget.</p>;
  if (data.kind === "metric") return <div><p className="text-3xl font-semibold text-foreground">{data.value}</p><p className="mt-3 text-xs text-muted-foreground">{data.note}</p></div>;
  if (data.kind === "stock") return <div className="space-y-3">{data.rows.map((row) => <div key={row.label} className="flex items-center justify-between border-b border-border pb-2 text-sm"><span className="text-muted-foreground">{row.label}</span><strong className={row.tone === "success" ? "text-emerald-600" : row.tone === "warning" ? "text-amber-600" : "text-red-600"}>{row.count}</strong></div>)}</div>;
  if (data.kind === "list") return data.rows.length ? <div className="divide-y divide-border">{data.rows.map((row) => <Link className="block py-2 hover:underline" key={row.id} href={row.href}><p className="truncate text-sm font-semibold text-foreground">{row.title}</p><p className="truncate text-xs text-muted-foreground">{row.subtitle}</p></Link>)}</div> : <p className="text-sm text-muted-foreground">No hay registros para mostrar.</p>;
  if (data.kind === "trend") {
    const max = Math.max(1, ...data.rows.map((row) => row.amount));
    return <div><div className="flex h-40 items-end gap-[2px]" role="img" aria-label="Montos presupuestados de los últimos 30 días">{data.rows.map((row) => <div key={row.date} title={`${row.date}: ${row.amount}`} className="min-w-0 flex-1 rounded-t-sm bg-emerald-600/80" style={{ height: `${Math.max(2, (row.amount / max) * 100)}%` }}/>)}</div><div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>{data.rows[0]?.date}</span><span>{data.rows[data.rows.length - 1]?.date}</span></div></div>;
  }
  return null;
}
