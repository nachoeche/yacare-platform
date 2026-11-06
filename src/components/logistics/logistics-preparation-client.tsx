"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, CheckCircle2, Clock3, Loader2, PackageCheck, Search } from "lucide-react";

type LogisticsStatus = "PENDING" | "IN_PREPARATION" | "PREPARED";
type ProductLine = { catalogItemId: string; name: string; unit: string | null; needed: number; prepared: number; pending: number };
type Operation = {
  id: string; name: string; status: string; logisticsStatus: LogisticsStatus; startsAt: string | null; endsAt: string | null;
  client: { id: string; name: string } | null; products: ProductLine[]; totals: { needed: number; prepared: number; pending: number };
};
type Props = { companyName: string; initialOperations: Operation[]; canPrepare: boolean };

const labels: Record<LogisticsStatus,string> = { PENDING: "Pendiente", IN_PREPARATION: "En preparación", PREPARED: "Preparado" };
const classes: Record<LogisticsStatus,string> = { PENDING: "bg-slate-100 text-slate-700", IN_PREPARATION: "bg-amber-50 text-amber-700", PREPARED: "bg-emerald-50 text-emerald-700" };

export function LogisticsPreparationClient({ companyName, initialOperations, canPrepare }: Props) {
  const router = useRouter();
  const [operations, setOperations] = useState(initialOperations);
  const [search, setSearch] = useState("");
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return operations.filter((operation) => !term || operation.name.toLowerCase().includes(term) || operation.client?.name.toLowerCase().includes(term));
  }, [operations, search]);

  async function refresh() {
    const response = await fetch("/api/logistics/operations", { cache: "no-store" });
    const data = await response.json();
    if (response.ok) setOperations(data.operations);
    router.refresh();
  }

  async function start(operationId: string) {
    setSavingKey(operationId); setMessage(null);
    try {
      const response = await fetch(`/api/logistics/operations/${operationId}`, { method: "PATCH" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo iniciar la preparación.");
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo iniciar la preparación."); }
    finally { setSavingKey(null); }
  }

  async function updateQuantity(operationId: string, product: ProductLine, value: number) {
    const safe = Math.max(0, Math.min(product.needed, value));
    const key = `${operationId}:${product.catalogItemId}`; setSavingKey(key); setMessage(null);
    try {
      const response = await fetch(`/api/logistics/operations/${operationId}/items/${product.catalogItemId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ preparedQuantity: safe }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar la preparación.");
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo actualizar la preparación."); }
    finally { setSavingKey(null); }
  }

  return <div className="space-y-6">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div><p className="text-sm font-medium text-emerald-700">Depósito · {companyName}</p><h1 className="text-3xl font-semibold text-slate-950">Preparación logística</h1><p className="mt-2 text-sm text-slate-500">Prepará materiales parcialmente sin mezclar el estado logístico con el estado operativo.</p></div>
      <div className="relative w-full lg:w-80"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Buscar operación o cliente" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-400"/></div>
    </div>
    {message && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div>}
    <div className="space-y-4">
      {filtered.length === 0 && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No hay Operaciones confirmadas para preparar.</div>}
      {filtered.map((operation) => <section key={operation.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div><div className="flex items-center gap-2"><h2 className="font-semibold text-slate-900">{operation.name}</h2><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${classes[operation.logisticsStatus]}`}>{labels[operation.logisticsStatus]}</span></div><p className="mt-1 text-sm text-slate-500">{operation.client?.name ?? "Sin cliente"}{operation.startsAt ? ` · ${new Date(operation.startsAt).toLocaleString("es-AR")}` : ""}</p></div>
          <div className="flex items-center gap-3 text-sm"><span className="text-slate-500">{operation.totals.prepared} / {operation.totals.needed} preparados</span>{canPrepare && operation.logisticsStatus === "PENDING" && <button onClick={()=>start(operation.id)} disabled={savingKey===operation.id} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-white disabled:opacity-50">{savingKey===operation.id ? <Loader2 className="h-4 w-4 animate-spin"/> : <Boxes className="h-4 w-4"/>}Iniciar preparación</button>}{operation.logisticsStatus === "PREPARED" && <span className="inline-flex items-center gap-1 font-medium text-emerald-700"><CheckCircle2 className="h-4 w-4"/>Completo</span>}</div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Producto</th><th className="px-5 py-3 text-right">Necesario</th><th className="px-5 py-3 text-right">Preparado</th><th className="px-5 py-3 text-right">Pendiente</th></tr></thead><tbody className="divide-y divide-slate-100">
          {operation.products.map((product) => { const key=`${operation.id}:${product.catalogItemId}`; return <tr key={product.catalogItemId}><td className="px-5 py-4"><div className="font-medium text-slate-900">{product.name}</div><div className="text-xs text-slate-500">{product.unit ?? "unidad"}</div></td><td className="px-5 py-4 text-right font-medium">{product.needed}</td><td className="px-5 py-4 text-right"><div className="ml-auto flex w-40 items-center justify-end gap-2"><input type="number" min={0} max={product.needed} step="0.001" defaultValue={product.prepared} disabled={!canPrepare || operation.logisticsStatus === "PENDING" || savingKey===key} onBlur={(e)=>{const next=Number(e.target.value); if(next!==product.prepared) updateQuantity(operation.id, product, next)}} className="w-24 rounded-lg border border-slate-200 px-2 py-1.5 text-right disabled:bg-slate-50"/>{savingKey===key && <Loader2 className="h-4 w-4 animate-spin text-slate-400"/>}</div></td><td className="px-5 py-4 text-right"><span className={product.pending > 0 ? "font-semibold text-amber-700" : "font-semibold text-emerald-700"}>{product.pending}</span></td></tr> })}
          {operation.products.length===0 && <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-500"><PackageCheck className="mx-auto mb-2 h-5 w-5"/>La Operación no tiene productos para preparar.</td></tr>}
        </tbody></table></div>
      </section>)}
    </div>
  </div>;
}
