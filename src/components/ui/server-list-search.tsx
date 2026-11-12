import type { ListFilterInput } from "@/lib/list-filters";
import { listOption, listSearch } from "@/lib/list-filters";
type Choice = { value: string; label: string };
/** Search is executed in PostgreSQL BEFORE pagination, scoped to the active company. */
export function ServerListSearch({ path, filters, choices }: { path: string; filters: ListFilterInput; choices?: { status?: Choice[]; category?: Choice[]; operational?: Choice[] } }) {
 return <form action={path} method="GET" role="search" className="mb-4 flex flex-wrap items-end gap-2 rounded-xl border border-border bg-surface p-3">
  <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm">Buscar en todos los registros
    <input type="search" name="q" maxLength={100} defaultValue={listSearch(filters)} placeholder="Nombre, número o referencia..." className="h-10 rounded-lg border border-border bg-background px-3" />
  </label>
  {(["status","category","operational"] as const).map(key => choices?.[key]?.length ? <label key={key} className="flex flex-col gap-1 text-sm">{key === "status" ? "Estado" : key === "category" ? "Categoría" : "Comportamiento"}<select name={key} defaultValue={listOption(filters,key) || "ALL"} className="h-10 rounded-lg border border-border bg-background px-2"><option value="ALL">Todos</option>{choices[key]?.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label> : null)}
  <button className="h-10 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800" type="submit">Buscar / filtrar</button>
  <a href={path} className="rounded-lg border border-border px-3 py-2 text-sm">Limpiar</a>
 </form>;
}
