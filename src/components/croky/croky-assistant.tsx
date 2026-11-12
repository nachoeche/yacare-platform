"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, ChevronDown, ExternalLink, MessageCircle, RotateCcw, Send, ShieldCheck, Sparkles, X } from "lucide-react";

type Reply = { body: string; href?: string; link?: string };
type ChatMessage = { id: number; from: "visitor" | "croky"; text: string; href?: string; link?: string };

type Topic = { words: string[]; answer: string; href?: string; link?: string; suggestions?: string[] };

const topics: Topic[] = [
  { words: ["presupuesto", "cotización comercial", "cotizar evento", "propuesta"], answer: "Desde Presupuestos podés crear propuestas para clientes, usar packs, revisar costos y márgenes, y generar el PDF comercial. Los valores concretos se consultan en el presupuesto, no en este chat.", href: "/dashboard/quotes", link: "Abrir Presupuestos" },
  { words: ["cliente", "contacto", "cuit"], answer: "En Clientes podés consultar y mantener la información comercial de cada cliente, según tus permisos.", href: "/dashboard/clients", link: "Abrir Clientes" },
  { words: ["pack", "menú", "menu"], answer: "Un pack es una combinación reutilizable de productos, servicios y recursos. Podés partir de un pack y adaptarlo dentro de un presupuesto sin modificar el original.", href: "/dashboard/packs", link: "Abrir Menús y Packs" },
  { words: ["inventario", "stock", "producto", "depósito", "deposito"], answer: "Yacaré separa las reservas comerciales de los movimientos físicos. En Stock podés consultar existencias y movimientos, siempre según los permisos de tu empresa.", href: "/dashboard/stock", link: "Abrir Stock" },
  { words: ["operación", "operacion", "agenda", "evento", "logística", "logistica", "entrega"], answer: "Las Operaciones reúnen la ejecución del evento: fechas, preparación, entregas y seguimiento. También podés consultar la agenda operativa.", href: "/dashboard/operations", link: "Abrir Operaciones" },
  { words: ["proveedor", "compra", "gasto", "factura"], answer: "Yacaré cuenta con módulos para gestionar proveedores, compras, gastos y facturación. Cada opción se muestra de acuerdo con los módulos habilitados y tus permisos.", href: "/dashboard/suppliers", link: "Abrir Proveedores" },
  { words: ["moneda", "tipo de cambio", "dólar", "dolar", "bcra", "frankfurter"], answer: "En Monedas podés cargar cotizaciones manuales o utilizar proveedores públicos configurados. Las cotizaciones históricas de documentos emitidos se mantienen congeladas.", href: "/dashboard/currencies", link: "Abrir Monedas" },
  { words: ["integración", "integracion", "arca", "drive", "credencial", "webhook"], answer: "El Centro de Integraciones reúne las configuraciones de servicios externos. Algunas conexiones todavía se encuentran en preparación: tener credenciales guardadas no significa que el conector esté activo.", href: "/dashboard/integrations", link: "Abrir Integraciones" },
  { words: ["dashboard", "widget", "inicio", "personalizar"], answer: "Tu inicio es personalizable: podés agregar widgets autorizados, cambiarles el tamaño y ordenarlos. El diseño se conserva por usuario y empresa.", href: "/dashboard", link: "Ir a Inicio" },
  { words: ["dark", "oscuro", "claro", "tema", "apariencia"], answer: "Podés alternar claro y oscuro desde el switch de la aplicación. En Mi perfil también está disponible la opción Sistema.", href: "/dashboard/profile", link: "Abrir Mi perfil" },
  { words: ["permiso", "rol", "usuario", "empresa", "seguridad"], answer: "Yacaré separa la información por empresa y restringe las operaciones según roles, permisos y módulos habilitados. Este chat de demostración no consulta información privada.", href: "/dashboard/settings/users", link: "Administrar usuarios" },
];

function normalize(value: string): string {
  return value.toLocaleLowerCase("es-AR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function suggestions(pathname: string): string[] {
  if (pathname.includes("/quotes")) return ["¿Cómo creo un presupuesto?", "¿Qué es un pack?", "¿Dónde veo los clientes?"];
  if (pathname.includes("/operations")) return ["¿Cómo funcionan las operaciones?", "¿Dónde veo stock?", "¿Cómo uso la agenda?"];
  if (pathname.includes("/integrations")) return ["¿Qué es Integration Center?", "¿ARCA ya está conectada?", "¿Cómo se protegen las credenciales?"];
  if (pathname.includes("/currencies")) return ["¿Cómo funcionan las cotizaciones?", "¿Qué es BCRA?", "¿Se modifica el histórico?"];
  return ["¿Qué puedo hacer en Yacaré?", "¿Cómo creo un presupuesto?", "¿Cómo personalizo mi dashboard?"];
}

function replyFor(query: string): Reply {
  const normalized = normalize(query);
  if (/^(hola|buenas|hey|buen dia)/.test(normalized)) return { body: "¡Hola! Soy Croky, tu guía de Yacaré. Puedo explicarte funciones del sistema y mostrarte dónde encontrarlas." };
  if (/que puedo hacer|para que sirve|que es yacare|funcionalidades/.test(normalized)) return { body: "Yacaré centraliza clientes, catálogo, packs, presupuestos, operaciones, stock, compras, facturación y reportes, según los módulos que tenga habilitados cada empresa. ¿Qué parte te gustaría conocer?", href: "/dashboard", link: "Explorar Inicio" };
  for (const topic of topics) {
    if (topic.words.some((word) => normalized.includes(normalize(word)))) {
      return { body: topic.answer, href: topic.href, link: topic.link };
    }
  }
  return { body: "En esta demostración puedo orientarte sobre las funciones de Yacaré, pero todavía no tengo un modelo de IA conectado ni acceso a datos en tiempo real. Probá consultarme por presupuestos, stock, operaciones o integraciones." };
}

let nextMessageId = 1;
const greeting = "¡Hola! Soy Croky 🐊. Estoy acá para ayudarte a conocer Yacaré. ¿Qué te gustaría explorar?";

export function CrokyAssistant({ initialOpen = false }: { initialOpen?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(initialOpen);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 0, from: "croky", text: greeting }]);
  const scrollEndRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open) {
      textRef.current?.focus();
      scrollEndRef.current?.scrollIntoView({ block: "end" });
    }
  }, [open, messages.length]);

  useEffect(() => {
    if (!open) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  function send(value = input) {
    const text = value.trim().slice(0, 500);
    if (!text) return;
    const response = replyFor(text);
    const visitorMessage: ChatMessage = { id: nextMessageId++, from: "visitor", text };
    const crokyMessage: ChatMessage = {
      id: nextMessageId++,
      from: "croky",
      text: response.body,
      href: response.href,
      link: response.link,
    };
    setMessages((previous) => [...previous, visitorMessage, crokyMessage].slice(-41));
    setInput("");
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[70]" aria-label="Asistente Croky">
      {open && (
        <section
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label="Chat de Croky"
          className="pointer-events-auto absolute bottom-20 right-3 flex h-[min(580px,calc(100dvh-112px))] w-[min(395px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-border bg-surface text-foreground shadow-2xl sm:bottom-24 sm:right-6"
        >
          <header className="flex shrink-0 items-center justify-between bg-[#063b30] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-white/15 text-xl" aria-hidden="true">🐊</div>
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold">Croky <Sparkles size={13} className="text-emerald-200" /></div>
                <p className="text-[11px] text-emerald-100/85">Asistente de Yacaré · Demostración</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setMessages([{ id: nextMessageId++, from: "croky", text: greeting }])} className="rounded-lg p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white" title="Reiniciar conversación" aria-label="Reiniciar conversación"><RotateCcw size={16} /></button>
              <button type="button" onClick={() => { setOpen(false); triggerRef.current?.focus(); }} className="rounded-lg p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white" title="Cerrar chat" aria-label="Cerrar chat"><X size={18} /></button>
            </div>
          </header>
          <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
            <ShieldCheck size={14} className="shrink-0 text-emerald-600" />
            Guía de demostración. No consulta ni modifica datos reales.
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" role="log" aria-live="polite" aria-relevant="additions text">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.from === "visitor" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${message.from === "visitor" ? "rounded-br-sm bg-emerald-700 text-white" : "rounded-bl-sm border border-border bg-muted/60 text-foreground"}`}>
                  <p className="whitespace-pre-wrap">{message.text}</p>
                  {message.from === "croky" && message.href && <Link href={message.href} onClick={() => setOpen(false)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 underline-offset-2 hover:underline dark:text-emerald-300">{message.link ?? "Abrir módulo"}<ExternalLink size={12} /></Link>}
                </div>
              </div>
            ))}
            <div ref={scrollEndRef} />
          </div>
          {messages.length <= 3 && <div className="flex shrink-0 gap-2 overflow-x-auto border-t border-border px-3 py-2" aria-label="Preguntas sugeridas">
            {suggestions(pathname).map((question) => <button key={question} type="button" onClick={() => send(question)} className="shrink-0 rounded-full border border-emerald-700/25 bg-emerald-500/5 px-3 py-1.5 text-xs text-foreground transition hover:bg-emerald-500/15">{question}</button>)}
          </div>}
          <form className="flex shrink-0 items-center gap-2 border-t border-border bg-surface px-3 py-3" onSubmit={(event) => { event.preventDefault(); send(); }}>
            <label htmlFor="croky-message" className="sr-only">Escribí tu consulta</label>
            <input ref={textRef} id="croky-message" value={input} onChange={(event) => setInput(event.target.value)} maxLength={500} placeholder="Preguntale a Croky..." className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-emerald-600" />
            <button type="submit" disabled={!input.trim()} className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Enviar mensaje"><Send size={17} /></button>
          </form>
        </section>
      )}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        className="pointer-events-auto absolute bottom-4 right-4 flex items-center gap-2 rounded-full border border-emerald-400/30 bg-[#063b30] px-4 py-3 text-sm font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#09513f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:bottom-6 sm:right-6"
        aria-label={open ? "Ocultar asistente Croky" : "Abrir asistente Croky"}
        aria-expanded={open}
      >
        {open ? <ChevronDown size={20} /> : <MessageCircle size={20} />}
        <span>Croky</span>
        {!open && <span className="flex size-1.5 rounded-full bg-emerald-300" aria-hidden="true" />}
      </button>
    </div>
  );
}
