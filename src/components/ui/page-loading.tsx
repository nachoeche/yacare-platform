import { Skeleton } from "@/components/ui/feedback";

/** Lightweight, accessible and data-free loading fallbacks for dashboard routes.
 * Keep these components server-renderable: no client state, requests or permission assumptions.
 */
export type LoadingVariant = "dashboard" | "table" | "calendar" | "form" | "detail" | "report" | "settings" | "import";

function Bar({ className = "h-4 w-32" }: { className?: string }) {
  return <Skeleton className={className} />;
}

function PageHeading({ title }: { title: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4" aria-hidden="true">
      <div className="space-y-2"><h1 className="text-xl font-semibold text-foreground">{title}</h1><Bar className="h-3 w-56 max-w-full" /></div>
      <Bar className="h-10 w-32 rounded-xl" />
    </div>
  );
}

function MetricCards({ count = 3 }: { count?: number }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">{Array.from({ length: count }, (_, i) => (
    <div key={i} className="ds-panel space-y-3 p-5"><Bar className="h-3 w-24" /><Bar className="h-7 w-20" /><Bar className="h-3 w-40 max-w-full" /></div>
  ))}</div>;
}

function Filters() {
  return <div className="ds-panel flex flex-wrap gap-3 p-4" aria-hidden="true"><Bar className="h-10 min-w-40 flex-1" /><Bar className="h-10 w-32" /><Bar className="h-10 w-28" /></div>;
}

function TableRows({ rows = 7 }: { rows?: number }) {
  return <div className="ds-panel overflow-hidden" aria-hidden="true">
    <div className="flex gap-6 border-b border-border bg-surface-subtle p-4"><Bar className="h-3 w-28" /><Bar className="h-3 w-36" /><Bar className="ml-auto h-3 w-20" /></div>
    {Array.from({ length: rows }, (_, i) => <div key={i} className="flex items-center gap-4 border-b border-border p-4 last:border-0"><Bar className="h-4 w-7 shrink-0" /><Bar className="h-4 min-w-24 flex-1" /><Bar className="hidden h-4 w-28 sm:block" /><Bar className="h-6 w-16 rounded-full" /></div>)}
  </div>;
}

function FormFields() {
  return <div className="ds-panel grid gap-5 p-5 sm:grid-cols-2" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="space-y-2"><Bar className="h-3 w-24" /><Bar className="h-10 w-full rounded-xl" /></div>)}</div>;
}

function CalendarGrid() {
  return <div className="ds-panel space-y-4 p-4" aria-hidden="true"><div className="flex items-center justify-between"><Bar className="h-5 w-32" /><Bar className="h-9 w-36" /></div><div className="grid grid-cols-7 gap-1 sm:gap-2">{Array.from({ length: 35 }, (_, i) => <div key={i} className="min-h-14 rounded-lg border border-border p-2 sm:min-h-20"><Bar className="h-3 w-4" />{i % 5 === 0 ? <Bar className="mt-3 h-4 w-full" /> : null}</div>)}</div></div>;
}

/** `role=status` is announced once; decorative skeleton parts are hidden from AT. */
export function PageLoading({ title, variant = "table" }: { title: string; variant?: LoadingVariant }) {
  return <section className="space-y-5" aria-busy="true" aria-label={`Cargando ${title}`}>
    <div role="status" className="sr-only">Cargando {title}…</div>
    <PageHeading title={title} />
    {variant === "dashboard" ? <><MetricCards /><div className="grid gap-4 lg:grid-cols-2"><div className="ds-panel space-y-4 p-5"><Bar className="h-5 w-40" /><Bar className="h-52 w-full" /></div><div className="ds-panel space-y-4 p-5"><Bar className="h-5 w-40" /><Bar className="h-52 w-full" /></div></div></> : null}
    {variant === "table" ? <><Filters /><TableRows /></> : null}
    {variant === "calendar" ? <><Filters /><CalendarGrid /></> : null}
    {variant === "form" || variant === "settings" || variant === "import" ? <FormFields /> : null}
    {variant === "detail" ? <><MetricCards /><FormFields /><TableRows rows={4} /></> : null}
    {variant === "report" ? <><Filters /><MetricCards /><div className="ds-panel space-y-3 p-5"><Bar className="h-6 w-40" /><Bar className="h-56 w-full" /></div></> : null}
  </section>;
}
