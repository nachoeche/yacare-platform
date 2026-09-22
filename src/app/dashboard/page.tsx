import {
  AlertTriangle,
  ArrowUp,
  Box,
  FileText,
  Package,
  Plus,
  Users,
} from "lucide-react";

import { getCurrentSession } from "@/lib/session";

export default async function DashboardPage() {
  const session = await getCurrentSession();

  const firstName =
    session?.user.name?.split(" ")[0] ?? "Usuario";

  return (
    <div className="mx-auto max-w-[1500px]">

      {/* Header */}
      <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            ¡Buenos días, {firstName}!
          </h1>

          <p className="mt-1 text-slate-500">
            Acá tenés un resumen de tu negocio.
          </p>
        </div>

        <button
          type="button"
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-md"
        >
          <Plus size={18} />
          Nuevo presupuesto
        </button>
      </div>

      {/* KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={<ArrowUp size={21} />}
          title="Ventas del mes"
          value="$ 1.240.000"
          variation="+12%"
        />

        <MetricCard
          icon={<Package size={21} />}
          title="Productos"
          value="128"
          variation="+4%"
        />

        <MetricCard
          icon={<Users size={21} />}
          title="Clientes"
          value="42"
          variation="+8%"
        />

        <MetricCard
          icon={<FileText size={21} />}
          title="Presupuestos"
          value="18"
          variation="+20%"
        />
      </section>

      {/* Gráficos */}
      <section className="mt-5 grid gap-5 xl:grid-cols-[2fr_1fr]">

        {/* Ventas */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-7 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">
              Ventas de los últimos 30 días
            </h2>

            <select className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-600 outline-none">
              <option>Últimos 30 días</option>
            </select>
          </div>

          <FakeSalesChart />
        </div>

        {/* Stock */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">
            Estado de stock
          </h2>

          <div className="mt-7 flex items-center justify-center">
            <div className="relative flex h-40 w-40 items-center justify-center rounded-full bg-[conic-gradient(#059669_0deg_287deg,#f59e0b_287deg_337deg,#ef4444_337deg_360deg)]">
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                <strong className="text-2xl text-slate-900">
                  128
                </strong>

                <span className="text-xs text-neutral-500">
                  productos
                </span>
              </div>
            </div>
          </div>

          <div className="mt-7 space-y-3 text-sm">
            <StockRow
              label="En stock"
              value="102"
              color="bg-emerald-600"
            />

            <StockRow
              label="Stock bajo"
              value="18"
              color="bg-amber-500"
            />

            <StockRow
              label="Sin stock"
              value="8"
              color="bg-red-500"
            />
          </div>
        </div>
      </section>

      {/* Inferior */}
      <section className="mt-5 grid gap-5 xl:grid-cols-3">

        <DashboardCard title="Últimos presupuestos">
          <div className="divide-y divide-neutral-100">
            <QuoteRow
              client="María González"
              value="$ 32.500"
              status="Enviado"
            />

            <QuoteRow
              client="Restaurante El Faro"
              value="$ 89.000"
              status="Aceptado"
            />

            <QuoteRow
              client="Eventos del Litoral"
              value="$ 120.000"
              status="Pendiente"
            />

            <QuoteRow
              client="Catering Méndez"
              value="$ 45.000"
              status="Rechazado"
            />
          </div>
        </DashboardCard>

        <DashboardCard title="Actividad reciente">
          <ActivityRow
            icon={<FileText size={16} />}
            title="Nuevo presupuesto creado"
            detail="#0018 · María González"
            time="hace 2 h"
          />

          <ActivityRow
            icon={<Users size={16} />}
            title="Cliente actualizado"
            detail="Restaurante El Faro"
            time="hace 4 h"
          />

          <ActivityRow
            icon={<Box size={16} />}
            title="Producto modificado"
            detail="Milanesa napolitana"
            time="hace 6 h"
          />
        </DashboardCard>

        <DashboardCard title="Alertas">
          <AlertRow
            title="8 productos sin stock"
            text="Requieren reposición urgente"
            type="danger"
          />

          <AlertRow
            title="18 productos con stock bajo"
            text="Revisá niveles de inventario"
            type="warning"
          />

          <AlertRow
            title="3 presupuestos pendientes"
            text="Esperando respuesta del cliente"
            type="info"
          />
        </DashboardCard>
      </section>
    </div>
  );
}

function MetricCard({
  icon,
  title,
  value,
  variation,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  variation: string;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          {icon}
        </div>

        <div>
          <p className="text-sm text-neutral-500">
            {title}
          </p>

          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {value}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2 text-sm">
        <span className="font-medium text-emerald-600">
          {variation}
        </span>

        <span className="text-neutral-400">
          vs. mes anterior
        </span>
      </div>
    </div>
  );
}

function StockRow({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
        <span className="text-neutral-600">{label}</span>
      </div>

      <strong className="text-slate-900">
        {value}
      </strong>
    </div>
  );
}

function DashboardCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 font-semibold text-slate-900">
        {title}
      </h2>

      {children}
    </div>
  );
}

function QuoteRow({
  client,
  value,
  status,
}: {
  client: string;
  value: string;
  status: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <div>
        <p className="font-medium text-slate-800">
          {client}
        </p>

        <p className="mt-1 text-xs text-neutral-400">
          {status}
        </p>
      </div>

      <span className="font-medium text-slate-700">
        {value}
      </span>
    </div>
  );
}

function ActivityRow({
  icon,
  title,
  detail,
  time,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
  time: string;
}) {
  return (
    <div className="flex gap-3 py-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800">
          {title}
        </p>

        <p className="truncate text-xs text-neutral-400">
          {detail}
        </p>
      </div>

      <span className="whitespace-nowrap text-xs text-neutral-400">
        {time}
      </span>
    </div>
  );
}

function AlertRow({
  title,
  text,
  type,
}: {
  title: string;
  text: string;
  type: "danger" | "warning" | "info";
}) {
  const style = {
    danger: "bg-red-50 text-red-600",
    warning: "bg-amber-50 text-amber-600",
    info: "bg-blue-50 text-blue-600",
  }[type];

  return (
    <div className="mb-3 flex gap-3 rounded-xl border border-neutral-100 p-3">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style}`}
      >
        <AlertTriangle size={17} />
      </div>

      <div>
        <p className="text-sm font-medium text-slate-800">
          {title}
        </p>

        <p className="mt-0.5 text-xs text-neutral-400">
          {text}
        </p>
      </div>
    </div>
  );
}

function FakeSalesChart() {
  return (
    <div className="h-[270px]">
      <svg
        viewBox="0 0 800 260"
        className="h-full w-full"
        preserveAspectRatio="none"
      >
        {[40, 90, 140, 190, 240].map((y) => (
          <line
            key={y}
            x1="0"
            y1={y}
            x2="800"
            y2={y}
            stroke="#e5e7eb"
            strokeWidth="1"
          />
        ))}

        <path
          d="
            M 0 205
            C 50 205, 55 170, 100 175
            S 145 220, 190 155
            S 240 190, 280 140
            S 340 210, 390 150
            S 450 130, 500 105
            S 560 160, 610 100
            S 660 170, 710 90
            S 760 130, 800 55
          "
          fill="none"
          stroke="#059669"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}