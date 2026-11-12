"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Columns3, ExternalLink, Search, Trash2 } from "lucide-react";
import type { OperationListItem } from "./operations-client";
import {
  DEFAULT_OPERATION_COLUMNS, OPERATION_COLUMN_LABELS, OPERATION_TABLE_COLUMNS,
  type OperationTableColumn,
} from "@/modules/operations-table/columns";

type Props = {
  operations: OperationListItem[];
  initialColumns: OperationTableColumn[];
  canDelete: boolean;
  onDelete: (operation: OperationListItem) => void;
};
type SortKey = OperationTableColumn;
type SortDirection = "asc" | "desc";
const statuses: Record<string, string> = {
  DRAFT: "Borrador", PLANNED: "Planificada", IN_PREPARATION: "En preparación",
  IN_PROGRESS: "En curso", COMPLETED: "Completada", CANCELLED: "Cancelada",
};
const types: Record<string, string> = {
  EVENT: "Evento", SALE: "Venta", ORDER: "Pedido", RENTAL: "Alquiler",
  SERVICE: "Servicio", INTERNAL: "Interna", OTHER: "Otra",
};
const selectClass = "ds-field h-9 min-h-0 py-1";
const dateFormatter = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
function dateText(value: string | Date | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}
function timestamp(value: string | Date | null) {
  return value ? new Date(value).getTime() || 0 : 0;
}
function cellValue(row: OperationListItem, column: OperationTableColumn): string | number {
  switch (column) {
    case "name": return row.name;
    case "status": return statuses[row.status];
    case "type": return types[row.type];
    case "client": return row.client?.name ?? "";
    case "responsible": return row.responsibleName ?? "";
    case "location": return row.location ?? "";
    case "origin": return row.origin === "QUOTE" ? "Presupuesto" : "Manual";
    case "items": return row._count.items;
    case "startsAt": case "endsAt": case "deliveryAt": case "pickupAt": case "createdAt": return timestamp(row[column]);
  }
}
function visibleText(row: OperationListItem, column: OperationTableColumn) {
  if (["startsAt", "endsAt", "deliveryAt", "pickupAt", "createdAt"].includes(column)) {
    return dateText(row[column as "startsAt" | "endsAt" | "deliveryAt" | "pickupAt" | "createdAt"]);
  }
  if (column === "items") return String(row._count.items);
  return String(cellValue(row, column) || "—");
}

export function OperationsTable({ operations, initialColumns, canDelete, onDelete }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [client, setClient] = useState("ALL");
  const [responsible, setResponsible] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<SortKey>("startsAt");
  const [direction, setDirection] = useState<SortDirection>("asc");
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);
  const [columns, setColumns] = useState<OperationTableColumn[]>(initialColumns);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const clients = useMemo(() => [...new Map(operations.filter((o) => o.client).map((o) => [o.client!.id, o.client!.name])).entries()].sort((a, b) => a[1].localeCompare(b[1], "es")), [operations]);
  const responsibles = useMemo(() => [...new Set(operations.map((o) => o.responsibleName?.trim()).filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, "es")), [operations]);
  const rows = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("es");
    const startBound = from ? new Date(`${from}T00:00:00`).getTime() : null;
    const endBound = to ? new Date(`${to}T23:59:59.999`).getTime() : null;
    return operations.filter((row) => {
      const startTime = row.startsAt ? timestamp(row.startsAt) : null;
      return (!q || [row.name, row.client?.name, row.responsibleName, row.location, row.quote?.title, types[row.type], statuses[row.status]].some((v) => v?.toLocaleLowerCase("es").includes(q)))
        && (status === "ALL" || row.status === status)
        && (client === "ALL" || row.client?.id === client)
        && (responsible === "ALL" || row.responsibleName === responsible)
        && (startBound === null || (startTime !== null && startTime >= startBound))
        && (endBound === null || (startTime !== null && startTime <= endBound));
    }).sort((a, b) => {
      const av = cellValue(a, sort);
      const bv = cellValue(b, sort);
      const result = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv), "es", { numeric: true });
      return (direction === "asc" ? result : -result) || a.id.localeCompare(b.id);
    });
  }, [operations, search, status, client, responsible, from, to, sort, direction]);
  useEffect(() => { setPage(1); }, [search, status, client, responsible, from, to, pageSize]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visibleRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function changeSort(key: SortKey) {
    if (sort === key) setDirection((v) => v === "asc" ? "desc" : "asc");
    else { setSort(key); setDirection("asc"); }
    setPage(1);
  }
  async function saveColumns(next: OperationTableColumn[]) {
    setColumns(next);
    setSaving(true);
    setSaveError(null);
    try {
      const response = await fetch("/api/operations/table-preferences", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ columns: next }),
      });
      if (!response.ok) {
        const body: { error?: string } = await response.json();
        throw new Error(body.error ?? "No se pudieron guardar las columnas.");
      }
    } catch (error) {
      setColumns(columns);
      setSaveError(error instanceof Error ? error.message : "Error al guardar las columnas.");
    } finally { setSaving(false); }
  }
  function resetFilters() { setSearch(""); setStatus("ALL"); setClient("ALL"); setResponsible("ALL"); setFrom(""); setTo(""); }

  return (
    <section className="space-y-3" aria-label="Tabla de operaciones">
      <div className="rounded-2xl border border-neutral-200 bg-surface p-4 shadow-sm">
        <p className="mb-2 text-xs text-muted">Los filtros de esta tabla y el orden visual se aplican solo a los 50 registros de la página. Utilizá los filtros superiores para buscar en toda la empresa.</p>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="relative xl:col-span-2">
            <span className="sr-only">Buscar operaciones</span>
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filtrar solo esta página..." className={`${selectClass} w-full pl-9`} />
          </label>
          <label><span className="sr-only">Estado</span><select className={`${selectClass} w-full`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="ALL">Todos los estados</option>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label><span className="sr-only">Cliente</span><select className={`${selectClass} w-full`} value={client} onChange={(e) => setClient(e.target.value)}><option value="ALL">Todos los clientes</option>{clients.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>
          <label><span className="sr-only">Responsable</span><select className={`${selectClass} w-full`} value={responsible} onChange={(e) => setResponsible(e.target.value)}><option value="ALL">Todos los responsables</option>{responsibles.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          <label className="flex items-center gap-2 text-xs text-muted">Desde <input className={`${selectClass} min-w-0 flex-1`} type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="flex items-center gap-2 text-xs text-muted">Hasta <input className={`${selectClass} min-w-0 flex-1`} type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={resetFilters} className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-subtle">Limpiar filtros</button>
            <button type="button" onClick={() => setColumnsOpen((v) => !v)} aria-expanded={columnsOpen} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-surface-subtle"><Columns3 size={16} /> Columnas</button>
          </div>
        </div>
        {columnsOpen && <div className="mt-4 border-t border-border pt-4">
          <div className="flex flex-wrap gap-x-5 gap-y-3">{OPERATION_TABLE_COLUMNS.map((key) => <label key={key} className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={columns.includes(key)} disabled={saving || key === "name" || key === "status"} onChange={(e) => saveColumns(e.target.checked ? OPERATION_TABLE_COLUMNS.filter((c) => c === key || columns.includes(c)) : columns.filter((c) => c !== key))} /> {OPERATION_COLUMN_LABELS[key]}</label>)}</div>
          <button type="button" disabled={saving} onClick={() => saveColumns(DEFAULT_OPERATION_COLUMNS)} className="mt-3 text-sm text-emerald-800 hover:underline">Restaurar columnas predeterminadas</button>
          {saving && <span className="ml-3 text-xs text-muted">Guardando...</span>}
          {saveError && <p role="alert" className="mt-2 text-sm text-red-700">{saveError}</p>}
        </div>}
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 text-sm text-muted">
          <span><strong className="text-foreground">{rows.length}</strong> operaciones {rows.length !== operations.length && `de ${operations.length}`}</span>
          <label className="flex items-center gap-2">Filas por página <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className={selectClass}><option value={25}>25</option><option value={50}>50</option><option value={100}>100</option></select></label>
        </div>
        <div className="max-h-[68vh] overflow-auto">
          <table className="w-full min-w-max border-separate border-spacing-0 text-left text-sm">
            <thead className="sticky top-0 z-10 bg-surface-subtle shadow-sm"><tr>{columns.map((column) => <th key={column} scope="col" aria-sort={sort === column ? direction === "asc" ? "ascending" : "descending" : "none"} className="whitespace-nowrap border-b border-border px-4 py-3 text-xs font-semibold text-muted"><button type="button" className="flex items-center gap-2 hover:text-emerald-800" onClick={() => changeSort(column)}>{OPERATION_COLUMN_LABELS[column]}{sort === column && (direction === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}</button></th>)}<th className="sticky right-0 border-b border-border bg-surface-subtle px-4 py-3 text-right text-xs font-semibold text-muted">Acciones</th></tr></thead>
            <tbody>{visibleRows.map((operation) => <tr key={operation.id} className="group cursor-pointer hover:bg-emerald-50/50 focus-within:bg-emerald-50/50" onClick={() => router.push(`/dashboard/operations/${operation.id}`)} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); router.push(`/dashboard/operations/${operation.id}`); } }} tabIndex={0} aria-label={`Abrir operación ${operation.name}`}>
              {columns.map((column) => <td key={column} className="max-w-[300px] truncate border-b border-border px-4 py-3 text-foreground" title={visibleText(operation, column)}>{column === "name" ? <span className="font-medium text-foreground">{operation.name}</span> : column === "status" ? <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">{visibleText(operation, column)}</span> : visibleText(operation, column)}</td>)}
              <td className="sticky right-0 whitespace-nowrap border-b border-border bg-surface px-3 py-2 text-right group-hover:bg-emerald-50/90"><button type="button" title="Abrir detalle" aria-label={`Abrir ${operation.name}`} onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/operations/${operation.id}`); }} className="rounded-lg p-2 text-emerald-800 hover:bg-emerald-100"><ExternalLink size={16} /></button>{canDelete && operation.status === "DRAFT" && !operation.confirmedAt && <button type="button" title="Eliminar borrador" aria-label={`Eliminar borrador ${operation.name}`} onClick={(e) => { e.stopPropagation(); onDelete(operation); }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>}</td>
            </tr>)}</tbody>
          </table>
          {rows.length === 0 && <div className="px-6 py-14 text-center text-sm text-muted">{operations.length === 0 ? "Todavía no hay operaciones." : "No hay operaciones con estos filtros."}</div>}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-muted">
          <span>Página {currentPage} de {pages}</span>
          <div className="flex items-center gap-2"><button type="button" disabled={currentPage <= 1} aria-label="Página anterior" onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-border p-2 disabled:opacity-30"><ChevronLeft size={16} /></button><button type="button" disabled={currentPage >= pages} aria-label="Página siguiente" onClick={() => setPage((p) => Math.min(pages, p + 1))} className="rounded-lg border border-border p-2 disabled:opacity-30"><ChevronRight size={16} /></button></div>
        </div>
      </div>
    </section>
  );
}
