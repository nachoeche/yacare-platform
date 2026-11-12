import Link from "next/link";
import { PAGE_SIZE } from "@/lib/server-pagination";

type Props = { path: string; page: number; total: number; query?: string };
/** Links intentionally use prefetch=false: large data pages shouldn't warm in the background. */
export function ServerPagination({ path, page, total, query }: Props) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const link = (number: number) => `${path}?${query ? `${query}&` : ""}page=${number}`;
  return (
    <nav aria-label="Paginación de resultados" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm">
      <span className="text-muted-foreground">Página {page} de {pages} · {total} registros · {PAGE_SIZE} por página. Búsqueda global aplicada antes de paginar.</span>
      <div className="flex items-center gap-2">
        {page > 1 ? <Link prefetch={false} href={link(page - 1)} className="rounded-lg border border-border px-3 py-2 hover:bg-muted">Anterior</Link> : <span className="rounded-lg border border-border px-3 py-2 opacity-40">Anterior</span>}
        {page < pages ? <Link prefetch={false} href={link(page + 1)} className="rounded-lg border border-border px-3 py-2 hover:bg-muted">Siguiente</Link> : <span className="rounded-lg border border-border px-3 py-2 opacity-40">Siguiente</span>}
      </div>
    </nav>
  );
}
