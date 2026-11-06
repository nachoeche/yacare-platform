export const PERMISSIONS = {
  DASHBOARD_READ: "dashboard.read",

  CLIENTS_READ: "clients.read",
  CLIENTS_CREATE: "clients.create",
  CLIENTS_UPDATE: "clients.update",
  CLIENTS_DELETE: "clients.delete",

  CATALOG_READ: "catalog.read",
  CATALOG_CREATE: "catalog.create",
  CATALOG_UPDATE: "catalog.update",
  CATALOG_DELETE: "catalog.delete",
  CATALOG_IMPORT: "catalog.import",

  RESOURCES_READ: "resources.read",
  RESOURCES_CREATE: "resources.create",
  RESOURCES_UPDATE: "resources.update",
  RESOURCES_DELETE: "resources.delete",
  RESOURCES_IMPORT: "resources.import",

  EMPLOYEES_READ: "employees.read",
  EMPLOYEES_CREATE: "employees.create",
  EMPLOYEES_UPDATE: "employees.update",
  EMPLOYEES_DELETE: "employees.delete",

  CARRIERS_READ: "carriers.read",
  CARRIERS_CREATE: "carriers.create",
  CARRIERS_UPDATE: "carriers.update",
  CARRIERS_DELETE: "carriers.delete",

  SUPPLIERS_READ: "suppliers.read",
  SUPPLIERS_CREATE: "suppliers.create",
  SUPPLIERS_UPDATE: "suppliers.update",
  SUPPLIERS_DELETE: "suppliers.delete",

  PURCHASING_READ: "purchasing.read",
  PURCHASING_CREATE: "purchasing.create",
  PURCHASING_UPDATE: "purchasing.update",
  PURCHASING_RECEIVE: "purchasing.receive",

  EXPENSES_READ: "expenses.read",
  EXPENSES_CREATE: "expenses.create",
  EXPENSES_UPDATE: "expenses.update",
  EXPENSES_PAY: "expenses.pay",

  ACCOUNTS_PAYABLE_READ: "accounts_payable.read",

  PAYMENTS_READ: "payments.read",
  PAYMENTS_CREATE: "payments.create",
  PAYMENTS_VOID: "payments.void",
  GUARANTEES_MANAGE: "guarantees.manage",

  INVOICES_READ: "invoices.read",
  INVOICES_CREATE: "invoices.create",
  INVOICES_UPDATE: "invoices.update",
  INVOICES_ISSUE: "invoices.issue",
  INVOICES_CANCEL: "invoices.cancel",

  CURRENT_ACCOUNTS_READ: "current_accounts.read",
  CURRENT_ACCOUNTS_ADJUST: "current_accounts.adjust",

  CURRENCIES_READ: "currencies.read",
  CURRENCIES_MANAGE: "currencies.manage",

  PROFITABILITY_READ: "profitability.read",

  PRICING_READ: "pricing.read",
  PRICING_MANAGE: "pricing.manage",

  SUBRENTALS_READ: "subrentals.read",
  SUBRENTALS_MANAGE: "subrentals.manage",

  LOGISTICS_READ: "logistics.read",
  LOGISTICS_PREPARE: "logistics.prepare",

  DELIVERY_NOTES_READ: "delivery_notes.read",
  DELIVERY_NOTES_CREATE: "delivery_notes.create",
  DELIVERY_NOTES_UPDATE: "delivery_notes.update",
  DELIVERY_NOTES_CONFIRM: "delivery_notes.confirm",
  DELIVERY_NOTES_VOID: "delivery_notes.void",

  RETURNS_READ: "returns.read",
  RETURNS_REGISTER: "returns.register",
  RETURNS_MANAGE: "returns.manage",

  AGENDA_READ: "agenda.read",

  REPORTING_READ: "reporting.read",

  DOCUMENTS_READ: "documents.read",
  DOCUMENTS_MANAGE: "documents.manage",

  PACKS_READ: "packs.read",
  PACKS_CREATE: "packs.create",
  PACKS_UPDATE: "packs.update",
  PACKS_DELETE: "packs.delete",

  INVENTORY_READ: "inventory.read",
  INVENTORY_ADJUST: "inventory.adjust",

  QUOTES_READ: "quotes.read",
  QUOTES_CREATE: "quotes.create",
  QUOTES_UPDATE: "quotes.update",
  QUOTES_DELETE: "quotes.delete",
  QUOTES_APPROVE: "quotes.approve",

  OPERATIONS_READ: "operations.read",
  OPERATIONS_CREATE: "operations.create",
  OPERATIONS_UPDATE: "operations.update",
  OPERATIONS_DELETE: "operations.delete",
  OPERATIONS_CONFIRM: "operations.confirm",

  USERS_READ: "users.read",
  USERS_INVITE: "users.invite",
  USERS_MANAGE: "users.manage",

  ROLES_READ: "roles.read",
  ROLES_MANAGE: "roles.manage",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type PermissionSensitivity = "standard" | "sensitive";

export const PERMISSION_DEFINITIONS: ReadonlyArray<{
  key: PermissionKey;
  name: string;
  description: string;
  sensitivity?: PermissionSensitivity;
}> = [
  { key: PERMISSIONS.DASHBOARD_READ, name: "Ver dashboard", description: "Acceder al dashboard general de la empresa." },
  { key: PERMISSIONS.CLIENTS_READ, name: "Ver clientes", description: "Permite consultar clientes y sus datos comerciales principales." },
  { key: PERMISSIONS.CLIENTS_CREATE, name: "Crear clientes", description: "Permite registrar nuevos clientes dentro de la empresa." },
  { key: PERMISSIONS.CLIENTS_UPDATE, name: "Editar clientes", description: "Permite editar datos comerciales y de contacto de clientes." },
  { key: PERMISSIONS.CLIENTS_DELETE, name: "Eliminar clientes", description: "Eliminar clientes cuando las reglas de negocio lo permitan." },
  { key: PERMISSIONS.CATALOG_READ, name: "Ver catálogo", description: "Consultar productos, servicios y categorías." },
  { key: PERMISSIONS.CATALOG_CREATE, name: "Crear catálogo", description: "Crear productos, servicios y categorías." },
  { key: PERMISSIONS.CATALOG_UPDATE, name: "Editar catálogo", description: "Modificar productos y servicios." },
  { key: PERMISSIONS.CATALOG_DELETE, name: "Eliminar catálogo", description: "Eliminar elementos del catálogo cuando corresponda." },
  { key: PERMISSIONS.CATALOG_IMPORT, name: "Importar catálogo", description: "Ejecutar importaciones masivas de catálogo." },
  { key: PERMISSIONS.RESOURCES_READ, name: "Ver recursos", description: "Permite consultar recursos operativos, capacidad y disponibilidad configurada." },
  { key: PERMISSIONS.RESOURCES_CREATE, name: "Crear recursos", description: "Permite registrar nuevos recursos operativos." },
  { key: PERMISSIONS.RESOURCES_UPDATE, name: "Editar recursos", description: "Permite editar recursos, capacidad, costos y configuración operativa." },
  { key: PERMISSIONS.RESOURCES_DELETE, name: "Eliminar recursos", description: "Eliminar recursos cuando corresponda." },
  { key: PERMISSIONS.RESOURCES_IMPORT, name: "Importar recursos", description: "Ejecutar importaciones masivas de recursos." },
  { key: PERMISSIONS.EMPLOYEES_READ, name: "Ver empleados", description: "Consultar empleados y legajos." },
  { key: PERMISSIONS.EMPLOYEES_CREATE, name: "Crear empleados", description: "Crear empleados y legajos." },
  { key: PERMISSIONS.EMPLOYEES_UPDATE, name: "Editar empleados", description: "Modificar empleados, datos bancarios y documentación." },
  { key: PERMISSIONS.EMPLOYEES_DELETE, name: "Eliminar empleados", description: "Eliminar empleados cuando no poseen historial operativo." },
  { key: PERMISSIONS.CARRIERS_READ, name: "Ver transportistas", description: "Consultar transportistas y vehículos." },
  { key: PERMISSIONS.CARRIERS_CREATE, name: "Crear transportistas", description: "Crear transportistas y vehículos." },
  { key: PERMISSIONS.CARRIERS_UPDATE, name: "Editar transportistas", description: "Modificar transportistas, vehículos y datos de pago." },
  { key: PERMISSIONS.CARRIERS_DELETE, name: "Eliminar transportistas", description: "Eliminar transportistas y vehículos cuando no poseen historial operativo." },
  { key: PERMISSIONS.SUPPLIERS_READ, name: "Ver proveedores", description: "Consultar proveedores y contactos." },
  { key: PERMISSIONS.SUPPLIERS_CREATE, name: "Crear proveedores", description: "Crear proveedores y contactos." },
  { key: PERMISSIONS.SUPPLIERS_UPDATE, name: "Editar proveedores", description: "Modificar proveedores, contactos y datos bancarios." },
  { key: PERMISSIONS.SUPPLIERS_DELETE, name: "Eliminar proveedores", description: "Eliminar proveedores cuando no poseen historial asociado." },
  { key: PERMISSIONS.PURCHASING_READ, name: "Ver compras", description: "Consultar órdenes de compra y recepciones." },
  { key: PERMISSIONS.PURCHASING_CREATE, name: "Crear compras", description: "Crear órdenes de compra y recepciones." },
  { key: PERMISSIONS.PURCHASING_UPDATE, name: "Editar compras", description: "Editar y enviar órdenes de compra." },
  { key: PERMISSIONS.PURCHASING_RECEIVE, name: "Confirmar recepciones", description: "Confirmar recepciones físicas e impactar stock.", sensitivity: "sensitive" },
  { key: PERMISSIONS.EXPENSES_READ, name: "Ver gastos", description: "Consultar gastos, categorías, recurrencias y pagos." },
  { key: PERMISSIONS.EXPENSES_CREATE, name: "Crear gastos", description: "Crear gastos y gastos recurrentes." },
  { key: PERMISSIONS.EXPENSES_UPDATE, name: "Editar gastos", description: "Modificar, clasificar y anular gastos y recurrencias." },
  { key: PERMISSIONS.EXPENSES_PAY, name: "Registrar pagos de gastos", description: "Registrar pagos parciales o totales sobre gastos.", sensitivity: "sensitive" },
  { key: PERMISSIONS.ACCOUNTS_PAYABLE_READ, name: "Ver cuentas por pagar", description: "Consultar obligaciones con proveedores, saldos y vencimientos." },
  { key: PERMISSIONS.PAYMENTS_READ, name: "Ver cobros y garantías", description: "Consultar cobros comerciales y garantías." },
  { key: PERMISSIONS.PAYMENTS_CREATE, name: "Registrar cobros", description: "Registrar señas, pagos parciales, pagos totales, fletes y otros cobros." },
  { key: PERMISSIONS.PAYMENTS_VOID, name: "Anular cobros", description: "Anular cobros comerciales conservando trazabilidad histórica.", sensitivity: "sensitive" },
  { key: PERMISSIONS.GUARANTEES_MANAGE, name: "Gestionar garantías", description: "Registrar, reintegrar y retener garantías.", sensitivity: "sensitive" },
  { key: PERMISSIONS.INVOICES_READ, name: "Ver facturación", description: "Consultar facturas administrativas y sus saldos." },
  { key: PERMISSIONS.INVOICES_CREATE, name: "Crear facturas", description: "Crear facturas administrativas en borrador." },
  { key: PERMISSIONS.INVOICES_UPDATE, name: "Editar facturas", description: "Modificar facturas administrativas mientras permanezcan en borrador." },
  { key: PERMISSIONS.INVOICES_ISSUE, name: "Emitir facturas", description: "Emitir facturas administrativas y congelar su composición.", sensitivity: "sensitive" },
  { key: PERMISSIONS.INVOICES_CANCEL, name: "Cancelar facturas", description: "Cancelar facturas administrativas preservando trazabilidad.", sensitivity: "sensitive" },
  { key: PERMISSIONS.CURRENT_ACCOUNTS_READ, name: "Ver cuenta corriente", description: "Consultar el ledger y saldo de clientes." },
  { key: PERMISSIONS.CURRENT_ACCOUNTS_ADJUST, name: "Ajustar cuenta corriente", description: "Registrar créditos, débitos y ajustes manuales auditables.", sensitivity: "sensitive" },
  { key: PERMISSIONS.CURRENCIES_READ, name: "Ver monedas", description: "Consultar monedas y cotizaciones históricas." },
  { key: PERMISSIONS.CURRENCIES_MANAGE, name: "Gestionar monedas", description: "Crear monedas y registrar cotizaciones históricas.", sensitivity: "sensitive" },
  { key: PERMISSIONS.PROFITABILITY_READ, name: "Ver rentabilidad", description: "Consultar rentabilidad por operación, cliente, producto y período." },
  { key: PERMISSIONS.PRICING_READ, name: "Ver tarifas", description: "Permite consultar listas de precios, períodos y tarifas configuradas." },
  { key: PERMISSIONS.PRICING_MANAGE, name: "Administrar tarifas", description: "Permite crear y modificar listas, períodos y tarifas aplicables.", sensitivity: "sensitive" },
  { key: PERMISSIONS.SUBRENTALS_READ, name: "Ver subalquileres", description: "Permite consultar capacidad temporal contratada a terceros y sus estados." },
  { key: PERMISSIONS.SUBRENTALS_MANAGE, name: "Administrar subalquileres", description: "Permite crear, editar, confirmar, cancelar y completar subalquileres.", sensitivity: "sensitive" },
  { key: PERMISSIONS.LOGISTICS_READ, name: "Ver preparación logística", description: "Permite consultar el avance de preparación de materiales por operación." },
  { key: PERMISSIONS.LOGISTICS_PREPARE, name: "Preparar operaciones", description: "Permite iniciar preparación y registrar cantidades preparadas.", sensitivity: "sensitive" },
  { key: PERMISSIONS.DELIVERY_NOTES_READ, name: "Ver remitos", description: "Permite consultar remitos, entregas y sus documentos asociados." },
  { key: PERMISSIONS.DELIVERY_NOTES_CREATE, name: "Generar remitos", description: "Permite generar nuevos remitos desde operaciones habilitadas." },
  { key: PERMISSIONS.DELIVERY_NOTES_UPDATE, name: "Editar remitos", description: "Permite modificar datos y cantidades de remitos antes de su entrega." },
  { key: PERMISSIONS.DELIVERY_NOTES_CONFIRM, name: "Confirmar entregas", description: "Permite confirmar la salida física de mercadería e impactar inventario.", sensitivity: "sensitive" },
  { key: PERMISSIONS.DELIVERY_NOTES_VOID, name: "Anular remitos", description: "Permite anular remitos emitidos cuando las reglas del sistema lo permiten.", sensitivity: "sensitive" },
  { key: PERMISSIONS.RETURNS_READ, name: "Ver devoluciones", description: "Permite consultar devoluciones e inventario fuera de servicio." },
  { key: PERMISSIONS.RETURNS_REGISTER, name: "Registrar devoluciones", description: "Permite registrar cantidades devueltas, dañadas o perdidas.", sensitivity: "sensitive" },
  { key: PERMISSIONS.RETURNS_MANAGE, name: "Gestionar daños y pérdidas", description: "Permite iniciar reparaciones, reingresar unidades y dar bajas por pérdida.", sensitivity: "sensitive" },
  { key: PERMISSIONS.AGENDA_READ, name: "Ver agenda operativa", description: "Permite consultar la planificación de operaciones, entregas y retiros." },
  { key: PERMISSIONS.REPORTING_READ, name: "Ver reportes", description: "Consultar y exportar reportes autorizados de la empresa." },
  { key: PERMISSIONS.DOCUMENTS_READ, name: "Ver documentos privados", description: "Consultar y descargar documentos privados autorizados." },
  { key: PERMISSIONS.DOCUMENTS_MANAGE, name: "Gestionar documentos privados", description: "Subir y eliminar documentos privados autorizados.", sensitivity: "sensitive" },
  { key: PERMISSIONS.PACKS_READ, name: "Ver packs", description: "Permite consultar packs y su composición reutilizable." },
  { key: PERMISSIONS.PACKS_CREATE, name: "Crear packs", description: "Permite crear nuevos packs reutilizables." },
  { key: PERMISSIONS.PACKS_UPDATE, name: "Editar packs", description: "Modificar packs y su composición." },
  { key: PERMISSIONS.PACKS_DELETE, name: "Eliminar packs", description: "Eliminar packs cuando corresponda." },
  { key: PERMISSIONS.INVENTORY_READ, name: "Ver stock", description: "Consultar stock y movimientos." },
  { key: PERMISSIONS.INVENTORY_ADJUST, name: "Ajustar stock", description: "Registrar movimientos y ajustes de inventario.", sensitivity: "sensitive" },
  { key: PERMISSIONS.QUOTES_READ, name: "Ver presupuestos", description: "Permite consultar presupuestos, estados y composición comercial." },
  { key: PERMISSIONS.QUOTES_CREATE, name: "Crear presupuestos", description: "Permite crear nuevos presupuestos para clientes." },
  { key: PERMISSIONS.QUOTES_UPDATE, name: "Editar presupuestos", description: "Modificar presupuestos y su composición." },
  { key: PERMISSIONS.QUOTES_DELETE, name: "Eliminar presupuestos", description: "Eliminar borradores cuando corresponda." },
  { key: PERMISSIONS.QUOTES_APPROVE, name: "Aprobar presupuestos", description: "Cambiar estados comerciales sensibles del presupuesto.", sensitivity: "sensitive" },
  { key: PERMISSIONS.OPERATIONS_READ, name: "Ver operaciones", description: "Permite consultar operaciones, planificación y necesidades operativas." },
  { key: PERMISSIONS.OPERATIONS_CREATE, name: "Crear operaciones", description: "Permite crear nuevas operaciones." },
  { key: PERMISSIONS.OPERATIONS_UPDATE, name: "Editar operaciones", description: "Modificar operaciones y su composición." },
  { key: PERMISSIONS.OPERATIONS_DELETE, name: "Eliminar operaciones", description: "Eliminar borradores cuando corresponda." },
  { key: PERMISSIONS.OPERATIONS_CONFIRM, name: "Confirmar operaciones", description: "Confirmar operaciones y afectar reservas.", sensitivity: "sensitive" },
  { key: PERMISSIONS.USERS_READ, name: "Ver usuarios", description: "Consultar miembros e invitaciones de la empresa." },
  { key: PERMISSIONS.USERS_INVITE, name: "Invitar usuarios", description: "Crear, reenviar y revocar invitaciones." },
  { key: PERMISSIONS.USERS_MANAGE, name: "Administrar usuarios", description: "Activar, desactivar y administrar membresías.", sensitivity: "sensitive" },
  { key: PERMISSIONS.ROLES_READ, name: "Ver roles", description: "Permite consultar roles, permisos y asignaciones de la empresa." },
  { key: PERMISSIONS.ROLES_MANAGE, name: "Administrar roles", description: "Permite crear, editar y eliminar roles, además de administrar sus asignaciones.", sensitivity: "sensitive" },
];

const ALL = PERMISSION_DEFINITIONS.map((item) => item.key);

export const SYSTEM_ROLE_PERMISSIONS: Record<"OWNER" | "ADMIN" | "MEMBER", readonly PermissionKey[]> = {
  OWNER: ALL,
  ADMIN: ALL.filter((permission) => permission !== PERMISSIONS.ROLES_MANAGE),
  MEMBER: [
    PERMISSIONS.DASHBOARD_READ,
    PERMISSIONS.CLIENTS_READ,
    PERMISSIONS.CLIENTS_CREATE,
    PERMISSIONS.CLIENTS_UPDATE,
    PERMISSIONS.CATALOG_READ,
    PERMISSIONS.RESOURCES_READ,
    PERMISSIONS.PACKS_READ,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.PRICING_READ,
    PERMISSIONS.SUBRENTALS_READ,
    PERMISSIONS.LOGISTICS_READ,
    PERMISSIONS.LOGISTICS_PREPARE,
    PERMISSIONS.DELIVERY_NOTES_READ,
    PERMISSIONS.DELIVERY_NOTES_CREATE,
    PERMISSIONS.DELIVERY_NOTES_UPDATE,
    PERMISSIONS.DELIVERY_NOTES_VOID,
    PERMISSIONS.RETURNS_READ,
    PERMISSIONS.AGENDA_READ,
    PERMISSIONS.QUOTES_READ,
    PERMISSIONS.QUOTES_CREATE,
    PERMISSIONS.QUOTES_UPDATE,
    PERMISSIONS.OPERATIONS_READ,
    PERMISSIONS.OPERATIONS_CREATE,
    PERMISSIONS.OPERATIONS_UPDATE,
  ],
};

export const SYSTEM_ROLE_LABELS = {
  OWNER: "Owner",
  ADMIN: "Administrador",
  MEMBER: "Miembro",
} as const;
