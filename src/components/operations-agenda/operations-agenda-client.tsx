"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  PackageCheck,
  RotateCcw,
  UserRound,
} from "lucide-react";

 type AgendaView = "DAY" | "WEEK" | "MONTH";
 type AgendaEventType = "OPERATION_START" | "DELIVERY" | "EVENT" | "PICKUP";
 type AgendaEvent = {
  id: string;
  type: AgendaEventType;
  at: string;
  actualAt: string | null;
  operationId: string;
  operationName: string;
  operationType: string;
  operationStatus: string;
  client: { id: string; name: string } | null;
  responsibleName: string | null;
  location: string | null;
};

type Props = {
  clients: { id: string; name: string }[];
  responsibleNames: string[];
};

const statusOptions = [
  ["ALL", "Todos los estados"],
  ["DRAFT", "Borrador"],
  ["PLANNED", "Planificada"],
  ["IN_PREPARATION", "En preparación"],
  ["IN_PROGRESS", "En curso"],
  ["COMPLETED", "Completada"],
  ["CANCELLED", "Cancelada"],
] as const;

const typeOptions = [
  ["ALL", "Todos los tipos"],
  ["EVENT", "Evento"],
  ["SALE", "Venta"],
  ["ORDER", "Pedido"],
  ["RENTAL", "Alquiler"],
  ["SERVICE", "Servicio"],
  ["INTERNAL", "Interna"],
  ["OTHER", "Otra"],
] as const;

const eventLabels: Record<AgendaEventType, string> = {
  OPERATION_START: "Inicio operación",
  DELIVERY: "Entrega",
  EVENT: "Evento",
  PICKUP: "Retiro",
};

export function OperationsAgendaClient({ clients, responsibleNames }: Props) {
  const [view, setView] = useState<AgendaView>("MONTH");
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [clientId, setClientId] = useState("ALL");
  const [responsibleName, setResponsibleName] = useState("ALL");

  const range = useMemo(() => getVisibleRange(anchor, view), [anchor, view]);

  const loadEvents = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        from: range.from.toISOString(),
        to: range.to.toISOString(),
        status,
        type,
        clientId,
        responsibleName,
      });
      const response = await fetch(`/api/operations/agenda?${params.toString()}`, { signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo cargar la agenda.");
      if (!signal.aborted) setEvents(data.events ?? []);
    } catch (err) {
      if (!signal.aborted) setError(err instanceof Error ? err.message : "No se pudo cargar la agenda.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [range.from, range.to, status, type, clientId, responsibleName]);

  useEffect(() => {
    const controller = new AbortController();
    void loadEvents(controller.signal);
    return () => controller.abort();
  }, [loadEvents]);

  const days = useMemo(() => enumerateDays(range.from, range.to), [range.from, range.to]);
  const eventsByDay = useMemo(() => {
    const map = new Map<string, AgendaEvent[]>();
    for (const event of events) {
      const key = dayKey(new Date(event.at));
      const list = map.get(key) ?? [];
      list.push(event);
      map.set(key, list);
    }
    return map;
  }, [events]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <CalendarDays className="h-4 w-4" />
            Operaciones
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">Agenda operativa</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Calendario derivado de Operaciones. No crea eventos paralelos ni duplica fechas de negocio.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["DAY", "WEEK", "MONTH"] as AgendaView[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setView(item)}
              className={`rounded-xl px-4 py-2 text-sm font-medium ${view === item ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-700"}`}
            >
              {item === "DAY" ? "Día" : item === "WEEK" ? "Semana" : "Mes"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-2 xl:grid-cols-4">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
          {statusOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className={selectClass}>
          {typeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={selectClass}>
          <option value="ALL">Todos los clientes</option>
          {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
        </select>
        <select value={responsibleName} onChange={(e) => setResponsibleName(e.target.value)} className={selectClass}>
          <option value="ALL">Todos los responsables</option>
          {responsibleNames.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setAnchor(shiftAnchor(anchor, view, -1))} className={iconButtonClass} aria-label="Anterior">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setAnchor(startOfDay(new Date()))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700">
              Hoy
            </button>
            <button type="button" onClick={() => setAnchor(shiftAnchor(anchor, view, 1))} className={iconButtonClass} aria-label="Siguiente">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="text-sm font-semibold text-slate-900">{rangeLabel(anchor, view)}</div>
        </div>

        {error ? <div className="p-6 text-sm text-red-600">{error}</div> : null}
        {loading ? <div className="p-8 text-center text-sm text-slate-500">Cargando agenda…</div> : null}

        {!loading && !error && view === "DAY" ? (
          <DayList day={days[0]} events={eventsByDay.get(dayKey(days[0])) ?? []} />
        ) : null}

        {!loading && !error && view === "WEEK" ? (
          <div className="grid min-w-[900px] grid-cols-7 overflow-x-auto">
            {days.map((day) => <DayColumn key={dayKey(day)} day={day} events={eventsByDay.get(dayKey(day)) ?? []} />)}
          </div>
        ) : null}

        {!loading && !error && view === "MONTH" ? (
          <div className="grid min-w-[980px] grid-cols-7 overflow-x-auto">
            {days.map((day) => (
              <MonthCell
                key={dayKey(day)}
                day={day}
                inCurrentMonth={day.getMonth() === anchor.getMonth()}
                events={eventsByDay.get(dayKey(day)) ?? []}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function DayList({ day, events }: { day: Date; events: AgendaEvent[] }) {
  return (
    <div className="p-5">
      <div className="mb-4 text-sm font-semibold text-slate-900">{formatLongDate(day)}</div>
      {events.length === 0 ? <EmptyDay /> : <div className="space-y-3">{events.map((event) => <EventCard key={event.id} event={event} />)}</div>}
    </div>
  );
}

function DayColumn({ day, events }: { day: Date; events: AgendaEvent[] }) {
  return (
    <div className="min-h-[420px] border-r border-slate-100 p-3 last:border-r-0">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{formatWeekday(day)}</div>
      <div className="mb-3 text-2xl font-semibold text-slate-950">{day.getDate()}</div>
      <div className="space-y-2">{events.map((event) => <CompactEvent key={event.id} event={event} />)}</div>
    </div>
  );
}

function MonthCell({ day, events, inCurrentMonth }: { day: Date; events: AgendaEvent[]; inCurrentMonth: boolean }) {
  return (
    <div className={`min-h-[145px] border-b border-r border-slate-100 p-2 ${inCurrentMonth ? "bg-white" : "bg-slate-50"}`}>
      <div className={`mb-2 text-xs font-semibold ${inCurrentMonth ? "text-slate-800" : "text-slate-400"}`}>{day.getDate()}</div>
      <div className="space-y-1">{events.slice(0, 4).map((event) => <CompactEvent key={event.id} event={event} />)}</div>
      {events.length > 4 ? <div className="mt-1 text-xs text-slate-500">+{events.length - 4} más</div> : null}
    </div>
  );
}

function EventCard({ event }: { event: AgendaEvent }) {
  return (
    <Link href={`/dashboard/operations/${event.operationId}`} className="block rounded-xl border border-slate-200 p-4 transition hover:border-slate-300 hover:bg-slate-50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <EventIcon type={event.type} /> {eventLabels[event.type]}
          </div>
          <div className="mt-1 font-semibold text-slate-950">{event.operationName}</div>
        </div>
        <div className="text-sm font-semibold text-slate-700">{formatTime(new Date(event.at))}</div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
        {event.client ? <span>{event.client.name}</span> : null}
        {event.responsibleName ? <span className="flex items-center gap-1"><UserRound className="h-3.5 w-3.5" />{event.responsibleName}</span> : null}
        {event.location ? <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{event.location}</span> : null}
        {event.type === "DELIVERY" && event.actualAt ? <span>Entrega real: {formatShortDateTime(new Date(event.actualAt))}</span> : null}
      </div>
    </Link>
  );
}

function CompactEvent({ event }: { event: AgendaEvent }) {
  return (
    <Link href={`/dashboard/operations/${event.operationId}`} title={`${eventLabels[event.type]} · ${event.operationName}`} className="block rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs hover:bg-slate-50">
      <div className="truncate font-semibold text-slate-800">{formatTime(new Date(event.at))} · {eventLabels[event.type]}</div>
      <div className="truncate text-slate-500">{event.operationName}</div>
    </Link>
  );
}

function EventIcon({ type }: { type: AgendaEventType }) {
  if (type === "DELIVERY") return <PackageCheck className="h-3.5 w-3.5" />;
  if (type === "PICKUP") return <RotateCcw className="h-3.5 w-3.5" />;
  return <CalendarDays className="h-3.5 w-3.5" />;
}

function EmptyDay() {
  return <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">No hay eventos operativos para este día.</div>;
}

function getVisibleRange(anchor: Date, view: AgendaView) {
  if (view === "DAY") {
    const from = startOfDay(anchor);
    return { from, to: addDays(from, 1) };
  }
  if (view === "WEEK") {
    const from = startOfWeek(anchor);
    return { from, to: addDays(from, 7) };
  }
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const from = startOfWeek(first);
  return { from, to: addDays(from, 42) };
}

function enumerateDays(from: Date, to: Date) {
  const result: Date[] = [];
  for (let current = new Date(from); current < to; current = addDays(current, 1)) result.push(current);
  return result;
}
function startOfDay(value: Date) { return new Date(value.getFullYear(), value.getMonth(), value.getDate()); }
function startOfWeek(value: Date) {
  const day = value.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(startOfDay(value), diff);
}
function addDays(value: Date, amount: number) { const next = new Date(value); next.setDate(next.getDate() + amount); return next; }
function shiftAnchor(value: Date, view: AgendaView, direction: number) {
  if (view === "DAY") return addDays(value, direction);
  if (view === "WEEK") return addDays(value, direction * 7);
  return new Date(value.getFullYear(), value.getMonth() + direction, 1);
}
function dayKey(value: Date) { return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`; }
function formatTime(value: Date) { return new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit" }).format(value); }
function formatShortDateTime(value: Date) { return new Intl.DateTimeFormat("es-AR", { day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit" }).format(value); }
function formatLongDate(value: Date) { return new Intl.DateTimeFormat("es-AR", { weekday:"long", day:"numeric", month:"long", year:"numeric" }).format(value); }
function formatWeekday(value: Date) { return new Intl.DateTimeFormat("es-AR", { weekday:"short" }).format(value); }
function rangeLabel(value: Date, view: AgendaView) {
  if (view === "DAY") return formatLongDate(value);
  if (view === "WEEK") {
    const from = startOfWeek(value); const to = addDays(from, 6);
    return `${new Intl.DateTimeFormat("es-AR", { day:"numeric", month:"short" }).format(from)} — ${new Intl.DateTimeFormat("es-AR", { day:"numeric", month:"short", year:"numeric" }).format(to)}`;
  }
  return new Intl.DateTimeFormat("es-AR", { month:"long", year:"numeric" }).format(value);
}

const selectClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-slate-400";
const iconButtonClass = "rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50";
