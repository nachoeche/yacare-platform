import type { ModuleKey } from "@/modules/entitlements/catalog";

export type ProviderId = "arca" | "exchange_rates" | "calendar" | "email" | "drive" | "webhooks";
export type ConfigKind = "text" | "url" | "boolean" | "number" | "select";
export type ConfigField = { key: string; label: string; kind: ConfigKind; required?: boolean; maxLength?: number; help?: string; placeholder?: string; options?: readonly { value: string; label: string }[] };
export type IntegrationProvider = {
  id: ProviderId;
  name: string;
  description: string;
  moduleKey: ModuleKey;
  fields: readonly ConfigField[];
};

// CompanyModule gates which providers can even be listed/configured.
// P3.43 is foundation only: no external provider is connected here.
export const PROVIDERS: readonly IntegrationProvider[] = [
  { id: "arca", name: "ARCA", description: "Facturación electrónica y servicios fiscales (conector futuro).", moduleKey: "invoicing", fields: [
    { key: "environment", label: "Ambiente", kind: "select", help: "Homologación permite preparar pruebas; Producción corresponde a comprobantes reales. No establece la conexión.", options: [{ value: "testing", label: "Homologación (pruebas)" }, { value: "production", label: "Producción (real)" }] },
    { key: "pointOfSale", label: "Punto de venta", kind: "number", help: "Número del punto de venta habilitado en ARCA para la empresa. No cargues certificados ni claves aquí.", placeholder: "Ej.: 5" },
  ] },
  { id: "exchange_rates", name: "Cotizaciones", description: "Fuentes externas de tipos de cambio.", moduleKey: "currencies", fields: [
    { key: "source", label: "Fuente de cotizaciones", kind: "text", maxLength: 80, placeholder: "Ej.: BCRA", help: "Nombre de la fuente que usará el futuro conector; escribirlo aquí no activa una consulta automática." },
    { key: "automatic", label: "Solicitar sincronización automática", kind: "boolean", help: "Preferencia para un conector futuro. Todavía no se ejecutan tareas periódicas." },
  ] },
  { id: "calendar", name: "Calendarios", description: "Sincronización de agenda con calendarios externos.", moduleKey: "agenda", fields: [
    { key: "calendarName", label: "Nombre del calendario", kind: "text", maxLength: 100, placeholder: "Ej.: Agenda operativa", help: "Nombre de referencia. Vincular una cuenta de calendario requerirá autorización posteriormente." },
  ] },
  { id: "email", name: "Email", description: "Notificaciones y comunicaciones transaccionales.", moduleKey: "quotes", fields: [
    { key: "senderName", label: "Nombre del remitente", kind: "text", maxLength: 100, placeholder: "Ej.: Administración", help: "Nombre visible en futuros correos enviados desde Yacaré." },
    { key: "replyTo", label: "Dirección para respuestas", kind: "text", maxLength: 150, placeholder: "Ej.: contacto@empresa.com", help: "Correo de respuesta, no la contraseña ni un token del proveedor." },
  ] },
  { id: "drive", name: "Drive", description: "Exportaciones a almacenamiento externo.", moduleKey: "reporting", fields: [
    { key: "folderName", label: "Carpeta de destino", kind: "text", maxLength: 150, placeholder: "Ej.: Documentos Yacaré", help: "Nombre de referencia para exportaciones futuras. La cuenta de Drive se autorizará por separado." },
  ] },
  { id: "webhooks", name: "Webhooks", description: "Eventos salientes (envíos no implementados aún).", moduleKey: "operations", fields: [
    { key: "eventLabel", label: "Nombre de la integración", kind: "text", maxLength: 100, placeholder: "Ej.: ERP externo", help: "Identificador descriptivo para reconocer el destino de los eventos." },
    { key: "enabledEvents", label: "Eventos de interés (referencia)", kind: "text", maxLength: 200, placeholder: "Ej.: presupuesto aceptado", help: "Descripción de eventos deseados. No se envían webhooks hasta implementar su conector." },
  ] },
] as const;

export function findProvider(provider: unknown): IntegrationProvider | undefined {
  return PROVIDERS.find((item) => item.id === provider);
}

export function visibleProviders(enabledModules: readonly string[]) {
  const modules = new Set(enabledModules);
  return PROVIDERS.filter((item) => modules.has(item.moduleKey));
}
