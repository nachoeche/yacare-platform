# P3.34 - RBAC completeness matrix

Esta matriz documenta la intención funcional de los permisos tenant. La regla general para APIs de negocio es:

`Session -> Tenant -> CompanyModule enabled -> Permission -> Action`

Los permisos marcados como **Sensible** representan acciones con impacto financiero, físico, documental o administrativo y deben poder asignarse de forma independiente.

| Módulo | Acción | Permiso | Endpoint / superficie principal | Sensibilidad |
|---|---|---|---|---|
| Clientes | Ver | `clients.read` | `GET /api/clients`, `/dashboard/clients` | Normal |
| Clientes | Crear | `clients.create` | `POST /api/clients` | Normal |
| Clientes | Editar | `clients.update` | `PUT/PATCH /api/clients/[id]` | Normal |
| Clientes | Eliminar | `clients.delete` | `DELETE /api/clients/[id]` | Sensible |
| Catálogo | Ver | `catalog.read` | productos, servicios y categorías | Normal |
| Catálogo | Crear | `catalog.create` | altas de catálogo | Normal |
| Catálogo | Editar | `catalog.update` | edición de catálogo | Normal |
| Catálogo | Eliminar | `catalog.delete` | bajas seguras de catálogo | Sensible |
| Catálogo | Importar | `catalog.import` | importación masiva | Sensible |
| Recursos | Ver | `resources.read` | recursos | Normal |
| Recursos | Crear | `resources.create` | altas | Normal |
| Recursos | Editar | `resources.update` | edición | Normal |
| Recursos | Eliminar | `resources.delete` | baja segura | Sensible |
| Recursos | Importar | `resources.import` | importación masiva | Sensible |
| Empleados | Ver | `employees.read` | legajos | Normal |
| Empleados | Crear | `employees.create` | alta de legajos | Normal |
| Empleados | Editar | `employees.update` | legajo, datos bancarios y documentos | Sensible |
| Empleados | Eliminar | `employees.delete` | baja segura | Sensible |
| Transportistas | Ver | `carriers.read` | transportistas y vehículos | Normal |
| Transportistas | Crear | `carriers.create` | altas | Normal |
| Transportistas | Editar | `carriers.update` | datos y vehículos | Normal |
| Transportistas | Eliminar | `carriers.delete` | baja segura | Sensible |
| Proveedores | Ver | `suppliers.read` | proveedores y contactos | Normal |
| Proveedores | Crear | `suppliers.create` | altas | Normal |
| Proveedores | Editar | `suppliers.update` | datos, contactos y datos bancarios | Sensible |
| Proveedores | Eliminar | `suppliers.delete` | baja segura | Sensible |
| Compras | Ver | `purchasing.read` | órdenes y recepciones | Normal |
| Compras | Crear | `purchasing.create` | órdenes y borradores de recepción | Normal |
| Compras | Editar / enviar / cancelar | `purchasing.update` | órdenes y recepciones borrador | Normal |
| Compras | Confirmar recepción | `purchasing.receive` | `POST /api/purchasing/receipts/[id]/confirm` | **Sensible** |
| Gastos | Ver | `expenses.read` | gastos, categorías y recurrencias | Normal |
| Gastos | Crear | `expenses.create` | gastos y recurrencias | Normal |
| Gastos | Editar / cancelar | `expenses.update` | edición y cancelación | Sensible |
| Gastos | Registrar pago | `expenses.pay` | `POST /api/expenses/[id]/payments` | **Sensible** |
| Cuentas por pagar | Ver | `accounts_payable.read` | proyección de deuda | Normal |
| Cobros | Ver | `payments.read` | cobros y garantías | Normal |
| Cobros | Registrar | `payments.create` | `POST /api/payments` | Sensible |
| Cobros | Anular | `payments.void` | `POST /api/payments/[id]/void` | **Sensible** |
| Garantías | Gestionar | `guarantees.manage` | alta y resolución de garantías | **Sensible** |
| Facturación | Ver | `invoices.read` | facturas | Normal |
| Facturación | Crear | `invoices.create` | borradores | Normal |
| Facturación | Editar | `invoices.update` | borradores | Normal |
| Facturación | Emitir | `invoices.issue` | `POST /api/invoices/[id]/issue` | **Sensible** |
| Facturación | Cancelar | `invoices.cancel` | `POST /api/invoices/[id]/cancel` | **Sensible** |
| Cuenta corriente | Ver | `current_accounts.read` | ledger y saldo | Normal |
| Cuenta corriente | Ajustar | `current_accounts.adjust` | créditos, débitos y ajustes | **Sensible** |
| Monedas | Ver | `currencies.read` | monedas y cotizaciones | Normal |
| Monedas | Gestionar | `currencies.manage` | monedas y tipos de cambio | **Sensible** |
| Rentabilidad | Ver | `profitability.read` | reportes de margen | Normal |
| Reporting | Ver / exportar | `reporting.read` + permiso fuente | reportes y exportaciones | Normal |
| Documentos | Ver | `documents.read` + permiso entidad | descarga privada | Normal |
| Documentos | Gestionar | `documents.manage` + permiso entidad | carga/eliminación | **Sensible** |
| Packs | Ver | `packs.read` | packs | Normal |
| Packs | Crear | `packs.create` | altas | Normal |
| Packs | Editar | `packs.update` | composición | Normal |
| Packs | Eliminar | `packs.delete` | baja segura | Sensible |
| Stock | Ver | `inventory.read` | inventario y movimientos | Normal |
| Stock | Ajustar | `inventory.adjust` | ajustes y movimientos físicos | **Sensible** |
| Tarifas | Ver | `pricing.read` | `/api/pricing/*`, `/dashboard/pricing` | Normal |
| Tarifas | Administrar | `pricing.manage` | listas, períodos y tarifas | **Sensible** |
| Subalquileres | Ver | `subrentals.read` | `GET /api/subrentals` | Normal |
| Subalquileres | Administrar | `subrentals.manage` | crear, editar y cambiar estados | **Sensible** |
| Preparación logística | Ver | `logistics.read` | `GET /api/logistics/operations` | Normal |
| Preparación logística | Preparar | `logistics.prepare` | iniciar y registrar cantidades | **Sensible** |
| Remitos | Ver | `delivery_notes.read` | listado, detalle y PDF | Normal |
| Remitos | Generar | `delivery_notes.create` | `POST /api/delivery-notes` | Normal |
| Remitos | Editar | `delivery_notes.update` | cantidades y datos previos a entrega | Normal |
| Remitos | Confirmar entrega | `delivery_notes.confirm` | salida física e inventario | **Sensible** |
| Remitos | Anular | `delivery_notes.void` | anulación con motivo | **Sensible** |
| Devoluciones | Ver | `returns.read` | overview e historial | Normal |
| Devoluciones | Registrar | `returns.register` | devolución física | **Sensible** |
| Devoluciones | Gestionar daños/pérdidas | `returns.manage` | reparación, reingreso y baja | **Sensible** |
| Agenda | Ver | `agenda.read` | `GET /api/operations/agenda` | Normal |
| Presupuestos | Ver | `quotes.read` | presupuestos | Normal |
| Presupuestos | Crear | `quotes.create` | alta / duplicación | Normal |
| Presupuestos | Editar | `quotes.update` | composición y versiones manuales | Normal |
| Presupuestos | Eliminar | `quotes.delete` | borradores | Sensible |
| Presupuestos | Aprobar / cambiar estado sensible | `quotes.approve` | transición comercial | **Sensible** |
| Operaciones | Ver | `operations.read` | operaciones y necesidades | Normal |
| Operaciones | Crear | `operations.create` | altas | Normal |
| Operaciones | Editar | `operations.update` | planificación y composición | Normal |
| Operaciones | Eliminar | `operations.delete` | borradores | Sensible |
| Operaciones | Confirmar | `operations.confirm` | reservas y capacidad | **Sensible** |
| Usuarios | Ver | `users.read` | miembros e invitaciones | Normal |
| Usuarios | Invitar | `users.invite` | invitaciones | Sensible |
| Usuarios | Administrar | `users.manage` | activar/desactivar membresías | **Sensible** |
| Roles | Ver | `roles.read` | matriz RBAC | Normal |
| Roles | Administrar | `roles.manage` | roles, permisos y asignaciones | **Sensible** |

## Endpoints de control con reglas propias

No todos los endpoints usan un permiso tenant porque algunos pertenecen a otro límite de seguridad:

- `/api/platform/**`: autorización global `PLATFORM_ADMIN`, antes de `TenantContext`.
- `/api/auth/**`: Better Auth.
- `/api/company/invitations/accept`: sesión autenticada + token de invitación.
- `/api/company/invitations/preview`: token de invitación de uso limitado.
- `/api/tenant/active`: sesión + membership válida del tenant solicitado.
- `/api/tenant/capabilities`: sesión + `TenantContext`, sólo lectura de capacidades efectivas.
- `/api/onboarding/company`: endpoint histórico bloqueado con `403`.
- `/api/employees/[id]/documents/documents`: endpoint legacy deshabilitado con `410`.
- `/api/imports/[type]/**`: permiso resuelto por adapter mediante `getImportPermission(type)`.

## Compatibilidad de migración

Los nuevos permisos se backfillean desde los permisos amplios usados anteriormente para no quitar acceso al desplegar P3.34. Luego quedan desacoplados y pueden retirarse/asignarse de manera independiente desde Roles y permisos.
