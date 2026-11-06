import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  FileText,
  Package,
  Plus,
  Users,
} from "lucide-react";

import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getDashboardSummary } from "@/modules/dashboard/queries";

type StockTone =
  | "emerald"
  | "amber"
  | "red"
  | "rose";

type AlertTone =
  | "danger"
  | "warning"
  | "info";

const quoteStatusLabels: Record<string, string> = {
  DRAFT: "Borrador",
  SENT: "Enviado",
  ACCEPTED: "Aceptado",
  REJECTED: "Rechazado",
  CANCELLED: "Cancelado",
};

const operationStatusLabels: Record<string, string> = {
  PLANNED: "Planificada",
  IN_PREPARATION: "En preparación",
  IN_PROGRESS: "En curso",
};

export default async function DashboardPage() {
  const { session, company } = await getActiveCompany("dashboard.read");
  const summary = await getDashboardSummary(company.id);

  const firstName =
    session.user.name?.split(" ")[0] ?? "Usuario";

  const hasStockAlerts =
    summary.stockSummary.lowStock > 0 ||
    summary.stockSummary.outOfStock > 0 ||
    summary.stockSummary.shortage > 0;

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            ¡Buenos días, {firstName}!
          </h1>

          <p className="mt-1 text-slate-500">
            Acá tenés un resumen de {company.name}.
          </p>
        </div>

        <Link
          href="/dashboard/quotes"
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 hover:shadow-md"
        >
          <Plus size={18} />
          Nuevo presupuesto
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={<FileText size={21} />}
          title="Presupuestado este mes"
          value={formatMoney(
            summary.kpis.quotedThisMonth
          )}
          detail="Según presupuestos creados este mes"
        />

        <MetricCard
          icon={<Package size={21} />}
          title="Productos activos"
          value={formatNumber(
            summary.kpis.activeProducts
          )}
          detail="Productos disponibles en catálogo"
        />

        <MetricCard
          icon={<Users size={21} />}
          title="Clientes activos"
          value={formatNumber(
            summary.kpis.activeClients
          )}
          detail="Clientes habilitados actualmente"
        />

        <MetricCard
          icon={<CalendarDays size={21} />}
          title="Operaciones activas"
          value={formatNumber(
            summary.kpis.activeOperations
          )}
          detail="Planificadas, en preparación o en curso"
        />
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Presupuestos de los últimos 30 días
              </h2>

              <p className="mt-1 text-xs text-neutral-400">
                Evolución del monto final presupuestado por día.
              </p>
            </div>

            <span className="w-fit rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-500">
              Últimos 30 días
            </span>
          </div>

          <QuoteTrendChart
            data={summary.quoteTrend}
          />
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900">
                Estado de stock
              </h2>

              <p className="mt-1 text-xs text-neutral-400">
                Productos con control de stock.
              </p>
            </div>

            <Link
              href="/dashboard/stock"
              className="text-xs font-medium text-emerald-700 hover:underline"
            >
              Ver stock
            </Link>
          </div>

          <StockDonut
            total={summary.stockSummary.total}
            inStock={summary.stockSummary.inStock}
            lowStock={summary.stockSummary.lowStock}
            outOfStock={summary.stockSummary.outOfStock}
            shortage={summary.stockSummary.shortage}
          />

          <div className="mt-7 space-y-3 text-sm">
            <StockRow
              label="En stock"
              value={summary.stockSummary.inStock}
              tone="emerald"
            />

            <StockRow
              label="Stock bajo"
              value={summary.stockSummary.lowStock}
              tone="amber"
            />

            <StockRow
              label="Sin stock"
              value={summary.stockSummary.outOfStock}
              tone="red"
            />

            <StockRow
              label="Faltantes"
              value={summary.stockSummary.shortage}
              tone="rose"
            />
          </div>
        </div>
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-3">
        <DashboardCard
          title="Últimos presupuestos"
          actionHref="/dashboard/quotes"
          actionLabel="Ver todos"
        >
          {summary.latestQuotes.length === 0 ? (
            <EmptyState text="Todavía no hay presupuestos creados." />
          ) : (
            <div className="divide-y divide-neutral-100">
              {summary.latestQuotes.map((quote) => (
                <QuoteRow
                  key={quote.id}
                  id={quote.id}
                  client={quote.client.name}
                  title={quote.title}
                  value={
                    quote.finalPrice === null
                      ? "Sin precio final"
                      : formatCurrency(
                          quote.finalPrice,
                          quote.currency
                        )
                  }
                  status={
                    quoteStatusLabels[quote.status] ??
                    quote.status
                  }
                />
              ))}
            </div>
          )}
        </DashboardCard>

        <DashboardCard
          title="Próximas operaciones"
          actionHref="/dashboard/operations"
          actionLabel="Ver todas"
        >
          {summary.upcomingOperations.length === 0 ? (
            <EmptyState text="No hay operaciones próximas planificadas." />
          ) : (
            <div className="divide-y divide-neutral-100">
              {summary.upcomingOperations.map(
                (operation) => (
                  <OperationRow
                    key={operation.id}
                    id={operation.id}
                    name={operation.name}
                    client={operation.client?.name ?? null}
                    startsAt={operation.startsAt}
                    status={
                      operationStatusLabels[
                        operation.status
                      ] ?? operation.status
                    }
                  />
                )
              )}
            </div>
          )}
        </DashboardCard>

        <DashboardCard
          title="Alertas"
          actionHref="/dashboard/stock"
          actionLabel="Revisar stock"
        >
          {!hasStockAlerts ? (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-5">
              <p className="text-sm font-medium text-emerald-800">
                Stock sin alertas
              </p>

              <p className="mt-1 text-xs text-emerald-700/70">
                No hay productos con stock bajo, sin stock o faltantes.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {summary.stockSummary.shortage > 0 ? (
                <AlertRow
                  href="/dashboard/stock?status=SHORTAGE"
                  title={`${summary.stockSummary.shortage} ${pluralize(summary.stockSummary.shortage, "producto con faltante", "productos con faltantes")}`}
                  text="Hay reservas que superan el stock físico disponible."
                  type="danger"
                />
              ) : null}

              {summary.stockSummary.outOfStock > 0 ? (
                <AlertRow
                  href="/dashboard/stock?status=OUT_OF_STOCK"
                  title={`${summary.stockSummary.outOfStock} ${pluralize(summary.stockSummary.outOfStock, "producto sin stock", "productos sin stock")}`}
                  text="Requieren reposición para recuperar disponibilidad."
                  type="danger"
                />
              ) : null}

              {summary.stockSummary.lowStock > 0 ? (
                <AlertRow
                  href="/dashboard/stock?status=LOW_STOCK"
                  title={`${summary.stockSummary.lowStock} ${pluralize(summary.stockSummary.lowStock, "producto con stock bajo", "productos con stock bajo")}`}
                  text="Se encuentran en el mínimo configurado o por debajo."
                  type="warning"
                />
              ) : null}
            </div>
          )}
        </DashboardCard>
      </section>
    </div>
  );
}

function MetricCard({
  icon,
  title,
  value,
  detail,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          {icon}
        </div>

        <div className="min-w-0">
          <p className="text-sm text-neutral-500">
            {title}
          </p>

          <p className="mt-1 truncate text-2xl font-semibold text-slate-900">
            {value}
          </p>
        </div>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-neutral-400">
        {detail}
      </p>
    </div>
  );
}

function StockDonut({
  total,
  inStock,
  lowStock,
  outOfStock,
  shortage,
}: {
  total: number;
  inStock: number;
  lowStock: number;
  outOfStock: number;
  shortage: number;
}) {
  const safeTotal = Math.max(total, 1);

  const inStockEnd =
    (inStock / safeTotal) * 360;
  const lowStockEnd =
    inStockEnd + (lowStock / safeTotal) * 360;
  const outOfStockEnd =
    lowStockEnd + (outOfStock / safeTotal) * 360;
  const shortageEnd =
    outOfStockEnd + (shortage / safeTotal) * 360;

  const background =
    total === 0
      ? "#e5e7eb"
      : `conic-gradient(
          #059669 0deg ${inStockEnd}deg,
          #f59e0b ${inStockEnd}deg ${lowStockEnd}deg,
          #ef4444 ${lowStockEnd}deg ${outOfStockEnd}deg,
          #be123c ${outOfStockEnd}deg ${shortageEnd}deg
        )`;

  return (
    <div className="mt-7 flex items-center justify-center">
      <div
        className="relative flex h-40 w-40 items-center justify-center rounded-full"
        style={{ background }}
      >
        <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
          <strong className="text-2xl text-slate-900">
            {formatNumber(total)}
          </strong>

          <span className="text-xs text-neutral-500">
            productos
          </span>
        </div>
      </div>
    </div>
  );
}

function StockRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: StockTone;
}) {
  const color = {
    emerald: "bg-emerald-600",
    amber: "bg-amber-500",
    red: "bg-red-500",
    rose: "bg-rose-700",
  }[tone];

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span
          className={`h-2.5 w-2.5 rounded-full ${color}`}
        />
        <span className="text-neutral-600">
          {label}
        </span>
      </div>

      <strong className="text-slate-900">
        {formatNumber(value)}
      </strong>
    </div>
  );
}

function DashboardCard({
  title,
  actionHref,
  actionLabel,
  children,
}: {
  title: string;
  actionHref?: string;
  actionLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-slate-900">
          {title}
        </h2>

        {actionHref && actionLabel ? (
          <Link
            href={actionHref}
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            {actionLabel}
          </Link>
        ) : null}
      </div>

      {children}
    </div>
  );
}

function QuoteRow({
  id,
  client,
  title,
  value,
  status,
}: {
  id: string;
  client: string;
  title: string;
  value: string;
  status: string;
}) {
  return (
    <Link
      href={`/dashboard/quotes/${id}`}
      className="flex items-center justify-between gap-4 py-3 text-sm transition hover:bg-neutral-50"
    >
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-800">
          {client}
        </p>

        <p className="mt-1 truncate text-xs text-neutral-400">
          {status} · {title}
        </p>
      </div>

      <span className="shrink-0 font-medium text-slate-700">
        {value}
      </span>
    </Link>
  );
}

function OperationRow({
  id,
  name,
  client,
  startsAt,
  status,
}: {
  id: string;
  name: string;
  client: string | null;
  startsAt: Date | null;
  status: string;
}) {
  return (
    <Link
      href={`/dashboard/operations/${id}`}
      className="flex gap-3 py-3 transition hover:bg-neutral-50"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
        <CalendarDays size={16} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800">
          {name}
        </p>

        <p className="mt-1 truncate text-xs text-neutral-400">
          {formatOperationDate(startsAt)}
          {client ? ` · ${client}` : ""}
        </p>
      </div>

      <span className="whitespace-nowrap text-xs text-neutral-400">
        {status}
      </span>
    </Link>
  );
}

function AlertRow({
  href,
  title,
  text,
  type,
}: {
  href: string;
  title: string;
  text: string;
  type: AlertTone;
}) {
  const style = {
    danger: "bg-red-50 text-red-600",
    warning: "bg-amber-50 text-amber-600",
    info: "bg-blue-50 text-blue-600",
  }[type];

  return (
    <Link
      href={href}
      className="flex gap-3 rounded-xl border border-neutral-100 p-3 transition hover:border-neutral-200 hover:bg-neutral-50"
    >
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
    </Link>
  );
}

function QuoteTrendChart({
  data,
}: {
  data: {
    date: string;
    label: string;
    amount: number;
  }[];
}) {
  const width = 800;
  const height = 245;
  const horizontalPadding = 8;
  const topPadding = 20;
  const bottomPadding = 28;
  const chartHeight =
    height - topPadding - bottomPadding;

  const maxAmount = Math.max(
    ...data.map((item) => item.amount),
    0
  );

  const points = data.map((item, index) => {
    const x =
      horizontalPadding +
      (index /
        Math.max(data.length - 1, 1)) *
        (width - horizontalPadding * 2);

    const ratio =
      maxAmount === 0
        ? 0
        : item.amount / maxAmount;

    const y =
      topPadding +
      chartHeight -
      ratio * chartHeight;

    return {
      ...item,
      x,
      y,
    };
  });

  const path = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`
    )
    .join(" ");

  const labelIndexes = [0, 7, 14, 21, 29];

  return (
    <div className="h-[270px]">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-full w-full"
        preserveAspectRatio="none"
        role="img"
        aria-label="Monto presupuestado durante los últimos 30 días"
      >
        {[0, 1, 2, 3, 4].map((line) => {
          const y =
            topPadding +
            (line / 4) * chartHeight;

          return (
            <line
              key={line}
              x1="0"
              y1={y}
              x2={width}
              y2={y}
              stroke="#e5e7eb"
              strokeWidth="1"
            />
          );
        })}

        {maxAmount === 0 ? (
          <text
            x={width / 2}
            y={height / 2}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="13"
          >
            Todavía no hay montos presupuestados en este período
          </text>
        ) : (
          <path
            d={path}
            fill="none"
            stroke="#059669"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {labelIndexes.map((index) => {
          const point = points[index];

          if (!point) {
            return null;
          }

          return (
            <text
              key={point.date}
              x={point.x}
              y={height - 5}
              textAnchor={
                index === 0
                  ? "start"
                  : index === 29
                    ? "end"
                    : "middle"
              }
              fill="#94a3b8"
              fontSize="10"
            >
              {point.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function EmptyState({
  text,
}: {
  text: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-neutral-200 px-4 py-8 text-center text-sm text-neutral-400">
      {text}
    </div>
  );
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrency(
  value: number,
  currency: string
) {
  try {
    return new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${formatNumber(value)}`;
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatOperationDate(
  value: Date | null
) {
  if (!value) {
    return "Sin fecha definida";
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(value)
    .replace(".", "");
}

function pluralize(
  value: number,
  singular: string,
  plural: string
) {
  return value === 1 ? singular : plural;
}
