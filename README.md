# Yacaré

**Yacaré** es una plataforma SaaS multiempresa pensada para centralizar y simplificar la gestión de negocios.

Permite administrar clientes, productos, servicios, stock, recursos, packs, listas de precios, presupuestos y operaciones desde un mismo sistema, manteniendo una base flexible que pueda adaptarse a distintos rubros.

> **Tu negocio, en equilibrio.**

---

## Estado de desarrollo y próxima release

**Base estable documentada:** `v0.2.0`. **Rama de preparación:** `release/v1.0.0` (demo pública en Render). Esta rama no supone que la etiqueta `v1.0.0` ya esté publicada ni que `main` se haya actualizado. La versión en `package.json` y la versión visible de la aplicación deben coordinarse al realizar el release formal.

En esta preparación se incorporaron control de acceso granular, administración de empresas y usuarios, mejoras del diseño y las tres fases de rendimiento P5.48–P5.52. El historial detallado se conserva en `CHANGELOG.md`.

### Mejoras de estabilidad, UX y escalabilidad (P5.48–P5.52)

| Etapa | Alcance |
| --- | --- |
| P5.48 | Optimización de sesión, contexto multiempresa, permisos y consultas sobre Neon. |
| P5.49 | Skeletons en 37 rutas, indicador de navegación y widgets progresivos. |
| P5.50 | Observabilidad de CPU, memoria y pools; diagnósticos Neon/Render, health check y resolución de IP detrás del proxy. |
| P5.51 | Streaming del Dashboard, consultas de Finanzas y Agenda, inicialización de monedas sin escrituras redundantes. |
| P5.52 | Paginación SQL y búsqueda global en cinco módulos, índices, carga diferida de Croky, caché por solicitud y auditoría de bundles. |

**Alcance de la paginación:** Clientes, Operaciones, Stock, Compras y Facturas consultan un máximo de 50 filas por página. Las búsquedas principales se resuelven sobre los registros de la empresa en PostgreSQL antes del límite. Los filtros derivados de disponibilidad de Stock y algunos filtros/ordenaciones secundarios de Operaciones siguen siendo locales a la página visible; no deben interpretarse como filtros globales.

**Límites del rendimiento:** tiempos locales de autorización habituales cercanos a 180–190 ms se observaron en pruebas con conexiones estabilizadas. En Render Free, el arranque en frío, los recursos disponibles y la latencia a Neon pueden ser distintos; no hay una garantía de tiempo de respuesta por ruta. La auditoría detectó un chunk grande de JavaScript cuya pertenencia a cada ruta debe verificarse en un build real antes de optimizarlo.

### Arquitectura de despliegue de demostración

- Aplicación: Next.js 16 sobre Render, usando la rama `release/v1.0.0`.
- Datos: PostgreSQL administrado por Neon, actualmente con empresas que comparten base y aislamiento por `companyId`, RBAC y Company Modules. La modalidad de base dedicada por tenant permanece como capacidad arquitectónica a evolucionar.
- Región observada: Render en AWS South America East 1 (São Paulo); Neon apunta a `sa-east-1` según el diagnóstico del endpoint.
- Autenticación: Better Auth con límites de solicitudes, sesión verificada y resolución de IP real del visitante únicamente a través del encabezado confiable configurado para Render.
- Las credenciales deben permanecer en variables de entorno del hosting. No publicar `.env`, archivos de sesión, backups ni HAR con cabeceras de autenticación.
- Los diagnósticos `YACARE_PERF_LOGS` y `YACARE_INFRA_LOGS` son optativos y deben desactivarse una vez terminada la investigación.

### Comprobaciones para preparar `v1.0.0`

```powershell
npx --no-install tsc --noEmit
npx prisma validate
npx prisma migrate status
npm run rbac-completeness:check
npm run rbac:check
npm run company-modules:check
npm run audit:check
node scripts/check-navigation-loading.mjs
node scripts/check-phase-a-performance.mjs
node scripts/check-phase-b-performance.mjs
node scripts/check-phase-b-final.mjs
node scripts/check-phase-c-performance.mjs
node scripts/check-phase-c-final.mjs
node scripts/check-render-auth-ip.mjs
npm run build
```

Algunos checks que usan la base pueden crear datos de prueba transaccionales y revertirlos. Ejecutarlos preferentemente en una base de pruebas y nunca asumir que todo script es estrictamente de solo lectura. Revisar `docs/SCRIPTS_AUDIT_V1.md` antes de ejecutar provisiones o verificaciones contra producción.

Después del build, la auditoría del JavaScript se ejecuta de manera local con:

```powershell
node scripts/analyze-next-bundles-p552.mjs
node scripts/analyze-next-route-weight-p552.mjs
```

**Pendientes para el etiquetado formal:** fijar número de versión en los archivos de aplicación, confirmar el último despliegue y migraciones del ambiente elegido, revisar seguridad y backups, finalizar notas de release y decidir explícitamente el merge `release/v1.0.0 → develop/main`. Ninguno de estos pasos debe darse por hecho por haber actualizado la documentación.

---

## Navegación agrupada por dominios (P3.37)

La sidebar de escritorio y el drawer mobile utilizan el mismo registry (`src/components/dashboard/navigation.ts`) y el mismo componente (`navigation-groups.tsx`).

- Grupos: General, Ventas, Operaciones, Inventario, Logística, Compras, RRHH, Administración e Integraciones.
- Cada ruta conserva URL, icono, permiso y `moduleKey`, además de `group` y `order`.
- El filtro central aplica primero `CompanyModule` y luego RBAC. Los grupos sin opciones autorizadas no se renderizan.
- Las secciones pueden expandirse/contraerse, la sección de la ruta activa se abre automáticamente y se expone `aria-current` para accesibilidad.
- Integraciones queda preparado, pero oculto hasta que tenga entradas permitidas.
- No se cambian permisos, entitlements ni esquema Prisma. Verificar con `npm run navigation-groups:check`, `npm run rbac-completeness:check`, `npx tsc --noEmit` y `npm run build`.

## Perfil y preferencias del usuario (P3.36)

Accesible desde el menú superior **Mi perfil** (`/dashboard/profile`) para cualquier usuario autenticado, independientemente de su rol en la empresa.

- Nombre y apellido editables en el `User` global; el nombre visible se sincroniza.
- Avatar guardado fuera de la base de datos en almacenamiento privado, accedido exclusivamente por `/api/profile/avatar` con sesión válida.
- Preferencias globales por `UserPreference`: `locale`, `dateFormat`, `timeZone`, `theme`.
- Email mostrado como identidad sensible de solo lectura. **No existe un flujo de cambio de email habilitado** hasta integrar envío/verificación real.
- Auditoría de cambios de perfil y avatar, sin almacenar secretos ni binarios.
- El perfil no requiere permisos administrativos ni altera membresías, roles, RBAC o datos de empresa.
- Las preferencias quedan persistidas para futura aplicación transversal; no implican traducción global ni alternancia completa de tema en esta entrega.

Validar con `npm run user-profile:check`, `npx tsc --noEmit` y `npm run build` tras aplicar la migración.

## P3.41 — Dark Mode

Yacaré supports a per-user `system` / `light` / `dark` preference from **Mi perfil**, applied to the dashboard using Design System tokens and a legacy-theme compatibility layer. Theme does not affect PDF/export output. See `docs/DARK_MODE.md`.

## Base estable histórica — v0.2.0

**Última versión estable registrada en este documento: `v0.2.0`.** Preparación de la siguiente versión: `release/v1.0.0` (aún sin etiqueta formal).

El proyecto alcanzó la release estable `v0.2.0`, consolidando la plataforma multiempresa construida hasta P2.29 con sus flujos operativos, comerciales, administrativos, financieros y de reporting validados de punta a punta.

Actualmente se encuentran implementados los módulos base necesarios para recorrer el flujo principal:

```text
Catálogo
↓
Recursos
↓
Empleados / legajos
↓
Transportistas / vehículos
↓
Proveedores
↓
Compras / recepciones
↓
Gastos
↓
Cuentas por pagar
↓
Cobros / garantías
↓
Facturación administrativa
↓
Cuenta corriente
↓
Monedas / tipos de cambio
↓
Rentabilidad
↓
Documentos privados
↓
Framework de importaciones
↓
Reportes
↓
Packs
↓
Presupuestos
↓
Operaciones
↓
Reservas y ejecución
↓
Stock
```

La versión `v0.2.0` consolida la primera base integral estable de Yacaré luego de completar el roadmap funcional P0-P2. Incluye la evolución del MVP hacia una plataforma multiempresa con RBAC, disponibilidad avanzada, inventario retornable, logística, compras, administración, finanzas, rentabilidad, documentos privados, importaciones y reporting.

### Estado de release v0.2.0

La promoción de `release/v0.2.0` se realizó como una etapa de estabilización, sin incorporar nuevas features.

Se validaron:

- esquema Prisma y estado de migraciones;
- generación de Prisma Client;
- TypeScript mediante `npx tsc --noEmit`;
- build de producción;
- autenticación;
- multiempresa y cambio de tenant;
- database-per-tenant foundation;
- RBAC;
- inventario consumible y retornable;
- disponibilidad avanzada y concurrencia;
- subalquileres;
- pricing;
- logística;
- remitos y entregas;
- agenda;
- empleados;
- transportistas;
- proveedores;
- versionado de Presupuestos;
- compras;
- gastos;
- cuentas por pagar;
- cobros y garantías;
- facturación;
- cuenta corriente;
- monedas;
- rentabilidad;
- documentos privados;
- framework de importaciones;
- reporting.

Durante la estabilización se actualizaron fixtures de Pricing y Rentabilidad para respetar `operationalTypeSnapshot` y se eliminó el warning de tracing dinámico de Turbopack en el storage privado.

La release fue además validada funcionalmente mediante recorridos reales de negocio antes de su promoción a `main`.


---


## P3.34 — RBAC Completeness

Esta etapa consolida la aplicación consistente de permisos RBAC en la interfaz y en las operaciones protegidas de Yacaré. La autorización efectiva continúa requiriendo simultáneamente un módulo habilitado para el tenant y el permiso correspondiente del usuario; ocultar una acción en la UI no sustituye la comprobación en backend.

En Subalquileres se distingue `subrentals.read` (consulta) de `subrentals.manage` (acciones de gestión). El componente `SubrentalsPageClient` recibe explícitamente `canManage` para mostrar u ocultar las acciones de creación y edición según los permisos efectivos.

### Validación de cierre

Se ejecutaron satisfactoriamente:

```text
npx tsc --noEmit
npm run rbac-completeness:check
npm run rbac:check
npm run company-modules:check
npm run audit:check
npm run build
```

También se validaron funcionalmente los accesos por rol, las restricciones de gestión, el rechazo de operaciones no autorizadas por backend, la deshabilitación de módulos y el aislamiento entre empresas.

---

## P3.35 — Configuración de empresa

Ruta: `/dashboard/settings/company` (menú de usuario → **Mi empresa**).

- `company.read`: consulta de los datos de la empresa activa; `company.manage`: edición y gestión del logo. Estos permisos administrativos no dependen de los módulos comerciales habilitados.
- Edición de nombre comercial, razón social, identificación fiscal, contacto, dirección y zona horaria; la moneda base se muestra como solo lectura y continúa gestionándose desde Monedas.
- `Company.id` y `Company.slug` son inmutables mediante esta API. Los cambios de identidad (`name`, `legalName`, `taxId`) generan registros `CompanyHistory` y auditoría `COMPANY_SETTINGS_CHANGE`.
- Logos privados PNG/JPG/WebP de hasta 2 MB; acceso autenticado y guardado mediante storage privado. Se registra `COMPANY_BRANDING_CHANGE`. Los formatos PNG/JPG pueden incorporarse a los PDFs; WebP se muestra en la configuración pero no se incrusta en React PDF.
- Se agregan snapshots de identidad al **enviar o aceptar Presupuestos**, **emitir Remitos** y **emitir Facturas**. Las próximas reimpresiones de PDFs de Presupuestos/Remitos utilizan esos snapshots; las hojas de Operaciones usan la identidad actual.
- Los documentos ya emitidos antes de esta migración no tienen snapshot documental retroactivo confiable. Su visualización sigue usando la identidad vigente como fallback. No se fabrican ni reescriben históricos.
- No se implementan fusiones empresariales ni cambios de `companyId`; esas operaciones requerirán un proceso especializado.

**Migración:** `20261107010000_add_company_settings`. Antes de validar, ejecutar `npx prisma migrate dev` y `npx prisma generate`.

**Chequeos:** `npm run company-settings:check`, `npx tsc --noEmit`, `npm run rbac:check`, `npm run company-modules:check`, `npm run audit:check`, `npm run build`.

**Estado de pruebas:** chequeo estático P3.35 ejecutado en el paquete; build, conexión y pruebas funcionales quedan pendientes de ejecución sobre el ambiente local.

---

## Platform Admin / Control Plane

Yacaré incorpora una capa de administración global separada del RBAC de cada empresa.

La separación conceptual queda:

```text
Yacaré Platform
├── PLATFORM_ADMIN
│   └── /platform
│
└── Tenants
    └── /dashboard
        ├── OWNER
        ├── ADMIN
        ├── MEMBER
        └── Custom roles
```

`PLATFORM_ADMIN` es un rol global del usuario y no reemplaza ni hereda automáticamente el rol `OWNER` de una empresa.

La autorización de plataforma se resuelve antes de ingresar al `TenantContext`, evitando mezclar privilegios globales con permisos internos de cada tenant.

### Acceso de plataforma

La administración global se encuentra disponible en:

```text
/platform
```

El acceso queda limitado a usuarios cuyo rol global sea:

```text
PLATFORM_ADMIN
```

Un `OWNER` de empresa que no sea también Platform Admin no obtiene acceso al Control Plane.

### Gestión de empresas y tenants

Desde el Control Plane se puede:

- listar empresas;
- consultar estado del tenant;
- consultar modo `SHARED_DATABASE` o `DEDICATED_DATABASE`;
- consultar estado de migración;
- consultar información de salud;
- crear nuevas empresas;
- asignar el primer `OWNER`;
- generar invitación de `OWNER` cuando el usuario todavía no existe;
- suspender tenants;
- reactivar tenants;
- ejecutar health checks;
- consultar y administrar metadata de `Subscription`;
- consultar y administrar registros de `CompanyModule`.

La creación de una empresa reutiliza la infraestructura multiempresa existente:

```text
Company
├── TenantConnection
├── Subscription
├── RBAC base
└── OWNER inicial
```

No se crea un segundo modelo de compañías ni un sistema paralelo de permisos.

### Primer OWNER

Si el email indicado ya pertenece a un `User` existente:

```text
User existente
↓
CompanyUser
↓
OWNER
```

Si todavía no existe:

```text
Email nuevo
↓
CompanyInvitation
↓
role = OWNER
```

De esta manera, el Platform Admin no necesita crear ni conocer la contraseña del cliente.

### Lifecycle de tenant

El Control Plane permite operar estados del tenant reutilizando `TenantConnection`.

Ejemplo:

```text
ACTIVE
↓
SUSPENDED
↓
ACTIVE
```

La suspensión mantiene el comportamiento fail-safe de la capa database-per-tenant.

La reactivación no se permite cuando el estado de migración o infraestructura no es consistente.

### Módulos por empresa

El Control Plane permite consultar y administrar los entitlements efectivos de cada empresa mediante `CompanyModule`.

Cada módulo utiliza una clave estable perteneciente al catálogo central de módulos.

La regla de acceso queda:

```text
Módulo habilitado
+
Permiso RBAC
=
Acceso efectivo
```

Deshabilitar un módulo bloquea su navegación, acciones y APIs para ese tenant sin eliminar los datos existentes.

Al volver a habilitarlo, la funcionalidad y los datos previos quedan nuevamente disponibles.

### Auditoría de plataforma

Las acciones globales relevantes quedan registradas mediante eventos específicos, incluyendo:

```text
PLATFORM_COMPANY_CREATE
PLATFORM_TENANT_SUSPEND
PLATFORM_TENANT_REACTIVATE
PLATFORM_TENANT_HEALTH_CHECK
PLATFORM_MODULE_CHANGE
PLATFORM_ADMIN_BOOTSTRAP
```

Esto mantiene trazabilidad independiente de las acciones operativas de cada tenant.

### Bootstrap del primer Platform Admin

El primer administrador global se configura mediante un comando explícito sobre un usuario ya existente:

```text
npm run platform-admin:bootstrap -- usuario@dominio.com
```

El script no crea usuarios ni convierte automáticamente a ningún `OWNER` en administrador de plataforma.

La promoción queda auditada.

### Impersonación

La arquitectura del Control Plane contempla soporte futuro para impersonación de tenants, pero permanece deshabilitada en esta etapa.

No se habilita acceso silencioso permanente a datos de clientes.

Una futura implementación deberá incorporar obligatoriamente:

```text
motivo
+
expiración
+
sesión temporal
+
indicador visual
+
auditoría
```

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run platform-admin:check
npm run tenant-db:check
npm run rbac:check
npm run audit:check
npm run build
```

También se validó funcionalmente:

- bloqueo de `/platform` para usuarios no autorizados;
- acceso correcto para `PLATFORM_ADMIN`;
- separación entre `OWNER` y Platform Admin;
- creación de empresa;
- asignación de OWNER existente;
- invitación de OWNER inexistente;
- suspensión;
- reactivación;
- health check;
- administración de `CompanyModule`;
- persistencia de auditoría de plataforma.

Con este módulo, Yacaré incorpora formalmente un Control Plane global para administrar el producto sin mezclar privilegios de plataforma con permisos empresariales.

---


## Provisioning controlado de empresas

Yacaré elimina la creación pública e irrestricta de empresas.

A partir de esta etapa, una nueva `Company` sólo puede nacer mediante un proceso controlado desde el Control Plane o mediante un onboarding comercial aprobado.

La regla queda:

```text
/signup público
→ no crea Company

Platform Admin
↓
Provisioning controlado
↓
Company
TenantConnection
Subscription
RBAC
CompanyModules
OWNER / invitación
```

### Registro de usuarios

`/register` deja de funcionar como mecanismo de alta libre de empresas.

El registro queda orientado a usuarios invitados:

```text
Platform Admin
↓
provisiona empresa
↓
CompanyInvitation
↓
/invite/[token]
↓
/register?invite=...
↓
creación de User
↓
aceptación de invitación
```

El cliente no puede elegir libremente un `companyId` como autoridad.

### Provisioning transaccional

La creación de una empresa se centraliza en un servicio de provisioning.

La operación crea de forma coordinada:

```text
Company
+
TenantConnection
+
Subscription
+
RBAC base
+
CompanyModule[]
+
OWNER / CompanyInvitation
```

El tenant comienza en estado:

```text
PROVISIONING
```

y sólo pasa a:

```text
ACTIVE
```

cuando el proceso concluye correctamente.

Si una operación interna falla, la transacción revierte los registros creados para evitar empresas parcialmente configuradas.

### Registro de intentos

Cada intento de alta queda representado por un registro de provisioning.

Se conservan datos como:

```text
requestKey
actorUserId
companyId
companyName
ownerEmail
planKey
requestedModules
status
errorMessage
startedAt
completedAt
```

Los estados de provisioning son:

```text
RUNNING
SUCCEEDED
FAILED
```

Esto permite diagnosticar fallas sin dejar datos parciales como fuente de verdad.

### Idempotencia

Cada solicitud utiliza una clave:

```text
requestKey
```

con unicidad en base de datos.

Un retry con la misma clave no crea una segunda empresa.

Conceptualmente:

```text
requestKey = X
↓
primer request
→ Company creada

requestKey = X
↓
retry
→ replay del resultado
→ no crea otra Company
```

### OWNER inicial

El provisioning reutiliza el mismo modelo de identidad global.

Si el usuario ya existe:

```text
User
↓
CompanyUser
↓
OWNER
```

Si no existe:

```text
CompanyInvitation
↓
role = OWNER
```

El Platform Admin no crea ni conoce la contraseña del cliente.

### Módulos iniciales

El provisioning puede recibir el conjunto de módulos contratados.

Se crean registros:

```text
CompanyModule
enabled = true
```

para la empresa recién creada.

En esta etapa se registra el entitlement inicial, pero el enforcement completo sobre navegación, APIs y acciones queda reservado al módulo posterior de Company Modules / Entitlements.

### Endpoint público anterior

La creación libre mediante el onboarding público queda bloqueada.

El endpoint histórico de alta de empresa responde con rechazo de provisioning requerido y ya no puede utilizarse como bypass del Control Plane.

La protección se aplica en backend y no depende solamente de ocultar la interfaz.

### Seguridad

El provisioning no acepta un `companyId` elegido por el cliente como fuente de autoridad.

La identidad de empresa se genera y controla del lado servidor.

El flujo conserva la separación:

```text
Platform authorization
↓
Provisioning
↓
Tenant identity
↓
RBAC empresarial
```

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit

npm run company-provisioning:check
npm run platform-admin:check
npm run tenant-db:check
npm run rbac:check
npm run audit:check

npm run build
```

También se validó funcionalmente:

- bloqueo de creación pública de empresas;
- `/register` limitado al flujo de invitación;
- alta desde Platform Admin;
- creación de `TenantConnection`;
- creación de `Subscription`;
- creación del RBAC base;
- creación de módulos iniciales;
- asignación de OWNER existente;
- invitación de OWNER inexistente;
- estado `PROVISIONING → ACTIVE`;
- idempotencia por `requestKey`;
- persistencia de intentos `SUCCEEDED` / `FAILED`;
- aislamiento de datos entre tenants.

Con este módulo, una empresa queda lista para continuar su onboarding sin depender de un signup público arbitrario.

---


## Entitlements / módulos por empresa

Yacaré permite configurar qué módulos están disponibles para cada compañía sin crear forks de código ni variantes distintas del producto.

`CompanyModule` deja de funcionar únicamente como metadata comercial y pasa a representar el entitlement efectivo del tenant.

La regla central es:

```text
Acceso efectivo
=
Módulo habilitado
+
Permiso RBAC
```

Tener un permiso no alcanza si el módulo correspondiente se encuentra deshabilitado.

### Catálogo estable de módulos

Se incorpora un catálogo central de module keys para evitar claves arbitrarias o inconsistentes.

Actualmente incluye 25 módulos, entre ellos:

```text
clients
catalog
resources
employees
carriers
suppliers
purchasing
expenses
accounts_payable
payments
invoicing
current_accounts
currencies
profitability
reporting
packs
inventory
pricing
subrentals
logistics
delivery_notes
returns
agenda
quotes
operations
```

Platform Admin y Provisioning validan las claves contra este catálogo.

### Autorización

Se incorporan guards centrales para validar disponibilidad de módulos:

```text
requireModule(...)
assertModule(...)
```

La autorización se combina con el RBAC existente.

Conceptualmente:

```text
Session
↓
TenantContext
↓
CompanyModule.enabled
↓
Permissions
↓
Authorized / Forbidden
```

Cuando un módulo se encuentra deshabilitado, las APIs correspondientes responden con acceso denegado aunque el rol todavía conserve los permisos históricos del dominio.

Esto evita que el ocultamiento de UI se convierta en la única barrera de seguridad.

### Permisos efectivos

El `TenantContext` calcula permisos efectivos considerando tanto RBAC como módulos habilitados.

Ejemplo:

```text
OWNER
→ operations.read

operations = false

Resultado:
operations.read deja de estar disponible efectivamente
```

Los permisos almacenados en los roles no se eliminan ni reescriben.

Al reactivar el módulo, vuelven a estar disponibles según el RBAC existente.

### Navegación

La navegación desktop y mobile se genera considerando:

```text
módulo habilitado
+
permiso requerido
```

Por lo tanto, deshabilitar un módulo hace que desaparezca de la interfaz y además bloquea sus endpoints.

Los módulos que comparten permisos con otros dominios utilizan su `moduleKey` explícito para mantener una frontera correcta.

Ejemplos:

```text
operations = true
agenda = false
logistics = false
delivery_notes = false
```

permite utilizar Operaciones sin habilitar automáticamente Agenda, Logística o Remitos.

### Datos y reactivación

Deshabilitar un módulo nunca elimina su información.

La regla es:

```text
enabled = false
→ acceso bloqueado
→ datos conservados

enabled = true
→ acceso restaurado
→ datos previos disponibles
```

Esto permite modificar planes, contratos o capacidades de una empresa sin destruir historial.

### Configuración simple por módulo

`CompanyModule` incorpora:

```text
config
configVersion
```

La configuración JSON queda reservada para settings simples y versionados.

Configuraciones complejas o información de dominio deben utilizar modelos propios en lugar de convertir `CompanyModule.config` en una fuente de datos genérica.

### Backfill y compatibilidad

Los tenants existentes antes de este módulo mantienen habilitados sus módulos actuales para evitar regresiones.

Las empresas creadas mediante provisioning controlado conservan exclusivamente los módulos contratados durante el alta.

### Administración desde Platform Admin

La página principal `/platform` incorpora búsqueda y filtros para localizar tenants por información relevante como empresa, slug, OWNER, estado, plan, modo de tenant y health.

Cada tenant puede administrarse desde:

```text
/platform/companies/[id]
```

La ficha de empresa organiza la administración en:

```text
Resumen
Módulos
Suscripción
Infraestructura
Auditoría
```

La pestaña Módulos permite:

- buscar módulos;
- filtrar por habilitados/deshabilitados;
- filtrar por grupo funcional;
- visualizar nombre legible y key técnica;
- habilitar o deshabilitar mediante switch;
- confirmar cambios antes de aplicarlos;
- informar explícitamente que deshabilitar no elimina datos.

Los cambios de estado se guardan de forma individual y quedan auditados.

### Health e infraestructura

El detalle del tenant conserva las acciones de health check y la información de infraestructura.

La pestaña Infraestructura permite consultar datos como:

```text
modo
estado
migración
schema
último health check
```

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit

npm run company-modules:check
npm run company-provisioning:check
npm run platform-admin:check
npm run tenant-db:check
npm run rbac:check
npm run audit:check

npm run build
```

También se validó funcionalmente:

- activación y desactivación desde Platform Admin;
- ocultamiento de módulos en la UI;
- bloqueo backend de módulos deshabilitados;
- conservación de datos al deshabilitar;
- recuperación de funcionalidad al reactivar;
- combinación correcta entre módulo y permiso;
- administración desde la nueva ficha de tenant;
- búsqueda y filtros en el Control Plane;
- health check desde el detalle de empresa.

Con este módulo, Yacaré puede venderse en configuraciones diferentes por empresa sin mantener forks de código y sin reducir la seguridad a un simple ocultamiento de menú.

---


## Variantes de módulos, feature flags y providers por tenant

Yacaré incorpora una capa central de capacidades para resolver diferencias funcionales entre empresas sin crear forks completos del producto ni condicionales dispersos por cliente.

La arquitectura separa explícitamente:

```text
Subscription
→ qué contrató comercialmente la empresa

CompanyModule
→ qué módulos tiene habilitados

ModuleVariant
→ qué variante estructurada utiliza un módulo

FeatureFlag
→ qué capacidad puntual o experimental se habilita

Module Provider
→ qué implementación concreta ejecuta un módulo

RBAC
→ qué acciones puede realizar el usuario
```

Estas capas se complementan y no se reemplazan entre sí.

### Variantes de módulos

`ModuleVariant` permite seleccionar una variante funcional por tenant para un slot determinado.

Ejemplos:

```text
quotes.editor
operations.requirements
reporting.workspace
clients.provider
```

Cada slot posee un default seguro.

Cuando una empresa no tiene una variante configurada, Yacaré utiliza el comportamiento estándar.

La regla conceptual es:

```text
variante del tenant
↓
si existe y es válida
→ utilizarla

si no
→ fallback seguro STANDARD
```

Las variantes se resuelven mediante servicios centrales y no mediante condicionales por empresa dentro de componentes o servicios.

Se evita explícitamente:

```text
if (company.slug === "cliente-x")
```

o estructuras como:

```text
src/company-a
src/company-b
```

### Feature flags

Se incorpora `FeatureFlag` para activaciones puntuales, experimentales o graduales.

Los flags pueden resolverse por:

```text
COMPANY
ROLE
USER
```

La prioridad efectiva es:

```text
USER
↓
ROLE
↓
COMPANY
↓
default del catálogo
```

Los defaults de capacidades experimentales son seguros y permanecen deshabilitados salvo configuración explícita.

Ejemplos de flags preparados:

```text
quotes.margin_guard_v2
operations.requirements_v2
reporting.executive_kpis
```

### Relación entre flags, módulos y RBAC

Los feature flags no reemplazan permisos.

La autorización efectiva continúa respetando:

```text
Session
↓
TenantContext
↓
CompanyModule
↓
RBAC
↓
FeatureFlag / Variante
↓
Acción
```

Un flag habilitado no concede por sí mismo acceso a una acción.

Además, un flag asociado a un módulo queda efectivamente deshabilitado si el módulo padre no está contratado o se encuentra apagado.

Ejemplo:

```text
quotes.margin_guard_v2 = true
quotes = false

Resultado efectivo:
quotes.margin_guard_v2 = false
```

Reactivar el módulo permite volver a utilizar el override previamente configurado.

### Resolver central de capacidades

`TenantContext` consume un resolver central y expone capacidades efectivas del tenant.

La resolución incluye:

```text
enabledModules
variants
features
featureConfigs
```

Esto evita variables o decisiones distribuidas entre componentes.

También se incorpora:

```text
GET /api/tenant/capabilities
```

para consultar las capacidades resueltas del tenant autenticado y facilitar diagnóstico y validación.

### Providers intercambiables por tenant

P3.33 evoluciona el concepto de variante para permitir que cualquier módulo pueda seleccionar una implementación concreta por empresa.

Cada módulo del catálogo posee conceptualmente un slot:

```text
<module>.provider
```

Ejemplos:

```text
clients.provider
catalog.provider
resources.provider
employees.provider
quotes.provider
operations.provider
invoicing.provider
reporting.provider
```

Los 25 módulos del catálogo derivan su provider slot con:

```text
default = standard
```

La selección se realiza mediante un registry central y carga dinámica.

Esto permite agregar implementaciones específicas sin alterar el core del módulo ni crear branching por `companyId`.

### Provider standard y providers específicos

Cada módulo puede mantener una implementación:

```text
providers/standard
```

y agregar otras cuando un cliente requiera una diferencia real:

```text
providers/acme
providers/maga
providers/enterprise
```

La arquitectura permite que un provider modifique, según el dominio:

```text
UI
servicios
validaciones
handlers
persistencia específica
comportamiento funcional
```

sin perder las fronteras comunes de:

```text
tenant
CompanyModule
RBAC
auditoría
URLs públicas
```

No es obligatorio duplicar un módulo completo.

Un provider específico puede reutilizar la implementación estándar y sobrescribir únicamente la parte que cambia.

### Clientes como módulo de referencia

Clientes es el primer módulo integrado de punta a punta con providers reales.

Las rutas públicas permanecen estables:

```text
/dashboard/clients
/api/clients
/api/clients/[id]
```

pero internamente la resolución sigue:

```text
Tenant
↓
CompanyModule clients
↓
ModuleVariant clients.provider
↓
Provider registry
↓
provider seleccionado
```

El provider `standard` conserva el comportamiento existente.

También se incorporó un template reutilizable para providers específicos.

### Foundation global de providers

Además de la integración real de Clientes, se incorporó una foundation global para que cualquiera de los 25 módulos pueda adoptar el mismo patrón.

El objetivo es que futuras variantes como:

```text
quotes.provider = acme
operations.provider = enterprise
invoicing.provider = custom
```

se implementen utilizando el mismo registry y contrato, sin diseñar una arquitectura nueva para cada dominio.

La foundation global define el mecanismo de selección; la delegación funcional completa se incorpora módulo por módulo cuando exista una necesidad real.

### Platform Admin

La administración de cada tenant incorpora secciones específicas para:

```text
Variantes
Feature flags
```

desde:

```text
/platform/companies/[id]
```

El Platform Admin puede configurar variantes y flags manteniendo el aislamiento por empresa.

Los cambios utilizan catálogos centrales de claves válidas para impedir valores arbitrarios o inconsistentes.

### Auditoría

Los cambios relevantes quedan auditados mediante eventos específicos:

```text
PLATFORM_MODULE_VARIANT_CHANGE
PLATFORM_FEATURE_FLAG_CHANGE
```

La auditoría conserva información suficiente para identificar:

```text
actor
empresa
slot / flag
valor anterior
valor nuevo
fecha
```

### Prueba funcional de provider por tenant

Para validar el patrón completo se incorporó temporalmente una variante `demo` del provider de Clientes.

La variante reutiliza el comportamiento estándar y modifica únicamente elementos visibles de la interfaz.

Ejemplo:

```text
standard
→ Clientes
→ Cliente

demo
→ Clientes - Variante Demo
→ Cliente / Razón social
```

La prueba funcional realizada fue:

```text
Tenant A
clients.provider = demo

Tenant B
clients.provider = standard
```

Se verificó que:

- el Tenant A utiliza la variante Demo;
- el Tenant B conserva el comportamiento Standard;
- ambas empresas mantienen las mismas URLs públicas;
- no se mezclan datos entre tenants;
- RBAC continúa aplicándose;
- el CRUD y la persistencia estándar permanecen disponibles;
- volver de `demo` a `standard` restaura la experiencia original;
- no se pierden clientes ni información al cambiar de provider.

Esta prueba confirma que una empresa puede utilizar una implementación distinta de un módulo sin forkear globalmente Yacaré.

### Validación técnica

P3.33 fue validado mediante:

```text
npx tsc --noEmit

npm run module-providers:check
npm run module-providers-global:check
npm run module-variants:check
npm run company-modules:check
npm run rbac:check
npm run audit:check

npm run build
```

Los checks validan, entre otros aspectos:

- existencia de `ModuleVariant` y `FeatureFlag`;
- unicidad de variantes por slot y empresa;
- unicidad de overrides por scope;
- defaults seguros;
- prioridad `USER → ROLE → COMPANY → default`;
- aislamiento por tenant;
- integración con entitlements;
- que los flags no reemplacen RBAC;
- auditoría;
- resolución central desde `TenantContext`;
- foundation global de providers;
- 25 slots `<module>.provider`;
- fallback `standard`;
- ausencia de forks hardcodeados por empresa;
- registry dinámico;
- integración real de Clientes;
- provider standard;
- template para providers específicos.

También se validó correctamente el build de producción con Next.js/Turbopack.

Con P3.33, Yacaré queda preparado para ofrecer comportamientos diferenciados por empresa sin sacrificar un core común, permitiendo desde pequeñas variaciones configurables hasta implementaciones completas de un módulo mediante providers intercambiables.

---

## P3.38 — Operaciones en tabla

El listado `/dashboard/operations` utiliza una tabla de alto volumen con búsqueda, filtros por cliente, estado, responsable y fecha de inicio, ordenamiento por columna, encabezados fijos y paginación de 25/50/100 filas. La selección de columnas se guarda **por usuario** mediante `UserPreference.operationsTableColumns` y se valida en backend.

El botón de creación requiere `operations.create`; la eliminación de borradores requiere `operations.delete` y continúa pasando por la API existente. Abrir una fila navega al detalle anterior sin modificaciones. No hay edición inline de estados, fechas o cantidades. En P3.38 la paginación era client-side. A partir de P5.52 el listado principal incorpora paginación del lado PostgreSQL; consultar el apartado de estado de desarrollo al comienzo de este documento.

Checks: `npm run operations-table:check`, `npx tsc --noEmit`, `npm run build`.

---

## Funcionalidades actuales

### Autenticación y multiempresa

- Inicio de sesión mediante Better Auth.
- Gestión y recuperación de sesión.
- Cierre de sesión.
- Registro de usuarios.
- Protección de rutas autenticadas.
- Soporte multiempresa mediante membresías `CompanyUser`.
- Un mismo usuario puede pertenecer a múltiples empresas sin duplicar su identidad.
- Empresa activa persistida y validada desde servidor.
- Selector de empresa para usuarios con múltiples membresías activas.
- Contexto de tenant reutilizable para resolver el alcance de empresa.
- Invitaciones seguras para incorporar usuarios a empresas existentes.
- Activación y desactivación de membresías sin eliminar al usuario global.
- Protección del último `OWNER` activo de una empresa.
- Separación de información por `companyId`.
- Validación explícita de orígenes confiables para los flujos de autenticación.
- Control de acceso por roles y permisos (RBAC) a nivel empresa.
- Roles base `OWNER`, `ADMIN` y `MEMBER`.
- Soporte para roles personalizados.
- Autorización backend mediante `requirePermission(...)`.

La autenticación fue estabilizada para soportar correctamente los orígenes de desarrollo autorizados sin deshabilitar las protecciones CSRF de Better Auth.

La pertenencia a una empresa existente ya no se resuelve mediante selección libre durante el registro. Las nuevas membresías se crean a través de invitaciones autorizadas o mediante la creación controlada de un nuevo tenant con su `OWNER` inicial.

Nota histórica: en esta etapa inicial la entrega por correo estaba pendiente. En la preparación de la demo se incorporó un proveedor de correo opcional, sujeto a su configuración de remitente y restricciones del proveedor.

---

### Dashboard

El Dashboard centraliza información operativa real de la empresa.

Incluye:

- Presupuestado del mes.
- Productos activos.
- Clientes activos.
- Operaciones activas.
- Evolución de presupuestos de los últimos 30 días.
- Estado del stock.
- Últimos presupuestos.
- Próximas operaciones.
- Alertas de stock con navegación directa a la vista filtrada.

El buscador global permite localizar rápidamente clientes, productos, servicios, recursos, Packs, Presupuestos y Operaciones.

Puede abrirse también mediante:

```text
Ctrl + K
```

---

### Catálogo

Gestión unificada de:

- Productos.
- Servicios.
- Categorías.
- SKU.
- Costos.
- Precios.
- Unidades.
- Estado activo/inactivo.
- Configuración opcional de control de stock.

Los productos y servicios funcionan como maestros reutilizables por el resto del sistema.

---

### Stock

Yacaré incluye una vista central de Stock orientada a gestión rápida del inventario.

La pantalla permite visualizar en una única tabla:

- Producto.
- SKU.
- Categoría.
- Unidad.
- Stock físico.
- Stock reservado.
- Stock disponible.
- Stock mínimo.
- Estado.
- Costo.
- Precio.
- Historial de movimientos.

Para productos con control de stock:

```text
Stock físico
- Reservado
= Disponible
```

#### Estados de stock

El sistema calcula automáticamente el estado operativo de cada producto:

```text
IN_STOCK
LOW_STOCK
OUT_OF_STOCK
SHORTAGE
```

Esto permite identificar rápidamente:

- productos con disponibilidad suficiente;
- productos con stock bajo;
- productos sin stock;
- necesidades comprometidas por encima del stock físico disponible.

#### Edición inline

La vista de Stock permite modificar directamente desde la tabla:

- Stock físico.
- Stock mínimo.
- Costo.
- Precio.

La edición de costo, precio y stock mínimo actualiza el maestro del producto.

Los Presupuestos y Operaciones existentes no cambian, ya que conservan snapshots independientes.

#### Ajustes de stock

El stock físico no se almacena como un valor editable aislado.

Cuando el usuario modifica el stock físico desde la tabla, Yacaré calcula la diferencia y genera un movimiento `ADJUSTMENT`.

Ejemplo:

```text
Stock físico anterior: 48
Nuevo stock físico:    52

ADJUSTMENT: +4
```

Esto permite conservar trazabilidad histórica.

#### Movimientos

El sistema soporta movimientos:

```text
INITIAL
IN
OUT
ADJUSTMENT
```

La cantidad utiliza convención algebraica:

```text
INITIAL      positivo
IN           positivo
OUT          negativo
ADJUSTMENT   con signo
```

La pantalla permite registrar movimientos manuales y consultar el historial por producto.

#### Integración con Operaciones

Las Operaciones confirmadas generan reservas de productos.

```text
Stock físico
- Reservas activas
= Stock disponible
```

Al completar una Operación:

```text
ProductReservation RESERVED
→ CONSUMED
→ StockMovement OUT
```

De esta manera, Stock y Operaciones comparten el mismo flujo de inventario.

---

### Framework de importaciones

Yacaré incorpora un pipeline común para importaciones masivas reutilizable entre módulos.

La secuencia estándar es:

```text
UPLOAD
↓
PARSE
↓
VALIDATE
↓
PREVIEW
↓
CONFIRM
↓
PROCESS
↓
RESULT
```

El framework centraliza:

- lectura de archivos Excel y CSV;
- normalización de encabezados;
- normalización de texto;
- parseo de números y booleanos;
- detección de aliases de columnas;
- validación previa;
- generación de preview;
- confirmación;
- procesamiento;
- resultado final;
- registro de adapters por módulo.

Las reglas específicas de negocio permanecen dentro de cada adapter.

Actualmente se encuentran habilitados:

```text
CATALOG
RESOURCES
```

y quedan registrados para habilitación futura:

```text
CLIENTS
SUPPLIERS
EMPLOYEES
STOCK
PRICING
```

Los módulos futuros permanecen deshabilitados hasta contar con un adapter completo.

### Adapters

Cada módulo define su comportamiento mediante un adapter propio.

Conceptualmente:

```text
Import framework
↓
adapter del módulo
↓
reglas de negocio
```

El adapter puede definir:

```text
columns
parser / normalizer
validator
preview mapping
processor
permission
```

De esta manera, el framework no contiene condicionales de negocio específicos de Catálogo, Recursos, Clientes, Proveedores u otros dominios.

### Catálogo

La importación de Catálogo continúa utilizando sus reglas propias.

Entre otras:

```text
match por SKU
```

y mantiene compatibilidad con:

- productos;
- servicios;
- costos;
- precios;
- stock;
- comportamiento operativo;
- archivos legacy compatibles.

La experiencia visible de importación se conserva, pero el flujo pasa a utilizar el motor compartido.

### Recursos

La importación de Recursos conserva sus reglas existentes.

Entre otras:

```text
match por nombre dentro de la empresa
```

ignorando mayúsculas y minúsculas según la lógica previa.

También conserva validaciones de cantidad, capacidad, costo y política de liberación.

La experiencia visible permanece compatible con el flujo anterior.

### Parseo compartido

Las utilidades de Excel/CSV dejan de duplicarse entre módulos.

La capa común resuelve tareas como:

```text
normalizar encabezados
detectar fila de encabezado
leer aliases
parsear números
parsear booleanos
normalizar strings
leer Excel / CSV
```

Los adapters reciben la información parseada y aplican únicamente sus reglas de dominio.

### Endpoints genéricos

El framework incorpora endpoints compartidos:

```text
POST /api/imports/[type]/preview
POST /api/imports/[type]/confirm
```

Ejemplos:

```text
/api/imports/catalog/preview
/api/imports/catalog/confirm

/api/imports/resources/preview
/api/imports/resources/confirm
```

Los próximos módulos pueden incorporarse al mismo pipeline sin crear otra implementación completa de preview/confirm.

### Compatibilidad con rutas existentes

Las rutas históricas de Catálogo y Recursos se conservan como wrappers de compatibilidad.

Esto evita romper integraciones o navegación existente mientras el procesamiento real queda centralizado en el framework.

Conceptualmente:

```text
/api/catalog/import/*
/api/resources/import/*
        ↓
Import framework
        ↓
adapter correspondiente
```

### Permisos

El framework no introduce un permiso genérico que reemplace la autorización del dominio.

Cada adapter conserva su permiso correspondiente.

Actualmente:

```text
catalog.import
resources.import
```

Los futuros adapters deberán declarar explícitamente el permiso requerido.

Esto evita que el framework se convierta en un bypass de RBAC.

### Persistencia

El framework no incorpora una tabla paralela de importaciones.

En esta etapa no se crea:

```text
ImportJob
```

Los datos procesados continúan persistiendo directamente en sus modelos reales:

```text
CatalogItem
Resource
```

y futuros modelos habilitados.

Esto evita crear una segunda fuente de verdad innecesaria.

Un historial persistente de jobs podrá agregarse posteriormente sin modificar la arquitectura de adapters.

### Validación

La implementación fue validada mediante:

```text
npx prisma generate
npx tsc --noEmit
npm run import-framework:check
npm run build
```

El smoke test específico valida 25 assertions relacionadas con:

- las siete etapas del pipeline;
- tipos de importación registrados;
- Catálogo habilitado;
- Recursos habilitado;
- módulos futuros deshabilitados;
- parser compartido;
- backend compartido;
- endpoints genéricos;
- integración de Catálogo;
- integración de Recursos.

Con este módulo, Yacaré deja de duplicar infraestructura de importación entre dominios y queda preparado para incorporar nuevas cargas masivas mediante adapters reutilizables.

---

### Clientes

Gestión de clientes con información como:

- Nombre.
- Razón social.
- CUIT / identificación fiscal.
- Email.
- Teléfono.
- Dirección.
- Ciudad.
- Notas.

Los clientes pertenecen siempre a una empresa.

---

### Recursos

Los recursos representan elementos internos necesarios para prestar un servicio o ejecutar una operación.

Ejemplos:

- Personas.
- Equipos.
- Vehículos.
- Espacios.
- Herramientas.
- Activos internos.

Cada recurso puede tener:

- Costo.
- Precio opcional.
- Unidad.
- Capacidad.
- Cantidad total.
- Política de liberación (`AUTO` o `MANUAL`).

La disponibilidad se calcula dinámicamente según reservas que se superponen con la franja horaria de una Operación.

---

### Packs

Los Packs permiten crear combinaciones reutilizables de:

- Productos.
- Servicios.
- Recursos.
- Otros Packs.

Los Packs pueden contener Packs anidados y funcionan como plantillas reutilizables.

El sistema calcula recursivamente:

- Costo.
- Precio base.
- Ganancia.
- Margen.

Se evita la creación de referencias circulares entre Packs.

Un Pack define principalmente **qué se vende o qué se necesita para prestar una propuesta**, mientras que una Lista de precios define **a qué tarifa se valoran sus componentes**.

```text
Pack
→ composición reutilizable

Price List
→ política tarifaria

Presupuesto
→ snapshot comercial resultante
```

De esta manera, el mismo Pack puede reutilizarse con distintas listas o períodos sin duplicar su composición.

---

### Presupuestos

Los Presupuestos representan una propuesta comercial concreta para un cliente.

Permiten:

- Seleccionar cliente.
- Agregar productos.
- Agregar servicios.
- Agregar recursos.
- Agregar Packs.
- Utilizar Packs anidados.
- Modificar cantidades.
- Modificar costos y precios dentro del presupuesto.
- Definir un precio final comercial.
- Gestionar estados.
- Visualizar una versión comercial.
- Generar PDF.

Estados disponibles:

```text
DRAFT
SENT
ACCEPTED
REJECTED
CANCELLED
```

Los Presupuestos utilizan un modelo de **snapshot**.

```text
Cambiar el maestro
≠
Cambiar presupuestos existentes
```

Al crear un Presupuesto puede seleccionarse una Lista de precios y una fecha de tarifación. Los ítems incorporados toman la tarifa vigente correspondiente y guardan su resultado como snapshot, por lo que cambios futuros en listas, períodos o precios no alteran Presupuestos existentes.

---

### Operaciones

Las Operaciones representan la ejecución real de algo que la empresa debe realizar.

Una Operación puede:

```text
Crearse manualmente
        o
Nacer desde un presupuesto aceptado
```

El cliente es opcional.

#### Estados operativos

```text
DRAFT
PLANNED
IN_PREPARATION
IN_PROGRESS
COMPLETED
CANCELLED
```

El flujo principal es:

```text
Borrador
↓
Planificada
↓
En preparación
↓
En curso
↓
Completada
```

Los estados `COMPLETED` y `CANCELLED` se consideran terminales dentro del flujo operativo actual.

El estado operativo de una Operación se mantiene separado de su estado logístico. `OperationStatus` representa la ejecución general, mientras que `LogisticsStatus` representa exclusivamente el avance de preparación del depósito.

#### Composición

Una Operación puede contener:

- Productos.
- Servicios.
- Recursos.
- Packs.
- Packs anidados.

Las Operaciones utilizan snapshots independientes.

```text
Pack maestro
↓
Snapshot del Presupuesto
↓
Snapshot de la Operación
```

#### Necesidades operativas

El sistema consolida automáticamente:

```text
Productos
Servicios
Recursos
Costo estimado
```

Las cantidades consideran Packs y Subpacks de forma recursiva.

#### Disponibilidad y reservas

Antes de confirmar una Operación, Yacaré calcula disponibilidad de productos y recursos dentro del intervalo operativo correspondiente.

Para productos `CONSUMABLE`, se mantiene el cálculo sobre stock físico y reservas activas:

```text
Stock físico
- Reservas activas
= Disponible

Necesario
- Disponible
= Faltante
```

Para productos `RETURNABLE`, la disponibilidad considera el intervalo de alquiler y el estado físico del inventario:

```text
Stock propio utilizable
+ Subalquiler disponible
- Reservas solapadas
- Unidades todavía afuera
- Unidades fuera de servicio
= Disponible
```

Los subalquileres confirmados pueden aportar capacidad temporal adicional cuando su producto, tenant e intervalo corresponden. La capacidad subalquilada se integra al mismo motor de disponibilidad y no modifica el stock físico propio.

Las reservas de retornables conservan `startsAt` y `endsAt`, permitiendo reutilizar la misma capacidad en intervalos que no se solapan.

Las unidades `PREPARED`, `DELIVERED`, `RETURNED`, `DAMAGED`, `IN_REPAIR`, `LOST` o `WRITTEN_OFF` no se consideran disponibles como unidades libres de depósito.

Para recursos:

```text
Cantidad total
- Reservado en la franja horaria
= Disponible

Necesario
- Disponible
= Faltante
```

Cuando una Operación utiliza retornables o recursos sujetos a disponibilidad temporal, debe contar con un intervalo válido para poder confirmar sus reservas.

La confirmación queda bloqueada cuando la capacidad requerida supera la disponibilidad real. La validación se ejecuta nuevamente en backend dentro de la misma transacción que crea o sincroniza las reservas.

Para evitar sobrerreserva por concurrencia, Yacaré utiliza locks transaccionales de PostgreSQL por empresa y producto/recurso antes de recalcular y persistir capacidad.

#### Lifecycle operativo

Al confirmar:

```text
DRAFT
→ PLANNED
→ reservas de productos y recursos
```

Al completar:

```text
Productos reservados
→ CONSUMED
→ StockMovement OUT

Recursos AUTO
→ RELEASED

Recursos MANUAL
→ PENDING_RELEASE
→ RELEASED mediante liberación manual
```

Al cancelar:

```text
Reservas activas
→ CANCELLED
```

#### Resincronización de reservas

Las Operaciones confirmadas pueden seguir siendo modificadas mientras estén en:

```text
PLANNED
IN_PREPARATION
IN_PROGRESS
```

Cuando cambia su composición o planificación, Yacaré resincroniza automáticamente las reservas.

Esto incluye:

- Cambio de cantidades.
- Alta o baja de productos.
- Alta o baja de recursos.
- Alta o baja de Packs.
- Cambio de cantidades de Packs.
- Cambio de fechas y horarios.

Las Operaciones `COMPLETED` y `CANCELLED` quedan bloqueadas para edición operativa.

#### Vista operativa

Cada Operación posee una hoja operativa de uso interno.

Incluye:

- Cliente.
- Tipo.
- Estado.
- Fechas.
- Ubicación.
- Presupuesto de origen.
- Productos necesarios.
- Servicios necesarios.
- Recursos necesarios.
- Costo estimado.
- Notas internas.

También puede imprimirse y exportarse a PDF.

---

## Eliminación segura

Yacaré aplica reglas de eliminación para preservar la trazabilidad del negocio.

La eliminación definitiva solo se permite cuando una entidad no posee dependencias relevantes o historial operativo.

Ejemplos:

- Clientes sin uso pueden eliminarse.
- Clientes con historial deben desactivarse.
- Productos o Servicios con movimientos, reservas o uso histórico no pueden eliminarse.
- Recursos utilizados en Packs, Presupuestos, Operaciones o reservas deben conservarse.
- Packs utilizados por otras entidades no pueden eliminarse.
- Presupuestos solo pueden eliminarse mientras estén en `DRAFT`.
- Operaciones solo pueden eliminarse mientras estén en `DRAFT` y no hayan sido confirmadas.

Cuando una entidad ya forma parte de la historia del negocio, Yacaré prioriza desactivación o conservación en lugar de borrado físico.

---

## Conceptos principales

### Producto

Bien vendible o consumible.

### Servicio

Prestación comercial suficientemente atómica.

### Recurso

Elemento interno necesario para realizar una actividad.

### Pack

Combinación reutilizable de productos, servicios, recursos y otros Packs.

### Presupuesto

Instancia comercial editable creada para un cliente determinado.

### Operación

Representa la ejecución real.

```text
Presupuesto
→ Qué ofrecemos y a qué precio

Operación
→ Qué tenemos que hacer para cumplirlo
```

---

## Arquitectura

El proyecto utiliza inicialmente una arquitectura de **monolito modular**.

```text
src/
├── app/
├── components/
├── modules/
├── lib/
└── generated/
```

La lógica de negocio se mantiene separada de las vistas y de los endpoints.

---

## Stack tecnológico

- Next.js
- React
- TypeScript
- PostgreSQL
- Prisma
- Tailwind CSS
- Better Auth
- React PDF
- Docker

---

## Membresías, invitaciones y empresa activa

La relación entre usuarios y empresas se resuelve mediante membresías:

```text
User
├── CompanyUser → Empresa A
├── CompanyUser → Empresa B
└── activeCompanyId → Empresa activa
```

Un usuario puede pertenecer a múltiples empresas sin duplicar su identidad.

Para empresas existentes, las nuevas membresías se crean mediante invitaciones autorizadas. El usuario no puede seleccionar arbitrariamente una empresa durante el registro.

Las invitaciones:

- pertenecen a una empresa específica;
- están asociadas a un email;
- utilizan tokens aleatorios seguros;
- almacenan únicamente el hash del token;
- expiran;
- pueden revocarse;
- solo pueden aceptarse una vez.

La empresa activa se valida en servidor contra las membresías activas del usuario antes de utilizarse como contexto de negocio.

La resolución de tenant sigue el flujo:

```text
Session
↓
Membership activa
↓
Empresa activa validada
↓
TenantContext
↓
Datos del tenant
```

Las membresías pueden desactivarse de manera independiente sin eliminar al usuario global. Yacaré evita además dejar una empresa sin ningún `OWNER` activo.

---

## Roles y permisos (RBAC)

Yacaré implementa control de acceso basado en roles y permisos por empresa.

La autorización sigue el modelo:

```text
User
↓
CompanyUser
↓
CompanyUserRole
↓
Role
↓
RolePermission
↓
Permission
```

Los roles base son:

- `OWNER`;
- `ADMIN`;
- `MEMBER`.

`OWNER` es un rol de sistema inmutable y conserva todos los permisos.

`ADMIN` y `MEMBER` se crean con una configuración inicial, pero sus permisos pueden adaptarse por empresa.

También pueden crearse roles personalizados, por ejemplo:

```text
Comercial
Depósito
Operaciones
Administración
Contabilidad
```

Los permisos utilizan el formato:

```text
recurso.accion
```

Ejemplos:

```text
clients.read
clients.create
clients.update
clients.delete

inventory.read
inventory.adjust

quotes.read
quotes.create
quotes.approve

operations.read
operations.confirm

users.invite
users.manage

roles.read
roles.manage
```

La validación principal se realiza en backend mediante un guard central:

```text
requirePermission(...)
```

El guard valida:

```text
Session
↓
TenantContext
↓
Membership ACTIVE
↓
Roles
↓
Permissions
↓
Authorized / Forbidden
```

La interfaz puede ocultar acciones según permisos, pero la autorización del servidor continúa siendo obligatoria incluso si un endpoint se invoca directamente.

### Administración de roles

La pantalla de Roles y permisos utiliza una matriz de permisos tipo planilla:

```text
Permiso × Rol
```

Permite:

- expandir y contraer grupos de permisos;
- expandir o contraer todos los grupos;
- buscar roles;
- buscar permisos;
- editar `ADMIN` y `MEMBER`;
- crear roles personalizados;
- modificar nombre, descripción y permisos de roles personalizados;
- eliminar roles personalizados;
- mantener `OWNER` bloqueado e inmutable;
- seleccionar o quitar permisos por grupo;
- utilizar encabezados y columnas sticky para facilitar la navegación en matrices grandes.

Los roles personalizados pueden eliminarse incluso si poseen asignaciones. En ese caso se eliminan esas asignaciones y los usuarios conservan su rol base.

### Asignaciones

Cada usuario conserva exactamente un rol base:

```text
OWNER
o
ADMIN
o
MEMBER
```

y puede recibir adicionalmente uno o más roles personalizados.

Los permisos acumulados son la unión de todos sus roles.

La tabla de asignaciones permite buscar usuarios por nombre o email y administrar fácilmente sus roles.

La base de datos también impide asignar a un miembro de una empresa un rol perteneciente a otra empresa.

---

## Fundación database-per-tenant

Yacaré incorpora una frontera arquitectónica para soportar, de forma gradual, una base PostgreSQL independiente por empresa sin duplicar código ni reescribir los módulos de negocio.

La arquitectura objetivo es:

```text
Control Database
├── User
├── Company
├── CompanyUser
├── Role
├── Permission
├── TenantConnection
├── Subscription
├── CompanyModule
└── metadata de control
        ↓
   getTenantDb(context)
        ↓
Tenant Database
├── Clients
├── Catalog
├── Resources
├── Packs
├── Quotes
├── Operations
├── Stock
├── Logistics
└── Finance
```

La fase actual no mueve físicamente los datos de negocio. Los tenants existentes se registran como:

```text
SHARED_DATABASE
```

y siguen utilizando la base PostgreSQL compartida actual.

### Tenant registry

Cada empresa posee un registro `TenantConnection` con información de infraestructura como:

```text
mode
status
provider
schemaVersion
migrationStatus
secretRef
lastMigrationAt
lastHealthCheckAt
lastBackupAt
lastRestoreAt
credentialsRotatedAt
```

Los estados permiten representar situaciones como:

```text
ACTIVE
PROVISIONING
MIGRATION_REQUIRED
SUSPENDED
ARCHIVED
ERROR
```

y los modos:

```text
SHARED_DATABASE
DEDICATED_DATABASE
```

### Resolución de base

Los módulos de negocio deben resolver su base mediante:

```text
TenantContext
↓
getTenantDb(context)
↓
Prisma Client del tenant
```

Los módulos no conocen directamente la URL concreta de PostgreSQL.

Si un tenant está suspendido, archivado, en error o posee una migración fallida, el acceso a su base de negocio se bloquea de manera fail-safe.

Una base dedicada nunca realiza fallback automático hacia la base compartida.

### Credenciales

Las credenciales PostgreSQL de tenants dedicados no se almacenan en texto plano dentro de la base de control.

`TenantConnection` conserva únicamente una referencia:

```text
secretRef
```

por ejemplo:

```text
env:TENANT_KAIROS_DATABASE_URL
```

La credencial real se resuelve externamente en runtime.

### Pooling y cache

La capa tenant queda preparada para reutilizar conexiones mediante cache de Prisma Client y connection pooling.

La configuración puede controlarse mediante variables como:

```text
TENANT_DB_POOL_MAX
TENANT_DB_POOL_IDLE_TIMEOUT_MS
TENANT_DB_CACHE_TTL_MS
TENANT_DB_CACHE_MAX
```

Esto permite limitar conexiones concurrentes y expulsar clientes inactivos.

### Lifecycle de infraestructura

Se define un contrato de infraestructura para operaciones como:

```text
provision
migrate
backup
restore
rotateCredentials
archive
```

Estas acciones no se ejecutan directamente desde una request web. La implementación futura podrá delegarse a tooling, workers o proveedores de infraestructura.

La capa de control mantiene el estado y metadata necesaria para coordinar estas operaciones.

### Migraciones por tenant

El lifecycle de migración queda preparado para estados como:

```text
PENDING
RUNNING
CURRENT
FAILED
```

Esto permitirá aplicar y monitorear migraciones de forma independiente por tenant.

### Nuevas empresas

La creación de una nueva empresa también registra automáticamente:

```text
Company
├── TenantConnection
├── Subscription
├── OWNER
└── RBAC base
```

Actualmente el `TenantConnection` inicial utiliza `SHARED_DATABASE`.

### Primer módulo sobre la nueva frontera

Clientes funciona como módulo de referencia para la nueva arquitectura:

```text
getActiveTenant()
↓
getTenantDb(context)
↓
Clients
```

El resto de los módulos podrá migrarse progresivamente siguiendo el mismo patrón sin modificar su comportamiento funcional.

---

## Productos consumibles y retornables

Yacaré separa el tipo comercial de un ítem de su comportamiento operativo.

El tipo comercial continúa siendo:

```text
PRODUCT
SERVICE
```

Para productos se incorpora además:

```text
CONSUMABLE
RETURNABLE
NON_STOCK
```

Ejemplos:

```text
Coca-Cola
→ PRODUCT + CONSUMABLE

Silla Tiffany
→ PRODUCT + RETURNABLE

Producto sin gestión física
→ PRODUCT + NON_STOCK

Bartender
→ SERVICE
```

Los productos existentes se migran preservando el comportamiento previo:

```text
PRODUCT + trackStock=true
→ CONSUMABLE

PRODUCT + trackStock=false
→ NON_STOCK
```

Los servicios continúan sin comportamiento operativo de inventario.

### Stock y Operaciones

`CONSUMABLE` y `RETURNABLE` participan del control de stock, pero siguen ciclos físicos diferentes. `NON_STOCK` no participa del inventario físico.

Para consumibles, el flujo existente se mantiene:

```text
CONSUMABLE
RESERVED
→ CONSUMED
→ StockMovement OUT
```

Para retornables, la reserva comercial y el movimiento físico se modelan por separado:

```text
Reserva comercial
≠
Movimiento físico
```

Reservar una unidad retornable reduce su disponibilidad comercial, pero no implica que haya salido del depósito. La salida física se registra cuando ocurre una entrega real mediante el lifecycle de inventario retornable.

Los retornables utilizan balances físicos y movimientos auditables propios, sin generar un `StockMovement OUT` definitivo como si fueran consumibles.

### Snapshots

El comportamiento operativo se conserva en:

```text
QuoteItem.operationalTypeSnapshot
OperationItem.operationalTypeSnapshot
```

Así, modificar posteriormente el maestro no cambia el significado operativo de Presupuestos u Operaciones existentes.

### Importación masiva

La importación de Catálogo incorpora:

```text
Comportamiento Operativo
```

con valores:

```text
CONSUMABLE
RETURNABLE
NON_STOCK
```

Los archivos anteriores siguen siendo compatibles. Si la columna no existe, el comportamiento se deriva desde `Controla Stock`.

---

## Principio multiempresa

Toda información de negocio pertenece a una empresa.

```text
User
↓
CompanyUser
↓
Company
↓
Datos de negocio
```

Los accesos a información se validan utilizando la empresa activa.

---

## Flujo actual del sistema

```text
Login
↓
Empresa activa
↓
Clientes
↓
Catálogo
↓
Recursos
↓
Packs
↓
Presupuesto
↓
Versionado / duplicación comercial
↓
Vista comercial / PDF
↓
Aceptación
↓
Operación
↓
Agenda operativa / planificación
↓
Necesidades y disponibilidad
↓
Confirmación
↓
Reservas
↓
Preparación logística
↓
Remito / Entrega
↓
Ejecución
↓
Completada / Cancelada
↓
Consumo de stock / liberación de recursos
↓
Gestión central de Stock
```

---

## Inventario físico avanzado para retornables

### Returnable inventory lifecycle

Yacaré incorpora un modelo específico para representar el ciclo físico de los productos `RETURNABLE` sin confundirlo con las reservas comerciales de una Operación.

La regla central es:

```text
Reserva comercial
≠
Movimiento físico
```

Reservar una silla, mesa, equipo u otro activo retornable compromete disponibilidad, pero no significa que ese activo haya salido físicamente del depósito. La salida física se registra únicamente cuando existe un movimiento real, por ejemplo una entrega.

### Estados físicos

El inventario retornable permite representar cantidades según su situación física/logística:

- en depósito;
- reservado;
- preparado;
- entregado;
- devuelto;
- dañado;
- en reparación;
- perdido;
- dado de baja.

Estos estados permiten distinguir inventario disponible en depósito de unidades comprometidas, preparadas, entregadas, devueltas, dañadas, en reparación, perdidas o dadas de baja.

### Movimientos físicos

Los cambios del inventario retornable se registran mediante movimientos auditables:

```text
INITIAL
PURCHASE
ADJUSTMENT
DELIVERY
RETURN
DAMAGED_RETURN
LOSS
REPAIR
WRITE_OFF
```

Cada movimiento representa un hecho físico del inventario y conserva trazabilidad independiente de la reserva comercial.

### Persistencia y aislamiento multiempresa

El lifecycle utiliza balances físicos y movimientos de inventario retornable vinculados exclusivamente a productos `RETURNABLE`.

Los registros se encuentran aislados por tenant y los balances físicos no pueden quedar en valores negativos.

La implementación queda preparada para evolucionar hacia flujos de preparación, entrega, devolución, daños, reparación, pérdida y baja sin tratar un retornable como un consumible.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npm run returnable-inventory:check
```

El chequeo transaccional valida:

- existencia de balances y movimientos de inventario retornable;
- catálogo completo de estados físicos y tipos de movimiento;
- balances físicos no negativos;
- aislamiento por tenant;
- asociación exclusiva con productos `RETURNABLE`;
- ejecución de datos de smoke test con rollback transaccional.

---

## Disponibilidad avanzada y concurrencia

### Advanced availability and concurrency

Yacaré extiende el motor existente de disponibilidad para representar correctamente alquileres por intervalo y proteger la capacidad frente a confirmaciones concurrentes.

La implementación mantiene la lógica previa de Operaciones, Stock y reservas, incorporando reglas específicas para productos retornables y recursos temporales.

### Intervalos de reserva

Las reservas de productos retornables almacenan el intervalo operativo mediante:

```text
startsAt
endsAt
```

La capacidad se descuenta únicamente frente a otras reservas activas cuyo intervalo se superpone. Esto permite reutilizar las mismas unidades en operaciones que ocurren en fechas diferentes.

Ejemplo:

```text
Operación A: 10/11 → 12/11
Operación B: 10/11 → 12/11
→ compiten por la misma capacidad

Operación C: 15/11 → 17/11
→ puede reutilizar las mismas unidades
```

### Disponibilidad física de retornables

Para inventario `RETURNABLE`, una unidad solo se considera libre cuando está disponible físicamente en depósito.

La disponibilidad conceptual queda preparada como:

```text
Stock propio utilizable
+ Subalquiler disponible
- Reservas solapadas
- Unidades todavía afuera
- Unidades fuera de servicio
= Disponible
```

Las unidades preparadas o entregadas continúan comprometidas; las unidades dañadas, en reparación, perdidas o dadas de baja quedan fuera de servicio. Las unidades retornadas permanecen fuera de la capacidad libre hasta completar su reingreso al depósito utilizable.

### Protección contra sobrerreserva

La validación de capacidad se realiza dentro de la misma transacción que crea o actualiza las reservas.

Antes de recalcular disponibilidad, el sistema toma un lock transaccional PostgreSQL asociado a la empresa y al producto o recurso involucrado. De esta manera, dos confirmaciones simultáneas no pueden aprobarse sobre la misma capacidad obsoleta.

Ejemplo validado:

```text
Stock disponible: 100

Usuario A intenta reservar 80
Usuario B intenta reservar 80
al mismo tiempo

Resultado:
solo una reserva puede confirmarse
```

La segunda transacción espera el lock, vuelve a calcular la disponibilidad y es rechazada si ya no existe capacidad suficiente.

### Integridad y multiempresa

La disponibilidad y los locks se resuelven dentro del tenant correspondiente. Las reservas continúan vinculadas a su `companyId`, Operación y producto/recurso, evitando mezclar capacidad entre empresas.

### Integración con subalquileres

El motor de disponibilidad incorpora capacidad temporal proveniente de subalquileres confirmados sin modificar el stock físico propio.

```text
Stock propio utilizable
+ Subalquiler confirmado y vigente
- Reservas solapadas
- Unidades todavía afuera
- Unidades fuera de servicio
= Disponible
```

Los subalquileres solo suman capacidad cuando:

- pertenecen al mismo tenant;
- corresponden al mismo producto `RETURNABLE`;
- se encuentran en estado `CONFIRMED`;
- su intervalo se superpone con el intervalo de la Operación;
- cuando están asociados a una Operación específica, esa capacidad se reserva conceptualmente para dicha Operación.

Los cambios de estado relevantes reutilizan el mismo lock transaccional por empresa y producto utilizado por la confirmación de Operaciones, evitando inconsistencias entre capacidad externa y reservas concurrentes.

### Migraciones

Se incorporaron las migraciones:

```text
20261028150000_add_advanced_availability
20261028175803_align_advanced_availability_schema
```

La segunda alinea el estado real de PostgreSQL con el esquema Prisma, incluyendo la normalización del índice utilizado por las reservas temporales.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run advanced-availability:check
npm run build
```

El smoke test contra PostgreSQL valida:

- existencia de `startsAt` y `endsAt` en `ProductReservation`;
- existencia del índice compuesto utilizado por disponibilidad;
- concurrencia real con dos conexiones PostgreSQL;
- bloqueo del caso `80 + 80` sobre una capacidad de `100`;
- reutilización de capacidad en intervalos no solapados;
- limpieza de los datos temporales utilizados por la prueba.

---

## Subalquileres

### Subrentals

Yacaré permite cubrir faltantes temporales de inventario retornable incorporando capacidad alquilada a terceros durante un período determinado.

La entidad `Subrental` registra:

- producto;
- proveedor como snapshot textual (`providerName`);
- cantidad;
- fecha/hora desde;
- fecha/hora hasta;
- costo total;
- estado;
- Operación relacionada opcional;
- notas.

El maestro formal de proveedores queda reservado para una etapa posterior. El nombre del proveedor se conserva como snapshot histórico para no bloquear el uso del módulo actual.

### Estados

Los subalquileres utilizan:

```text
DRAFT
CONFIRMED
CANCELLED
COMPLETED
```

Reglas principales:

```text
DRAFT
→ CONFIRMED
→ COMPLETED

o

CONFIRMED
→ CANCELLED
```

Los borradores pueden editarse o eliminarse. Los registros confirmados pasan a formar parte del cálculo de disponibilidad temporal.

### Impacto en disponibilidad

Un subalquiler `CONFIRMED` aumenta temporalmente la capacidad disponible sin modificar el stock físico propio.

Ejemplo:

```text
Stock propio:        80
Subalquiler:         40
-----------------------
Disponible temporal: 120
```

La capacidad adicional solo se considera durante el intervalo correspondiente.

Cuando un subalquiler está asociado a una Operación específica, su capacidad adicional se utiliza únicamente para esa Operación. Cuando no tiene Operación asociada, funciona como capacidad temporal compartida durante el intervalo.

### Concurrencia

La confirmación y cancelación de subalquileres reutiliza el mismo lock transaccional PostgreSQL por empresa y producto que utiliza el motor de disponibilidad avanzada.

Esto evita inconsistencias entre:

```text
confirmación de Operación
y
alta/baja de capacidad subalquilada
```

El cálculo de capacidad continúa realizándose dentro de la transacción protegida.

### Integridad

La implementación valida:

- cantidad mayor a cero;
- costo no negativo;
- intervalo válido;
- producto perteneciente al tenant;
- producto con comportamiento operativo `RETURNABLE`;
- Operación relacionada perteneciente al mismo tenant;
- aislamiento multiempresa.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/subrentals
```

La pantalla permite:

- listar y buscar subalquileres;
- filtrar por estado;
- crear y editar borradores;
- eliminar borradores;
- confirmar;
- cancelar;
- completar;
- vincular una Operación;
- consultar capacidad confirmada;
- consultar costo comprometido.

### Migración y validación

La implementación incorpora la migración:

```text
20261028190000_add_subrentals
```

y fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run subrentals:check
npm run build
```

El smoke test valida, entre otros casos:

```text
80 unidades propias
+
40 unidades subalquiladas confirmadas
=
120 unidades disponibles
```

También valida que los subalquileres en `DRAFT` no aporten capacidad, que la capacidad vinculada a una Operación no se reutilice indebidamente desde otra y que las reglas de integridad se respeten.

---

## Tarifas y listas de precios

### Pricing and rate lists

Yacaré evoluciona el precio único del maestro hacia un modelo de listas, períodos y modalidades de precio sin romper los snapshots históricos de Presupuestos.

La separación conceptual es:

```text
Pack
→ qué vendemos / qué incluye

Price List
→ a qué precio lo vendemos

Presupuesto
→ snapshot comercial definitivo
```

Esto permite reutilizar una misma composición con distintas políticas tarifarias sin duplicar Packs.

### Entidades

El módulo incorpora:

```text
PriceList
PricePeriod
PriceListItem
```

`PriceList` representa una política tarifaria reutilizable por empresa.

`PricePeriod` permite definir períodos específicos dentro de una lista, por ejemplo temporada alta, temporada baja o vigencias comerciales determinadas.

`PriceListItem` vincula una tarifa con productos, servicios o recursos y define la modalidad con la que debe calcularse.

### Modalidades

Se soportan:

```text
PER_UNIT
PER_DAY
PER_PERSON
PER_SERVICE
FIXED
```

Conceptualmente:

```text
PER_UNIT
cantidad × precio

PER_DAY
cantidad × precio × días

PER_PERSON
personas × precio

PER_SERVICE
cantidad × precio

FIXED
precio fijo
```

El multiplicador necesario para modalidades como `PER_DAY` queda preservado en el snapshot del ítem del Presupuesto.

### Resolución de tarifa

Al crear un Presupuesto puede definirse:

- Lista de precios.
- Fecha de tarifación.

La fecha permite resolver el `PricePeriod` vigente.

El orden de resolución es:

```text
Tarifa específica del período
↓
Tarifa base de la lista
↓
Precio maestro actual
```

Si existe una tarifa específica para el período, tiene prioridad. Si no existe, se utiliza la tarifa base de la lista. Si tampoco existe una tarifa configurada, Yacaré conserva el comportamiento previo utilizando el precio maestro actual como fallback.

### Snapshots en Presupuestos

Los Presupuestos mantienen independencia total respecto de cambios futuros de tarifa.

Al incorporar un ítem se preservan datos como:

```text
unitPrice
pricingModeSnapshot
pricingMultiplierSnapshot
priceListNameSnapshot
pricePeriodNameSnapshot
```

Ejemplo:

```text
Tarifa al crear el Presupuesto: 5.000
↓
Snapshot del Presupuesto: 5.000

Tarifa modificada posteriormente: 6.500
↓
Presupuesto existente: continúa en 5.000
```

Cambiar posteriormente una Lista de precios, un período o una tarifa no recalcula automáticamente ítems históricos.

### Integración con Packs

Los Packs siguen siendo plantillas de composición y no sustituyen a las Listas de precios.

Cuando un Pack se incorpora a un Presupuesto:

```text
Pack
↓
Productos / Servicios / Recursos
↓
Resolver Lista + Período
↓
Aplicar modalidad
↓
Guardar snapshot en Presupuesto
```

Así, agregar un ítem directamente o incorporarlo mediante un Pack utiliza la misma lógica tarifaria.

### Interfaz

La administración de tarifas se encuentra disponible en:

```text
/dashboard/pricing
```

Desde allí pueden gestionarse:

- listas de precios;
- lista predeterminada;
- períodos;
- tarifas base;
- tarifas específicas por período;
- productos;
- servicios;
- recursos;
- modalidades de cálculo.

### Migración y validación

La implementación incorpora la migración:

```text
20261028200000_add_pricing_rate_lists
```

y fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run pricing:check
npm run build
```

El smoke test valida, entre otros casos:

- estructura de `PriceList`, `PricePeriod` y `PriceListItem`;
- resolución de tarifa por período;
- modalidad y multiplicador;
- cálculo `cantidad × precio × días`;
- preservación de snapshots frente a cambios posteriores de tarifa;
- integridad multiempresa.

---

## Preparación logística

### Logistics preparation

Yacaré incorpora un flujo específico de preparación de materiales para Operaciones confirmadas, separado del estado operativo general de la Operación.

La separación conceptual es:

```text
OperationStatus
→ estado general de ejecución

LogisticsStatus
→ estado de preparación de depósito
```

Esto permite que una Operación permanezca, por ejemplo, en `PLANNED` mientras el depósito avanza de forma independiente en su preparación.

### Estados logísticos

Se incorpora:

```text
PENDING
IN_PREPARATION
PREPARED
```

Flujo:

```text
PENDING
↓
IN_PREPARATION
↓
PREPARED
```

El cambio de estado logístico no modifica automáticamente `OperationStatus`.

### Preparación parcial

La preparación se registra por producto mediante `LogisticsPreparationItem`.

Cada línea conserva:

```text
companyId
operationId
catalogItemId
preparedQuantity
```

La cantidad necesaria no se duplica en logística. Se calcula desde la composición real de la Operación.

La fórmula es:

```text
Necesario
- Preparado
= Pendiente
```

Ejemplo:

```text
Producto: Copas

Necesario: 120
Preparado: 40
Pendiente: 80
```

Esto permite preparar materiales de forma progresiva sin marcar la Operación completa como preparada antes de tiempo.

### Recalculo de necesidades

`neededQuantity` no se persiste como una segunda fuente de verdad.

Si cambia la composición de una Operación confirmada y sus necesidades se resincronizan, logística utiliza nuevamente la necesidad actual de la Operación para calcular el pendiente.

### Finalización automática

Cuando todos los productos alcanzan la cantidad necesaria:

```text
LogisticsStatus
→ PREPARED
```

Si todavía existe al menos una línea pendiente, la Operación permanece en `IN_PREPARATION`.

### Reglas

La preparación logística solo aplica sobre Operaciones confirmadas y no terminales.

No se permite preparar una cantidad negativa ni superior a la necesidad actual:

```text
preparedQuantity >= 0
preparedQuantity <= requiredQuantity
```

Las Operaciones `COMPLETED` o `CANCELLED` no admiten modificaciones de preparación.

### Interfaz de depósito

La gestión se encuentra disponible en:

```text
/dashboard/logistics
```

La vista de depósito muestra:

```text
Producto
Necesario
Preparado
Pendiente
```

y permite actualizar cantidades de forma parcial.

### Autorización y auditoría

La lectura utiliza el permiso:

```text
operations.read
```

y las modificaciones:

```text
operations.update
```

Las acciones continúan protegidas en backend mediante el sistema RBAC existente.

Los cambios relevantes de preparación quedan auditados mediante eventos de logística, incluyendo inicio de preparación y modificaciones de cantidades preparadas.

### Migración y validación

La implementación incorpora la migración:

```text
20261028210000_add_logistics_preparation
```

y fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run logistics:check
npm run build
```

El smoke test valida, entre otros casos:

```text
Necesario: 10
Preparado: 4
Pendiente: 6
```

y luego:

```text
Preparado: 10
LogisticsStatus = PREPARED
```

sin modificar `OperationStatus`.

También valida estructura, aislamiento multiempresa y reglas de cantidades preparadas.

---

## Remitos y entregas

### Delivery notes and deliveries

Yacaré incorpora remitos numerados y confirmación de entregas reales como un paso separado de la preparación logística.

El flujo queda:

```text
Operación confirmada
↓
Preparación logística
↓
DeliveryNote
↓
Delivery
↓
Impacto físico de inventario
```

Generar, imprimir o emitir un remito no modifica inventario. El movimiento físico ocurre únicamente al confirmar la entrega real.

### Modelos

El módulo incorpora:

```text
DeliveryNote
DeliveryNoteItem
Delivery
```

`DeliveryNote` representa el documento logístico numerado.

`DeliveryNoteItem` conserva las cantidades previstas y efectivamente entregadas por producto.

`Delivery` representa el evento real e irreversible de entrega confirmada.

### Estados del remito

Se soportan:

```text
DRAFT
ISSUED
DELIVERED
VOIDED
```

La anulación requiere un motivo y solo puede realizarse antes de que exista una entrega confirmada.

```text
ISSUED
→ VOIDED
```

Una vez confirmada la salida física:

```text
DELIVERED
→ no puede anularse
```

Las correcciones posteriores deben representarse mediante devoluciones, daños, pérdidas o reingresos, preservando trazabilidad.

### Numeración

Los remitos se numeran secuencialmente por empresa:

```text
R-00000001
R-00000002
R-00000003
```

La generación utiliza una transacción protegida con lock PostgreSQL para impedir números duplicados frente a solicitudes concurrentes.

### Cantidades y entregas parciales

Cada línea permite registrar:

```text
quantity
deliveredQuantity
ownedDeliveredQuantity
externalDeliveredQuantity
```

Esto permite documentar entregas parciales y separar inventario propio de capacidad externa.

Ejemplo:

```text
Cantidad remitida: 120
Entregada:          90
Pendiente:          30
```

El saldo pendiente puede cubrirse posteriormente mediante otro remito.

### Inventario propio y subalquilado

Cuando una entrega combina stock propio y capacidad subalquilada, Yacaré conserva ambos componentes separados.

Ejemplo:

```text
Entrega total:       120
Inventario propio:    80
Subalquiler:           40
```

se registra como:

```text
deliveredQuantity         = 120
ownedDeliveredQuantity    = 80
externalDeliveredQuantity = 40
```

Solo las unidades propias impactan balances físicos de inventario de Yacaré.

Las unidades externas quedan documentadas en el remito sin inflar el stock propio.

### Impacto físico de retornables

Para productos `RETURNABLE`, confirmar una entrega mueve inventario físico:

```text
PREPARED
→ DELIVERED
```

Si fuera necesario reconciliar una preparación física faltante, el flujo conserva trazabilidad mediante:

```text
WAREHOUSE
→ PREPARED
→ DELIVERED
```

La reserva comercial continúa separada del movimiento físico.

### Impacto de consumibles

Para productos `CONSUMABLE`, la entrega confirmada genera:

```text
StockMovement OUT
```

por la cantidad efectivamente entregada.

El cierre posterior de la Operación descuenta únicamente el remanente todavía no entregado, evitando doble consumo.

Ejemplo:

```text
Reserva total: 100

Entrega confirmada: 70
→ Stock OUT 70

Operación COMPLETED:
→ Stock OUT restante 30

Total descontado: 100
```

### Transportista

El módulo registra temporalmente:

```text
carrierName
```

como snapshot textual.

El maestro formal de Transportistas queda reservado para el módulo específico posterior. Esto permite preservar el dato histórico del remito sin adelantar la entidad `Carrier`.

### Responsable y fecha

Al confirmar una entrega se registra:

- fecha real de entrega;
- responsable;
- transportista;
- Operación;
- remito asociado.

Estos datos quedan vinculados al evento `Delivery`.

### PDF

Los remitos pueden imprimirse o exportarse como PDF.

El documento incluye información como:

- empresa;
- número de remito;
- Operación;
- cliente;
- destino;
- transportista;
- fecha;
- productos;
- cantidades remitidas;
- cantidades efectivamente entregadas;
- observaciones;
- responsable de entrega;
- espacio de entrega/recepción.

### Integridad con Operaciones

Una Operación no puede cancelarse directamente cuando posee remitos activos o entregados.

```text
Operation
+
DeliveryNote ISSUED / DELIVERED
→ CANCEL bloqueado
```

Tampoco puede completarse mientras exista un remito `ISSUED` todavía pendiente de entrega o anulación.

Estas reglas evitan documentos logísticos huérfanos o inconsistentes con el lifecycle operativo.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/delivery-notes
```

Desde allí pueden:

- generarse remitos;
- consultar su numeración;
- registrar cantidades;
- confirmar entregas;
- registrar responsable;
- registrar transportista;
- anular con motivo;
- imprimir/exportar PDF;
- consultar entregas parciales.

### Migración y validación

La implementación incorpora la migración:

```text
20261028220000_add_delivery_notes
```

y fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run delivery-notes:check
npm run build
```

El smoke test valida, entre otros casos:

```text
WAREHOUSE = 10

Entrega confirmada = 6

Resultado:
WAREHOUSE = 4
DELIVERED = 6
```

También valida estructura, estados, reglas de cantidad y que una entrega no pueda registrar más unidades que las incluidas en su remito.

---

## Agenda operativa

### Operations agenda

Yacaré incorpora un calendario central para visualizar la planificación operativa de la empresa sin crear una segunda fuente de verdad.

La regla central es:

```text
Operation
↓
Operations Agenda
↓
proyección visual
```

La Agenda no persiste eventos propios. Se alimenta directamente desde las Operaciones y sus datos relacionados.

### Vistas

La pantalla permite navegar mediante:

```text
Día
Semana
Mes
```

y acciones temporales:

```text
Anterior
Hoy
Siguiente
```

Esto permite revisar tanto la operación inmediata como la planificación semanal o mensual.

### Eventos

La agenda representa:

```text
Inicio operación
Entrega
Evento
Retiro
```

La lógica se deriva desde los datos de `Operation`.

Para Operaciones generales:

```text
Operation.startsAt
→ Inicio operación
```

Para Operaciones de tipo `EVENT`:

```text
Operation.startsAt
→ Evento
```

evitando mostrar simultáneamente `Inicio operación` y `Evento` sobre la misma fecha.

### Entrega y retiro planificados

Se incorporan a `Operation`:

```text
deliveryAt
pickupAt
```

Estos campos representan planificación operativa.

Ejemplo:

```text
Entrega planificada: 15/11 12:00
Inicio operación:    15/11 18:00
Retiro planificado:  16/11 03:00
```

La entrega planificada se mantiene separada de la entrega física realmente confirmada.

```text
Operation.deliveryAt
→ cuándo se planifica entregar

Delivery.deliveredAt
→ cuándo se entregó realmente
```

De esta forma, la Agenda puede mostrar planificación sin reemplazar el historial real de entregas.

### Responsable

Se incorpora temporalmente:

```text
responsibleName
```

en `Operation`.

Este valor funciona como snapshot textual hasta incorporar el maestro formal de Empleados.

La Agenda utiliza este dato para visualización y filtrado sin crear una entidad paralela de responsables.

### Filtros

La Agenda permite filtrar por:

- estado;
- tipo;
- cliente;
- responsable.

Todos los filtros operan sobre las Operaciones del tenant activo.

### Fuente única de verdad

No se incorpora una entidad `AgendaEvent`.

Esto evita escenarios como:

```text
Operation.startsAt = 18:00

AgendaEvent.startsAt = 19:00
```

con información contradictoria.

Modificar una Operación actualiza automáticamente su representación en Agenda.

### Integración con entregas reales

Cuando existe una entrega confirmada, la Agenda puede utilizar el dato real:

```text
Delivery.deliveredAt
```

como contexto adicional sobre la planificación.

Esto permite distinguir claramente:

```text
Planificado
vs.
Real
```

sin duplicar lógica logística.

### Integración con Operaciones

Los nuevos campos de planificación forman parte del flujo normal de Operaciones:

- creación manual;
- creación desde Presupuesto;
- edición de Operación existente.

La planificación admite:

```text
deliveryAt
pickupAt
responsibleName
```

Se aplican validaciones temporales para evitar secuencias inconsistentes, por ejemplo un retiro anterior a la entrega o al inicio operativo.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/agenda
```

Las tarjetas del calendario muestran información proveniente de la Operación y permiten navegar hacia su detalle.

### Seguridad y multiempresa

La Agenda reutiliza el permiso:

```text
operations.read
```

y todas las consultas se limitan al `companyId` de la empresa activa.

No introduce permisos ni estructuras de tenant adicionales.

### Base de datos

La implementación no crea una tabla específica para eventos de calendario.

La migración agrega únicamente a `Operation`:

```text
deliveryAt
pickupAt
responsibleName
```

junto con índices orientados a las consultas de agenda.

La migración incorporada es:

```text
20261028233000_add_operations_agenda
```

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run agenda:check
npm run build
```

El smoke test valida:

- existencia de `deliveryAt`;
- existencia de `pickupAt`;
- existencia de `responsibleName`;
- persistencia de planificación;
- índices de consulta;
- inexistencia de una tabla `AgendaEvent`.

Esto garantiza que la Agenda continúe siendo una vista derivada de Operaciones y no una segunda fuente de datos.

---

## Empleados y legajos

### Employee management

Yacaré incorpora gestión operativa de empleados sin mezclar el concepto de persona/legajo con el concepto genérico de capacidad operativa.

La separación conceptual es:

```text
Employee
→ persona / legajo / RRHH

Resource
→ capacidad operativa
```

Un empleado puede estar vinculado opcionalmente a un `Resource`, pero ambos conceptos continúan siendo independientes.

### Modelo de empleado

Se incorpora:

```text
Employee
```

con información de legajo como:

- nombre;
- documento;
- puesto;
- fecha de ingreso;
- fecha de egreso;
- forma de contratación;
- datos bancarios;
- costo;
- estado;
- notas;
- documentación;
- Resource vinculado opcionalmente.

### Estados

Los empleados utilizan:

```text
ACTIVE
INACTIVE
TERMINATED
```

Esto permite conservar legajos históricos sin eliminar físicamente empleados que ya participaron de Operaciones.

### Formas de contratación

Se incorporan:

```text
EMPLOYEE
CONTRACTOR
TEMPORARY
OTHER
```

El módulo representa RRHH operativo y no incluye liquidación de sueldos, recibos, novedades salariales ni payroll.

### Employee y Resource

La relación es opcional:

```text
Employee
   │
   └── Resource?
```

Ejemplos válidos:

```text
Employee: Juan Pérez
Resource: Mozo Juan Pérez
```

```text
Employee: Administrativo
Resource: ninguno
```

```text
Resource: Camioneta
Employee: ninguno
```

Un mismo `Resource` no puede estar asociado simultáneamente a múltiples empleados.

Esto preserva a `Resource` como una abstracción general para personas, equipos, vehículos, espacios u otros activos operativos.

### Documentación del legajo

Se incorpora:

```text
EmployeeDocument
```

para registrar metadata de documentación, por ejemplo:

- DNI;
- contrato;
- apto médico;
- ART;
- carnet;
- certificados.

Cada registro puede conservar:

```text
nombre
tipo
nombre de archivo
URL / referencia
fecha de vencimiento
notas
```

En esta etapa Yacaré no almacena binarios de documentación dentro de la base.

El módulo conserva metadata y una referencia externa, dejando preparado el dominio para integrar posteriormente un storage privado.

### Datos bancarios

El legajo puede registrar:

```text
Banco
Tipo de cuenta
Número de cuenta
CBU / CVU
Alias
```

Estos datos forman parte de información sensible de RRHH.

Los eventos de auditoría registran acciones sobre empleados sin copiar datos bancarios ni contenido de documentación al `AuditLog`.

### Costos

Cada empleado puede registrar un costo operativo.

Este valor representa información de gestión y no constituye una implementación de liquidación salarial.

### Integración con Agenda y Operaciones

La Agenda incorporó inicialmente:

```text
responsibleName
```

como snapshot textual.

Employee management permite evolucionar esta relación mediante:

```text
Operation.responsibleEmployeeId
→ Employee
```

sin eliminar `responsibleName`.

La estructura queda:

```text
Operation
├── responsibleEmployeeId → Employee?
└── responsibleName       → snapshot / fallback histórico
```

De esta manera:

- las nuevas Operaciones pueden vincular un empleado real;
- las Operaciones históricas siguen funcionando;
- modificar o dar de baja un empleado no elimina el snapshot histórico del responsable;
- la Agenda puede evolucionar progresivamente hacia filtros y asignaciones basados en empleados.

El backend valida que el empleado responsable pertenezca al mismo tenant y se encuentre disponible para ser seleccionado según las reglas del módulo.

### Eliminación segura

Un empleado sin historial operativo puede eliminarse.

Cuando el empleado ya está referenciado por Operaciones, se prioriza conservación del legajo:

```text
ACTIVE
→ INACTIVE
```

o:

```text
ACTIVE
→ TERMINATED
```

junto con una fecha de egreso cuando corresponda.

Esto evita perder trazabilidad histórica.

### RBAC

Se incorporan permisos específicos:

```text
employees.read
employees.create
employees.update
employees.delete
```

La gestión de empleados deja de depender de permisos genéricos de Recursos.

Los permisos se integran al sistema RBAC multiempresa existente.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/employees
```

La pantalla permite:

- listar y buscar empleados;
- crear legajos;
- editar datos;
- modificar estado;
- registrar contratación;
- registrar costo;
- registrar datos bancarios;
- vincular un Resource;
- administrar documentación;
- conservar empleados históricos;
- eliminar empleados únicamente cuando no poseen dependencias operativas.

### Base de datos

La implementación incorpora:

```text
Employee
EmployeeDocument
EmployeeStatus
EmploymentType
Operation.responsibleEmployeeId
```

La migración es:

```text
20261029000000_add_employee_management
```

También incorpora permisos RBAC y restricciones de integridad para el vínculo opcional con `Resource`.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run employees:check
npm run build
```

El smoke test valida:

- creación de legajo;
- documentación;
- vínculo opcional `Employee → Resource`;
- unicidad del Resource vinculado;
- integración con Operaciones;
- permisos RBAC;
- aislamiento multiempresa.

La liquidación de sueldos queda explícitamente fuera del alcance de esta etapa.

---

## Transportistas y vehículos

### Carrier management

Yacaré incorpora un maestro específico de transportistas y vehículos para planificar y ejecutar entregas y retiros sin mezclar estos conceptos con Recursos genéricos.

La separación conceptual es:

```text
Carrier
→ actor logístico

Vehicle
→ medio físico
```

Un transportista puede ser propio o externo y puede poseer múltiples vehículos.

### Transportistas

Se incorpora:

```text
Carrier
```

con información como:

- nombre;
- razón social;
- CUIT;
- teléfono;
- tipo;
- banco;
- CBU / CVU;
- alias;
- forma y condiciones de pago;
- notas;
- estado activo/inactivo.

Los tipos soportados son:

```text
INTERNAL
EXTERNAL
```

Esto permite distinguir flota propia de proveedores logísticos externos sin duplicar el dominio.

### Vehículos

Se incorpora:

```text
Vehicle
```

con información como:

- nombre;
- patente;
- tipo;
- marca;
- modelo;
- dimensiones;
- capacidad de carga;
- notas;
- estado activo/inactivo;
- transportista asociado opcional.

Los tipos soportados incluyen:

```text
CAR
VAN
TRUCK
MOTORCYCLE
TRAILER
OTHER
```

Un `Carrier` puede poseer múltiples vehículos.

También puede existir un vehículo sin transportista asociado, por ejemplo cuando forma parte de la flota propia todavía no asignada.

### Alta conjunta de transportista y vehículo

El formulario de alta permite crear un transportista y, opcionalmente, registrar su primer vehículo en el mismo flujo.

La interfaz separa visualmente:

```text
Datos del transportista
+
Vehículo inicial
```

pero internamente persiste dos entidades independientes.

Esto permite una experiencia operativa simple sin sacrificar el modelo de datos.

El vehículo inicial puede registrar:

- modelo;
- patente;
- dimensiones de caja;
- capacidad de carga.

### Asignación a Operaciones

`Operation` puede registrar transportista y vehículo general mediante:

```text
carrierId
vehicleId
```

y una asignación específica para retiro:

```text
pickupCarrierId
pickupVehicleId
```

Esto permite representar, por ejemplo:

```text
Entrega:
Carrier A
Camión 1

Retiro:
Carrier B
Camioneta 2
```

sin crear una entidad `Pickup` prematuramente.

El retiro continúa planificándose mediante:

```text
Operation.pickupAt
```

mientras que Carrier y Vehicle aportan quién y con qué medio se realizará.

### Integración con remitos y entregas

`DeliveryNote` y `Delivery` pueden vincular:

```text
carrierId
vehicleId
```

sin eliminar:

```text
carrierName
```

El nombre textual continúa funcionando como snapshot histórico.

La estructura conceptual queda:

```text
DeliveryNote / Delivery
├── carrierId
├── vehicleId
└── carrierName
```

De esta forma, modificar posteriormente el maestro no altera documentos emitidos ni entregas históricas.

### Compatibilidad histórica

La regla es:

```text
Maestro actual
≠
Documento histórico
```

Si cambia el nombre, razón social o vehículo de un transportista, los documentos existentes conservan su representación histórica mediante snapshot.

### Validaciones

Yacaré valida que:

```text
Carrier.companyId
=
Vehicle.companyId
=
tenant activo
```

y evita combinaciones inconsistentes.

Si un vehículo está asociado a un transportista:

```text
Vehicle.carrierId
```

no puede combinarse accidentalmente con otro Carrier en la misma asignación.

### Eliminación segura

Los transportistas y vehículos pueden eliminarse únicamente cuando no poseen historial operativo.

Si ya están utilizados en:

```text
Operation
DeliveryNote
Delivery
Pickup planificado
```

se prioriza:

```text
isActive = false
```

en lugar de borrado físico.

Esto preserva la trazabilidad de Operaciones y documentos históricos.

### RBAC

Se incorporan permisos específicos:

```text
carriers.read
carriers.create
carriers.update
carriers.delete
```

La administración de transportistas queda protegida por el sistema RBAC multiempresa existente.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/carriers
```

La pantalla permite:

- listar transportistas;
- buscar por nombre, razón social, CUIT o teléfono;
- crear transportistas;
- editar datos;
- administrar información de pago;
- activar/desactivar;
- crear un vehículo inicial;
- agregar múltiples vehículos;
- editar vehículos;
- consultar patente, modelo, dimensiones y capacidad;
- eliminar únicamente cuando no existe historial.

El formulario utiliza modales propios de Yacaré y no depende de `window.prompt()`.

### Base de datos

La implementación incorpora:

```text
Carrier
Vehicle
CarrierType
VehicleType
```

y relaciones con:

```text
Operation
DeliveryNote
Delivery
```

Las migraciones incorporadas son:

```text
20261029010000_add_carrier_management
20261029013000_add_vehicle_dimensions
```

La segunda agrega el campo estructurado de dimensiones al vehículo.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run carriers:check
npm run build
```

El smoke test valida:

- existencia de Carrier;
- existencia de Vehicle;
- asignaciones a Operation;
- asignaciones a DeliveryNote;
- asignaciones a Delivery;
- permisos RBAC;
- integridad multiempresa.

El módulo queda preparado para evolucionar posteriormente hacia flota avanzada, costos logísticos y seguimiento de viajes sin introducir complejidad prematura.

---

## Versionado y duplicación de Presupuestos

### Quote versioning

Yacaré incorpora versionado comercial de Presupuestos sin reemplazar el modelo snapshot existente.

La separación conceptual es:

```text
Quote
→ estado comercial actual del Presupuesto

QuoteVersion
→ snapshot histórico inmutable
```

El objetivo es conservar historial comercial, permitir comparar propuestas y evitar que una propuesta ya enviada o aceptada cambie retroactivamente.

### Versiones

Se incorpora:

```text
QuoteVersion
```

Cada versión conserva:

```text
versionNumber
trigger
statusSnapshot
titleSnapshot
snapshot
createdAt
```

El snapshot contiene una captura completa de la propuesta en ese momento.

Incluye, entre otros datos:

- cliente;
- título;
- descripción;
- moneda;
- grupos;
- ítems;
- productos;
- servicios;
- recursos;
- Packs;
- cantidades;
- costos;
- precios;
- modalidad tarifaria;
- multiplicadores;
- lista de precios;
- período tarifario;
- precio final;
- totales;
- margen.

La versión no depende de referencias vivas al catálogo.

### Triggers de versión

Las versiones pueden originarse por:

```text
MANUAL
SENT
ACCEPTED
```

Una versión manual se crea explícitamente desde el Presupuesto.

Las versiones `SENT` y `ACCEPTED` se generan automáticamente cuando el Presupuesto entra en esos estados.

Ejemplo:

```text
DRAFT
↓
SENT
↓
QuoteVersion 1
trigger = SENT
```

y luego:

```text
SENT
↓
ACCEPTED
↓
QuoteVersion 2
trigger = ACCEPTED
```

### Congelamiento comercial

Se incorpora:

```text
Quote.frozenAt
```

Cuando un Presupuesto entra por primera vez en:

```text
SENT
o
ACCEPTED
```

queda congelado comercialmente.

Desde ese momento no pueden modificarse:

- composición;
- cantidades;
- costos;
- precios;
- precio final;
- grupos;
- Packs;
- productos;
- servicios;
- recursos;
- datos comerciales que formen parte de la propuesta.

La protección se aplica en backend y no depende únicamente de la interfaz.

### Congelamiento persistente

El congelamiento no se revierte por un cambio posterior de estado.

Ejemplo:

```text
DRAFT
↓
SENT
↓
frozenAt definido
↓
REJECTED
```

El Presupuesto continúa congelado.

Esto evita que una propuesta que ya fue enviada al cliente vuelva a modificarse retroactivamente.

Si se necesita una nueva propuesta comercial, debe utilizarse:

```text
Duplicar presupuesto
```

### Duplicación

La acción:

```text
Duplicar
```

crea un nuevo `Quote` independiente.

El nuevo Presupuesto:

```text
status = DRAFT
frozenAt = null
```

y conserva una copia profunda de la propuesta original.

Se copian:

- cliente;
- título;
- descripción;
- moneda;
- lista de precios;
- pricing date;
- precio final;
- notas;
- grupos;
- jerarquía;
- ítems;
- cantidades;
- costos;
- precios;
- snapshots tarifarios.

El historial de versiones no se copia.

La duplicación representa una nueva negociación comercial y no una nueva versión del mismo Presupuesto.

### Diferencia entre duplicar y versionar

```text
Crear versión
→ mismo Quote
→ historial del mismo negocio

Duplicar
→ nuevo Quote
→ nueva propuesta editable
```

Esta distinción evita mezclar historial con nuevas negociaciones.

### Numeración

Las versiones se numeran secuencialmente por Presupuesto:

```text
Versión 1
Versión 2
Versión 3
```

La asignación de números se protege transaccionalmente para evitar duplicados frente a solicitudes concurrentes.

### Historial

Desde el Presupuesto puede consultarse el historial de versiones.

La interfaz muestra información como:

```text
Versión
Trigger
Estado
Fecha
Precio final
```

Esto permite identificar rápidamente qué propuesta fue enviada, aceptada o guardada manualmente.

### Comparación

Una versión histórica puede compararse contra el Presupuesto actual.

La comparación contempla:

- costo;
- precio final;
- cantidad de ítems;
- cantidad de grupos;
- ítems agregados;
- ítems eliminados;
- ítems modificados;
- cantidades;
- costos;
- precios;
- nombres.

Ejemplo:

```text
Versión 2 vs actual

Agregado:
- Servicio de barra

Modificado:
- Menú principal
  cantidad 100 → 120
  precio 35.000 → 38.000
```

### Integración con el modelo snapshot existente

`QuoteVersion` no reemplaza:

```text
QuoteItem
QuoteGroup
pricing snapshots
operational snapshots
```

El Presupuesto continúa utilizando su modelo snapshot normal.

`QuoteVersion` simplemente captura una representación histórica completa de ese estado.

Conceptualmente:

```text
Maestros
↓
Quote snapshot actual
↓
QuoteVersion histórico
```

### Interfaz

En el constructor de Presupuestos se incorporan:

```text
Duplicar
Versiones
Crear versión
Comparar
```

Cuando el Presupuesto está congelado, la interfaz muestra un aviso comercial y bloquea las acciones de edición.

Continúan disponibles acciones de consulta como:

- Vista comercial;
- PDF;
- historial;
- comparación;
- duplicación.

### Seguridad e integridad

La protección de congelamiento se aplica también en backend.

Esto impide que una llamada directa a la API modifique un Presupuesto congelado aunque la interfaz haya sido evitada.

La creación de versiones y duplicaciones continúa limitada al tenant activo.

### Base de datos

La implementación incorpora:

```text
QuoteVersion
QuoteVersionTrigger
Quote.frozenAt
```

La migración es:

```text
20261029020000_add_quote_versioning
```

La migración también realiza backfill sobre Presupuestos existentes en estados:

```text
SENT
ACCEPTED
```

para evitar que propuestas históricamente comercializadas queden editables después de incorporar el módulo.

### API

Se incorporan endpoints para:

```text
GET  /api/quotes/[id]/versions
POST /api/quotes/[id]/versions
POST /api/quotes/[id]/duplicate
```

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run quote-versioning:check
npm run build
```

El smoke test valida:

- estructura de QuoteVersion;
- numeración;
- snapshots históricos;
- congelamiento;
- duplicación;
- aislamiento multiempresa;
- integridad de la información comercial.

Con este módulo, los Presupuestos pueden evolucionar comercialmente sin perder la propuesta exacta que fue enviada o aceptada.

---

## Proveedores

### Supplier management

Yacaré incorpora un maestro formal de proveedores como base reutilizable para compras, gastos, subalquileres, cuentas a pagar y pagos.

La regla central es:

```text
Supplier
→ maestro único de proveedor

SupplierContact
→ contactos asociados
```

El objetivo es evitar proveedores paralelos por módulo y construir una única fuente de verdad administrativa.

### Modelo de proveedor

Se incorpora:

```text
Supplier
```

con información como:

- razón social;
- nombre comercial;
- CUIT;
- condición fiscal;
- clasificación;
- estado;
- dirección;
- ciudad;
- provincia;
- código postal;
- país;
- banco;
- tipo de cuenta;
- número de cuenta;
- CBU / CVU;
- alias;
- notas.

### Estado

Los proveedores utilizan:

```text
ACTIVE
INACTIVE
```

Esto permite conservar proveedores con historial sin eliminarlos físicamente.

### Condición fiscal

Se contemplan condiciones habituales para el contexto argentino:

```text
RESPONSABLE_INSCRIPTO
MONOTRIBUTO
EXENTO
CONSUMIDOR_FINAL
OTHER
```

La condición fiscal forma parte del maestro y queda disponible para futuros módulos de Compras, Facturación y Administración.

### Clasificación

Se incorporan categorías generales:

```text
GOODS
SERVICES
RENTAL
LOGISTICS
MIXED
OTHER
```

Esto permite identificar rápidamente el rol principal del proveedor sin introducir una taxonomía excesivamente compleja.

Ejemplos:

```text
Proveedor de bebidas
→ GOODS

Empresa de limpieza
→ SERVICES

Proveedor de vajilla alquilada
→ RENTAL

Empresa de transporte
→ LOGISTICS
```

### Contactos

Se incorpora:

```text
SupplierContact
```

Un proveedor puede tener múltiples contactos.

Cada contacto puede registrar:

```text
Nombre
Rol / área
Email
Teléfono
Contacto principal
Notas
```

Esto permite separar, por ejemplo:

```text
Ventas
Administración
Cobranzas
Logística
```

dentro del mismo proveedor.

Durante el alta puede registrarse también un contacto principal inicial.

### Datos bancarios

El proveedor puede conservar:

```text
Banco
Tipo de cuenta
Número de cuenta
CBU / CVU
Alias
```

Estos datos quedan disponibles para futuros procesos administrativos y de pagos.

Los eventos de auditoría no copian información bancaria sensible al `AuditLog`.

### Integración con Subalquileres

Los Subalquileres utilizaban inicialmente:

```text
providerName
```

como snapshot textual.

Supplier management incorpora:

```text
Subrental.supplierId
→ Supplier?
```

sin eliminar `providerName`.

La estructura queda:

```text
Subrental
├── supplierId
└── providerName
```

Esto permite que un subalquiler nuevo seleccione un proveedor formal mientras conserva un snapshot histórico del nombre utilizado.

Ejemplo:

```text
Supplier actual:
Alquileres del Plata S.A.

providerName snapshot:
Alquileres del Plata
```

Modificar posteriormente el maestro no cambia el nombre histórico almacenado en el Subalquiler.

### Proveedor manual

Los Subalquileres continúan permitiendo utilizar un proveedor no registrado.

Por lo tanto:

```text
supplierId = null
providerName = texto libre
```

sigue siendo válido.

Esto permite flexibilidad operativa sin obligar a crear un maestro para cada proveedor ocasional.

### Eliminación segura

Un proveedor puede eliminarse únicamente cuando todavía no posee historial.

Si ya fue utilizado, por ejemplo en:

```text
Subrental
```

se bloquea el borrado físico y debe utilizarse:

```text
ACTIVE
→ INACTIVE
```

Este mismo criterio queda preparado para extenderse posteriormente a:

```text
PurchaseOrder
GoodsReceipt
SupplierInvoice
Expense
AccountsPayable
Payment
```

### RBAC

Se incorporan permisos específicos:

```text
suppliers.read
suppliers.create
suppliers.update
suppliers.delete
```

La gestión de proveedores queda protegida por el sistema RBAC multiempresa existente.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/suppliers
```

La pantalla permite:

- listar proveedores;
- buscar;
- crear;
- editar;
- registrar condición fiscal;
- registrar clasificación;
- administrar datos bancarios;
- administrar dirección;
- activar/desactivar;
- administrar múltiples contactos;
- definir contacto principal;
- eliminar únicamente cuando no existe historial.

La navegación principal incorpora:

```text
Proveedores
```

como módulo administrativo propio.

### Base de datos

La implementación incorpora:

```text
Supplier
SupplierContact
SupplierFiscalCondition
SupplierClassification
SupplierStatus
Subrental.supplierId
```

La migración es:

```text
20261029030000_add_supplier_management
```

La relación con Subalquileres es opcional para preservar compatibilidad histórica.

### Base para Compras

Este módulo funciona como fundamento del siguiente flujo administrativo:

```text
Supplier
↓
PurchaseOrder
↓
GoodsReceipt
↓
SupplierInvoice / Expense
↓
AccountsPayable
↓
Payment
```

El maestro de proveedor se reutilizará en todas esas etapas en lugar de crear entidades paralelas.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run suppliers:check
npm run build
```

El smoke test valida:

- existencia de `Supplier`;
- existencia de `SupplierContact`;
- integración con `Subrental.supplierId`;
- creación de proveedor;
- creación de contacto;
- relación proveedor/contacto;
- permisos RBAC;
- aislamiento multiempresa.

Con este módulo, Yacaré queda preparado para iniciar el ciclo formal de Compras y recepciones.

---

## Compras y recepciones

### Purchasing

Yacaré incorpora un ciclo formal de compras y recepciones físicas, separado de los futuros procesos administrativos de facturación, cuentas a pagar y pagos.

El flujo objetivo queda:

```text
PurchaseOrder
↓
GoodsReceipt
↓
SupplierInvoice / Expense
↓
AccountsPayable
↓
Payment
```

En esta etapa se implementan formalmente:

```text
PurchaseOrder
↓
GoodsReceipt
```

dejando las etapas financieras posteriores desacopladas para los módulos siguientes.

### Orden de compra

Se incorporan:

```text
PurchaseOrder
PurchaseOrderItem
```

La Orden de compra representa el compromiso comercial de adquirir productos a un proveedor.

Cada Orden conserva:

- proveedor;
- número;
- estado;
- fecha;
- notas;
- ítems;
- cantidades;
- costo unitario;
- snapshots de producto, SKU y unidad.

### Estados

Las Órdenes utilizan:

```text
DRAFT
SENT
PARTIALLY_RECEIVED
RECEIVED
CANCELLED
```

El flujo principal es:

```text
DRAFT
↓
SENT
↓
PARTIALLY_RECEIVED
↓
RECEIVED
```

Una Orden en `DRAFT` puede editarse.

Al pasar a:

```text
SENT
```

su composición queda estable y comienza formalmente el proceso de recepción.

### Numeración

Las órdenes utilizan numeración secuencial por empresa:

```text
PO-00000001
PO-00000002
PO-00000003
```

La generación se protege mediante lock transaccional para evitar números duplicados frente a solicitudes concurrentes.

### Ítems de compra

Cada línea conserva información histórica como:

```text
catalogItemId
productNameSnapshot
skuSnapshot
unitSnapshot
quantity
unitCost
```

El costo actual del Catálogo puede utilizarse como valor inicial, pero el costo de la Orden es independiente y queda registrado como parte de la operación de compra.

### Recepción de mercadería

Se incorporan:

```text
GoodsReceipt
GoodsReceiptItem
```

`GoodsReceipt` representa el evento físico de recepción de bienes.

La recepción se crea inicialmente como:

```text
DRAFT
```

permitiendo revisar cantidades antes de impactar Stock.

Sólo al confirmar:

```text
DRAFT
→ CONFIRMED
```

se registra el movimiento físico.

### Recepciones parciales

Una misma Orden puede recibirse en múltiples etapas.

Ejemplo:

```text
Orden:
100 unidades

Recepción 1:
40

Pendiente:
60
```

La Orden pasa automáticamente a:

```text
PARTIALLY_RECEIVED
```

Luego:

```text
Recepción 2:
60
```

y la Orden queda:

```text
RECEIVED
```

Las cantidades acumuladas se calculan sobre recepciones confirmadas.

### Protección contra sobre-recepción

Yacaré impide confirmar cantidades superiores al saldo pendiente.

Ejemplo:

```text
Pedido: 100
Recibido: 80
Nueva recepción: 30

80 + 30 > 100
→ confirmación bloqueada
```

La confirmación utiliza un lock transaccional por `PurchaseOrder`.

De esta manera, dos recepciones concurrentes diferentes no pueden validar simultáneamente contra el mismo saldo obsoleto.

### Integración con Stock

Compras no implementa un motor de inventario independiente.

La confirmación de una recepción utiliza el mismo motor central de Stock mediante:

```text
registerStockMovementInTransaction(...)
```

Conceptualmente:

```text
GoodsReceipt CONFIRMED
↓
Stock engine
↓
movimiento físico
```

Esto preserva una única fuente de verdad para el inventario.

### Productos consumibles

Para productos:

```text
PRODUCT + CONSUMABLE
```

una recepción confirmada genera:

```text
StockMovement
type = IN
quantity = cantidad recibida
```

Por lo tanto, la mercadería recibida impacta inmediatamente el stock físico existente.

### Productos retornables

Para productos:

```text
PRODUCT + RETURNABLE
```

la recepción genera:

```text
StockMovement IN
+
ReturnableInventoryMovement PURCHASE
↓
WAREHOUSE
```

Ejemplo:

```text
Compra:
20 sillas

Recepción confirmada:
20

Resultado:
Stock +20
Returnable WAREHOUSE +20
```

Esto reutiliza el lifecycle físico de retornables ya existente.

### Productos sin stock

Los productos:

```text
NON_STOCK
```

pueden incluirse en Orden y Recepción como documentación comercial, pero no generan movimientos físicos de inventario.

### Recepciones confirmadas

Una recepción confirmada forma parte de la historia física del negocio.

Por lo tanto:

```text
GoodsReceipt.status = CONFIRMED
```

es inmutable.

No puede eliminarse para corregir un error después de haber impactado Stock.

Las correcciones posteriores deben representarse mediante movimientos trazables adicionales.

### Cancelación de Orden

Una Orden puede cancelarse mientras no exista recepción física confirmada incompatible con esa acción.

La cancelación no elimina historial.

### Integración con Proveedores

Todas las Órdenes utilizan:

```text
Supplier
```

como maestro formal.

Supplier management queda así reutilizado por el nuevo ciclo:

```text
Supplier
↓
PurchaseOrder
↓
GoodsReceipt
```

La eliminación segura de proveedores también considera el nuevo historial de Compras y Recepciones.

Cuando un proveedor ya fue utilizado:

```text
Supplier
→ PurchaseOrder / GoodsReceipt
```

se prioriza:

```text
ACTIVE
→ INACTIVE
```

en lugar de borrado físico.

### RBAC

Se incorporan permisos específicos:

```text
purchasing.read
purchasing.create
purchasing.update
purchasing.receive
```

La separación de:

```text
purchasing.receive
```

es deliberada porque confirmar una recepción produce un impacto físico de inventario.

Esto permite restringir la recepción a usuarios autorizados sin otorgarles necesariamente toda la administración de Compras.

### Auditoría

Se incorporan eventos para cambios relevantes de compras y recepción física.

Entre otros:

```text
PURCHASE_ORDER_CHANGE
GOODS_RECEIPT_CONFIRM
```

Se conserva trazabilidad sobre:

- creación de Orden;
- modificación;
- envío;
- cancelación;
- creación de recepción;
- confirmación física.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/purchasing
```

La navegación principal incorpora:

```text
Compras
```

La pantalla permite:

- listar Órdenes;
- crear;
- editar borradores;
- enviar;
- cancelar;
- eliminar borradores permitidos;
- registrar recepciones;
- registrar recepciones parciales;
- visualizar cantidades pedidas;
- visualizar cantidades recibidas;
- visualizar pendientes;
- confirmar recepción;
- consultar historial de recepciones.

También incluye indicadores de:

```text
Órdenes
Pendientes
Recibidas
Borradores
```

### Base de datos

La implementación incorpora:

```text
PurchaseOrder
PurchaseOrderItem
GoodsReceipt
GoodsReceiptItem
PurchaseOrderStatus
GoodsReceiptStatus
```

La migración es:

```text
20261029040000_add_purchasing
```

También incorpora permisos RBAC y restricciones de integridad relacionadas con las recepciones.

### Continuidad administrativa

Purchasing no mezcla recepción física con facturación ni pagos.

La arquitectura queda preparada para continuar con:

```text
GoodsReceipt
↓
SupplierInvoice / Expense
↓
AccountsPayable
↓
Payment
```

Cada etapa representará un hecho distinto:

```text
GoodsReceipt
→ llegó físicamente

SupplierInvoice / Expense
→ existe un documento / gasto

AccountsPayable
→ existe una deuda

Payment
→ se canceló dinero
```

Esto evita confundir inventario, deuda y tesorería en una única entidad.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run purchasing:check
npm run build
```

El smoke test valida:

- tablas de Compras y Recepciones;
- permisos RBAC;
- creación de proveedor;
- creación de producto;
- PurchaseOrder;
- GoodsReceipt;
- recepción parcial;
- confirmación;
- generación de `StockMovement IN`;
- integración con el motor central de Stock;
- aislamiento multiempresa.

Con este módulo, Yacaré incorpora el inicio formal del circuito de abastecimiento sin mezclar todavía recepción física con deuda o pagos.

---

## Gastos y gastos recurrentes

### Expense management

Yacaré incorpora gestión formal de gastos y gastos recurrentes, adaptada al modelo multiempresa y preparada para alimentar posteriormente Cuentas por pagar sin duplicar deuda ni pagos.

La separación conceptual es:

```text
Expense
→ gasto / documento financiero

ExpensePayment
→ pago real aplicado al gasto

RecurringExpense
→ plantilla recurrente que genera gastos
```

### Categorías

Se incorporan:

```text
ExpenseCategory
ExpenseSubcategory
```

Las categorías permiten organizar gastos por naturaleza y las subcategorías aportan mayor detalle.

Ejemplo:

```text
Servicios
├── Internet
├── Electricidad
└── Telefonía

Logística
├── Combustible
├── Peajes
└── Fletes
```

### Gasto

Se incorpora:

```text
Expense
```

con información como:

- descripción;
- categoría;
- subcategoría;
- proveedor opcional;
- Operación opcional;
- tipo de comprobante;
- número de comprobante;
- nombre de archivo;
- URL / referencia de comprobante;
- fecha;
- vencimiento;
- importe;
- moneda;
- notas;
- estado.

### Estados

Los estados persistidos son:

```text
PENDING
PARTIALLY_PAID
PAID
CANCELLED
```

El estado `OVERDUE` no se persiste.

Se deriva dinámicamente mediante:

```text
dueDate < hoy
+
saldo > 0
+
status != CANCELLED
=
Vencido
```

Esto evita almacenar un estado que podría quedar obsoleto simplemente por el paso del tiempo.

### Pagos parciales

Se incorpora:

```text
ExpensePayment
```

Cada pago registra:

- fecha;
- importe;
- medio de pago;
- referencia;
- notas.

El total pagado se obtiene desde los pagos registrados.

Conceptualmente:

```text
Importe
- Pagos acumulados
= Saldo
```

Ejemplo:

```text
Gasto:       100.000
Pago 1:       40.000
-------------------
Pagado:       40.000
Saldo:        60.000
Estado: PARTIALLY_PAID
```

Cuando el saldo llega a cero:

```text
status = PAID
```

### Protección contra sobrepago

No se permite registrar:

```text
pago > saldo pendiente
```

La registración utiliza lock transaccional por gasto.

De esta forma, dos pagos concurrentes no pueden consumir simultáneamente el mismo saldo pendiente y terminar sobrepagando el gasto.

### Vencimientos

Cada gasto puede registrar:

```text
dueDate
```

La condición de vencido se calcula dinámicamente y queda preparada para ser utilizada por el módulo de Cuentas por pagar.

### Comprobantes

Los comprobantes no almacenan binarios dentro de PostgreSQL.

Se conserva metadata y referencia externa mediante campos como:

```text
receiptFileName
receiptUrl
```

Esto mantiene el mismo criterio utilizado en otros documentos del sistema y deja preparado el dominio para una futura integración con storage privado.

### Proveedor opcional

Un gasto puede asociarse a:

```text
Supplier?
```

La relación es opcional porque existen gastos que no necesariamente requieren un proveedor formal.

Ejemplos:

```text
Factura de proveedor
Peaje
Viático
Impuesto
Gasto ocasional
```

Supplier management continúa siendo el maestro formal cuando corresponde.

La eliminación segura de proveedores considera ahora también Gastos y Gastos recurrentes.

### Asignación a Operación

Un gasto puede vincularse opcionalmente a:

```text
Operation?
```

Esto deja preparado el modelo para análisis posteriores como:

```text
Ingresos de Operación
-
Costos operativos
-
Gastos asignados
=
Rentabilidad
```

sin rediseñar Expense.

### Anulación

Un gasto puede anularse mediante:

```text
Expense
→ CANCELLED
```

La anulación requiere motivo.

No elimina:

- el gasto;
- comprobantes;
- pagos ya registrados;
- historial.

Los pagos existentes continúan visibles como hechos financieros históricos.

Un gasto cancelado no admite nuevos pagos.

### Gastos recurrentes

Se incorpora:

```text
RecurringExpense
```

Una recurrencia funciona como plantilla y no como gasto pagable directamente.

Permite registrar:

- nombre;
- descripción;
- categoría;
- subcategoría;
- proveedor;
- Operación;
- importe;
- moneda;
- frecuencia;
- intervalo;
- fecha de inicio;
- próxima ocurrencia;
- fecha de finalización opcional;
- días hasta vencimiento;
- tipo de comprobante;
- notas;
- estado activo/inactivo.

### Frecuencias

Se soportan:

```text
WEEKLY
MONTHLY
QUARTERLY
YEARLY
```

### Generación de ocurrencias

La acción:

```text
Generar próximo gasto
```

crea un:

```text
Expense
```

normal e independiente.

Luego actualiza:

```text
nextOccurrenceAt
```

a la siguiente fecha correspondiente.

La generación se ejecuta manualmente en esta etapa.

El modelo queda preparado para automatizarse posteriormente mediante cron o worker sin cambiar el dominio.

### Historial de recurrencia

Cada ocurrencia generada conserva su propio:

- vencimiento;
- pagos;
- comprobante;
- proveedor;
- Operación;
- estado.

Modificar una recurrencia no reescribe gastos ya generados.

Después de existir gastos generados, la fecha inicial queda protegida para preservar la coherencia temporal de la serie.

### Activación

Las recurrencias pueden:

```text
ACTIVE
INACTIVE
```

o equivalente mediante su flag de actividad.

Una recurrencia inactiva deja de generar nuevas ocurrencias.

### Integración con Cuentas por pagar

Expense management no crea una tabla paralela de deuda.

La deuda se deriva desde:

```text
Expense.amount
- SUM(ExpensePayment.amount)
= saldo
```

Por lo tanto, el módulo de Accounts payable podrá construir la vista:

```text
Proveedor
Documento
Fecha
Vencimiento
Importe
Pagado
Saldo
Estado
```

directamente desde Expense y ExpensePayment.

Esto evita duplicar información financiera.

### RBAC

Se incorporan permisos:

```text
expenses.read
expenses.create
expenses.update
expenses.pay
```

`expenses.pay` se mantiene separado porque registrar un pago representa una acción financiera sensible.

### Auditoría

Se incorporan eventos específicos como:

```text
EXPENSE_CHANGE
EXPENSE_PAYMENT_REGISTER
```

La auditoría conserva trazabilidad de:

- creación;
- edición;
- anulación;
- creación de recurrencia;
- edición de recurrencia;
- generación de ocurrencias;
- pagos.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/expenses
```

La navegación incorpora:

```text
Gastos
```

La pantalla se divide en:

```text
Gastos
Recurrentes
Categorías
```

La vista de Gastos muestra indicadores como:

```text
Total
Pagado
Saldo
Vencido
```

y columnas:

```text
Gasto
Categoría
Vencimiento
Importe
Pagado
Saldo
Estado
```

La anulación utiliza un modal con motivo obligatorio y no depende de `window.prompt()`.

### Base de datos

La implementación incorpora:

```text
ExpenseCategory
ExpenseSubcategory
Expense
RecurringExpense
ExpensePayment
ExpenseStatus
RecurringExpenseFrequency
```

junto con relaciones hacia:

```text
Company
Supplier
Operation
```

La migración es:

```text
20261029050000_add_expense_management
```

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run expenses:check
npm run build
```

El smoke test valida:

- las cinco entidades principales;
- permisos RBAC;
- categoría;
- subcategoría;
- creación de gasto;
- pago parcial;
- estado `PARTIALLY_PAID`;
- recurrencia;
- frecuencia;
- importe;
- vencimiento;
- aislamiento multiempresa.

Con este módulo, Yacaré queda preparado para construir Cuentas por pagar como una proyección consolidada de obligaciones reales sin duplicar los pagos ya registrados.

---

## Cuentas por pagar

### Accounts payable

Yacaré incorpora una vista consolidada de obligaciones pendientes con proveedores sin crear un ledger financiero paralelo.

La regla central es:

```text
Expense
+
ExpensePayment
↓
Accounts Payable
```

`Accounts payable` funciona como una proyección viva de los gastos con proveedor y sus pagos registrados.

No se crea una tabla:

```text
AccountsPayable
```

porque importe, pagado y saldo ya poseen una fuente de verdad existente.

### Fuente de obligaciones

En esta etapa, Cuentas por pagar toma como fuente:

```text
Expense
```

cuando existe:

```text
supplierId != null
```

Esto diferencia gastos generales de obligaciones formales con proveedores.

Una `PurchaseOrder` por sí sola no se considera una deuda financiera.

El flujo conceptual permanece:

```text
PurchaseOrder
↓
GoodsReceipt
↓
Expense / futura SupplierInvoice
↓
Accounts Payable
↓
Payment
```

La Orden representa el compromiso de compra, mientras que el gasto/documento representa la obligación financiera.

### Vista

La gestión se encuentra disponible en:

```text
/dashboard/accounts-payable
```

La pantalla muestra:

```text
Proveedor
Documento
Fecha
Vencimiento
Importe
Pagado
Saldo
Estado
```

También permite identificar la descripción del gasto y navegar hacia el registro relacionado.

### Estados

La proyección utiliza:

```text
PENDING
PARTIAL
PAID
OVERDUE
CANCELLED
```

Visualmente:

```text
Pendiente
Parcial
Pagado
Vencido
Cancelado
```

El estado se calcula desde los datos reales del gasto.

### Prioridad de cálculo

La resolución sigue la prioridad:

```text
Expense CANCELLED
→ CANCELLED

saldo = 0
→ PAID

dueDate vencido + saldo > 0
→ OVERDUE

pagado > 0 + saldo > 0
→ PARTIAL

resto
→ PENDING
```

Por lo tanto, una obligación parcialmente pagada pero vencida se muestra como:

```text
OVERDUE
```

sin perder el importe ya abonado.

### Importe, pagado y saldo

El importe proviene de:

```text
Expense.amount
```

El pagado se obtiene desde:

```text
SUM(ExpensePayment.amount)
```

y el saldo:

```text
Expense.amount
- SUM(ExpensePayment.amount)
= saldo
```

No se persiste un segundo saldo dentro de Cuentas por pagar.

### Actualización automática

Como la proyección utiliza directamente `ExpensePayment`, cualquier pago registrado en Gastos se refleja automáticamente.

Conceptualmente:

```text
Registrar pago
↓
ExpensePayment
↓
Accounts Payable actualizado
```

No existe un proceso de sincronización entre ledgers.

### Pagos

Accounts payable no implementa un segundo mecanismo de pagos.

La registración continúa utilizando:

```text
ExpensePayment
```

y las mismas reglas ya definidas por Expense management:

- pagos parciales;
- bloqueo de sobrepago;
- lock transaccional;
- trazabilidad;
- estado financiero derivado.

Esto evita crear dos caminos distintos para registrar dinero.

### Vencidos

El estado vencido continúa siendo dinámico.

```text
dueDate < hoy
+
saldo > 0
+
gasto no cancelado
=
OVERDUE
```

No se persiste `OVERDUE` como estado permanente.

De esta forma la vista siempre representa la situación actual.

### Proveedores

La vista utiliza el maestro:

```text
Supplier
```

y permite buscar obligaciones utilizando información como:

- razón social;
- nombre comercial;
- comprobante;
- número de documento;
- descripción.

Esto facilita el seguimiento administrativo por proveedor.

### Monedas

Los indicadores financieros no suman monedas distintas dentro de un mismo total.

Ejemplo:

```text
Saldo

ARS 1.500.000
USD 2.400
```

en lugar de producir un total matemáticamente incorrecto mezclando monedas.

### Indicadores

La pantalla presenta métricas como:

```text
Comprometido
Pagado
Saldo
Vencido
```

agrupadas por moneda cuando corresponde.

### RBAC

Se incorpora:

```text
accounts_payable.read
```

Este permiso controla el acceso a la vista consolidada.

No se incorpora:

```text
accounts_payable.pay
```

porque registrar pagos continúa protegido por:

```text
expenses.pay
```

La separación queda:

```text
accounts_payable.read
→ consultar obligaciones

expenses.pay
→ registrar dinero pagado
```

### Persistencia

Accounts payable no introduce nuevas entidades financieras.

La única migración del módulo es:

```text
20261029060000_add_accounts_payable_permission
```

orientada a incorporar el permiso RBAC correspondiente.

La ausencia de una tabla `AccountsPayable` es una decisión arquitectónica deliberada.

### Integración futura

La proyección queda preparada para incorporar posteriormente otras fuentes de obligaciones, por ejemplo:

```text
Expense
+
SupplierInvoice
↓
Accounts Payable projection
```

sin cambiar el concepto de saldo ni duplicar pagos.

### Navegación

La navegación principal incorpora:

```text
Cuentas por pagar
```

junto a los módulos administrativos de Compras y Gastos.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate status
npx prisma generate
npx tsc --noEmit
npm run accounts-payable:check
npm run build
```

El smoke test valida:

- permiso `accounts_payable.read`;
- campos requeridos de Expense;
- campos requeridos de ExpensePayment;
- cálculo de importe;
- cálculo de pagado;
- cálculo de saldo;
- proyección de estados;
- y que no exista accidentalmente una tabla `AccountsPayable`.

Con este módulo, Yacaré puede administrar obligaciones con proveedores utilizando una única fuente financiera de verdad y sin duplicar los pagos registrados.

---

## Cobros, señas y garantías

### Payments and guarantees

Yacaré incorpora gestión separada y auditable para cobros comerciales y garantías.

La separación conceptual es:

```text
Payment
→ ingreso comercial

Guarantee
→ valor recibido en garantía
→ no forma parte de ingresos comerciales
```

Esta distinción evita mezclar dinero cobrado por ventas con importes recibidos en custodia.

### Cobros comerciales

Se incorpora:

```text
Payment
```

Los cobros pueden clasificarse como:

```text
DEPOSIT
PARTIAL
FULL
FREIGHT
OTHER
```

Visualmente:

```text
Seña
Pago parcial
Pago total
Flete
Otro
```

Cada cobro puede registrar:

- cliente;
- Presupuesto opcional;
- Operación opcional;
- tipo;
- importe;
- moneda;
- fecha;
- medio;
- referencia;
- notas;
- snapshots históricos de cliente, Presupuesto y Operación.

### Estados de cobro

Los cobros utilizan:

```text
REGISTERED
VOIDED
```

Un cobro registrado no se edita ni se elimina físicamente.

Si debe corregirse:

```text
REGISTERED
→ VOIDED
```

La anulación requiere motivo y conserva el historial.

### Integración con Presupuestos

Cuando un cobro se vincula a un `Quote`, el Presupuesto debe encontrarse en:

```text
SENT
o
ACCEPTED
```

No se permiten cobros sobre:

```text
DRAFT
REJECTED
CANCELLED
```

Mientras no exista todavía el módulo formal de monedas y tipos de cambio, la moneda del cobro debe coincidir con la moneda del Presupuesto relacionado.

### Integración con Operaciones

Un cobro puede asociarse opcionalmente a:

```text
Operation
```

Esto permite vincular el ingreso comercial con la ejecución real y prepara la información para los módulos posteriores de Cuenta corriente y Rentabilidad.

### Snapshots históricos

Payment conserva referencias textuales como:

```text
clientNameSnapshot
quoteTitleSnapshot
operationNameSnapshot
```

De esta forma, cambios futuros en maestros o relaciones no eliminan el significado histórico del cobro.

### Garantías

Se incorpora:

```text
Guarantee
```

Las garantías utilizan estados:

```text
RECEIVED
REFUNDED
PARTIALLY_RETAINED
RETAINED
```

Visualmente:

```text
Recibida
Reintegrada
Retenida parcialmente
Retenida
```

Cada garantía conserva información como:

- cliente;
- Presupuesto opcional;
- Operación opcional;
- importe original;
- importe retenido;
- moneda;
- fecha de recepción;
- medio;
- referencia;
- notas;
- fecha de resolución;
- notas de resolución;
- snapshots históricos.

### Garantía recibida

El estado inicial es:

```text
RECEIVED
```

La garantía representa un valor en custodia.

No incrementa ingresos comerciales.

### Reintegro

Una garantía puede resolverse como:

```text
REFUNDED
```

El importe original queda preservado como historia, pero el valor deja de estar en custodia.

### Retención parcial

Ejemplo:

```text
Garantía original: 100.000
Retenido:            30.000
Reintegrado:          70.000

Estado:
PARTIALLY_RETAINED
```

El sistema conserva:

```text
amount = 100.000
retainedAmount = 30.000
```

sin transformar esos 30.000 en un `Payment`.

### Retención total

Una garantía también puede resolverse como:

```text
RETAINED
```

En ese caso:

```text
retainedAmount = amount
```

Aun así, la garantía continúa siendo una entidad diferente de los ingresos comerciales.

### Separación financiera

La regla fundamental es:

```text
Payment
≠
Guarantee
```

Ejemplo:

```text
Payment:   25.000
Guarantee: 100.000
```

El ingreso comercial es:

```text
25.000
```

y no:

```text
125.000
```

Las garantías retenidas tampoco se convierten automáticamente en cobros comerciales.

Cualquier impacto posterior deberá representarse explícitamente por el módulo financiero correspondiente.

### Eliminación segura de Clientes

La eliminación de Clientes considera ahora también historial financiero.

Un Cliente utilizado en:

```text
Payment
o
Guarantee
```

no puede eliminarse físicamente.

Se prioriza conservación o desactivación para preservar trazabilidad.

### RBAC

Se incorporan permisos:

```text
payments.read
payments.create
payments.void
guarantees.manage
```

La separación permite distinguir:

```text
payments.read
→ consultar cobros y garantías

payments.create
→ registrar cobros

payments.void
→ anular cobros

guarantees.manage
→ registrar y resolver garantías
```

### Auditoría

Se reutiliza el evento existente:

```text
PAYMENT_REGISTER
```

y se incorporan:

```text
PAYMENT_VOID
GUARANTEE_CHANGE
```

La auditoría conserva acciones como:

- registración de cobro;
- tipo;
- importe;
- moneda;
- cliente;
- Presupuesto;
- Operación;
- anulación;
- motivo de anulación;
- recepción de garantía;
- resolución;
- importe retenido.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/payments
```

La pantalla se divide en:

```text
Cobros
Garantías
```

y presenta indicadores separados para:

```text
Cobros comerciales
Garantías en custodia
Garantías retenidas
```

Los importes mantienen separación por moneda.

### Base de datos

La implementación incorpora:

```text
Payment
Guarantee
PaymentType
PaymentStatus
GuaranteeStatus
```

con relaciones hacia:

```text
Company
Client
Quote
Operation
```

La migración es:

```text
20261029070000_add_payments_and_guarantees
```

### Integración futura

El módulo queda preparado para integrarse posteriormente con:

```text
Invoice
↓
Payment
```

y con:

```text
AccountEntry
```

sin rediseñar las entidades actuales.

La futura Cuenta corriente podrá representar movimientos como:

```text
INVOICE
PAYMENT
CREDIT
DEBIT
ADJUSTMENT
GUARANTEE
```

manteniendo separadas las garantías de los ingresos comerciales.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run payments:check
npm run build
```

Durante la validación se corrigió un detalle de tipado TypeScript en la validación de estados resolubles de Garantías.

El smoke test valida:

- tablas Payment y Guarantee;
- permisos RBAC;
- cliente;
- Presupuesto;
- Operación;
- Seña;
- garantía;
- retención parcial;
- importes;
- estados;
- separación entre ingreso comercial y garantía;
- aislamiento multiempresa.

Con este módulo, Yacaré incorpora el primer circuito formal de cobros comerciales y garantías sin mezclar custodia de valores con ingresos reales.

---

## Facturación administrativa

### Administrative invoicing

Yacaré incorpora un modelo administrativo de facturación sin integrar todavía emisión fiscal con ARCA.

La separación conceptual es:

```text
Invoice
→ documento administrativo de venta

Payment
→ dinero efectivamente cobrado
```

La factura no reemplaza a `Payment` ni guarda un saldo pagado redundante.

### Modelo de factura

Se incorporan:

```text
Invoice
InvoiceItem
```

Una factura puede relacionarse con:

```text
Client
Quote?
Operation?
Payment[]
```

La relación con `Payment` permite calcular cobros, saldo y estado sin duplicar información financiera.

### Estados

Las facturas utilizan:

```text
DRAFT
ISSUED
PARTIALLY_PAID
PAID
CANCELLED
```

El flujo principal es:

```text
DRAFT
↓
ISSUED
↓
PARTIALLY_PAID
↓
PAID
```

y alternativamente:

```text
DRAFT / ISSUED
↓
CANCELLED
```

### Borrador

Una factura en:

```text
DRAFT
```

puede editarse.

En este estado pueden modificarse:

- cliente;
- Presupuesto;
- Operación;
- moneda;
- fecha;
- vencimiento;
- notas;
- líneas;
- cantidades;
- precios unitarios.

### Emisión

Al pasar a:

```text
ISSUED
```

la factura queda congelada administrativamente.

Desde ese momento no pueden modificarse retroactivamente:

- ítems;
- cantidades;
- precios;
- total;
- relaciones comerciales principales.

Esto preserva la consistencia documental.

### Ítems

Cada `InvoiceItem` conserva:

```text
description
quantity
unitPrice
lineTotal
position
```

El total se calcula desde las líneas.

No se permite una factura con total menor o igual a cero.

### Numeración

Las facturas utilizan numeración administrativa secuencial por empresa:

```text
INV-00000001
INV-00000002
INV-00000003
```

La generación utiliza lock transaccional para evitar duplicados concurrentes.

Esta numeración es interna de Yacaré.

No representa una numeración fiscal válida ante ARCA.

### Integración con cobros

Se incorpora:

```text
Payment.invoiceId?
```

La relación actual es:

```text
Invoice
1
↓
N Payment
```

Los cobros continúan utilizando el módulo `Payments and guarantees`.

No se crea un segundo sistema de cobros dentro de Facturación.

### Cálculo de pagado y saldo

El total pagado se obtiene desde:

```text
SUM(Payment.amount)
```

considerando únicamente cobros:

```text
status = REGISTERED
```

vinculados a la factura.

La fórmula queda:

```text
Invoice.totalAmount
-
SUM(Payment REGISTERED)
=
saldo
```

No se almacena un `paidAmount` redundante.

### Estados derivados por cobros

Una factura emitida sin cobros permanece:

```text
ISSUED
```

Con un cobro parcial:

```text
ISSUED
+
0 < pagado < total
=
PARTIALLY_PAID
```

Cuando el saldo llega a cero:

```text
PAID
```

Si posteriormente se anula un cobro, el estado se recalcula desde los cobros vigentes.

Ejemplo:

```text
Factura: 100.000

Cobro 1: 30.000
→ PARTIALLY_PAID

Cobro 2: 70.000
→ PAID

Cobro 2 VOIDED
→ PARTIALLY_PAID
```

### Protección contra sobrecobro

Cuando un `Payment` se vincula a una factura, Yacaré valida el saldo pendiente.

Ejemplo:

```text
Saldo:       50.000
Nuevo cobro: 60.000

→ bloqueado
```

La validación se ejecuta dentro de una transacción protegida con lock sobre la factura para evitar sobrecobros concurrentes.

### Registro de cobro desde Facturación

La pantalla permite iniciar el registro de un cobro desde una factura emitida.

La acción reutiliza:

```text
POST /api/payments
```

y el modelo:

```text
Payment
```

ya existente.

Por lo tanto, Facturación no introduce un segundo ledger de ingresos.

### Snapshots históricos

Las facturas conservan snapshots comerciales para mantener legibilidad histórica.

Entre otros:

```text
clientNameSnapshot
quoteTitleSnapshot
operationNameSnapshot
```

Así, cambios posteriores en los maestros no eliminan el contexto del documento administrativo.

### Integración con Clientes

La eliminación segura de Clientes considera también:

```text
Invoice
```

Un cliente con facturas no puede eliminarse físicamente.

Se prioriza conservación o desactivación.

### Cancelación

Una factura puede cancelarse con motivo obligatorio.

Sin embargo, no puede cancelarse mientras existan:

```text
Payment
status = REGISTERED
```

vinculados.

El flujo correcto es:

```text
anular cobros vigentes
↓
cancelar factura
```

Esto evita inconsistencias como:

```text
Invoice CANCELLED
+
Payment REGISTERED
```

### Garantías

Las garantías continúan completamente separadas de la facturación administrativa.

La relación con Invoice aplica únicamente a:

```text
Payment
```

y no a:

```text
Guarantee
```

Por lo tanto:

```text
Guarantee
≠
Invoice payment
```

Durante la validación se corrigió el include de Prisma utilizado por Garantías para evitar intentar cargar una relación `invoice` inexistente.

### ARCA

Cada fila de la pantalla de Facturación incorpora un botón:

```text
ARCA
```

En esta etapa la acción es únicamente visual.

No se implementan todavía:

- emisión fiscal;
- CAE;
- punto de venta;
- WSFE;
- autorización fiscal;
- consulta de comprobantes;
- sincronización con ARCA.

La integración fiscal será una épica independiente.

### RBAC

Se incorporan permisos:

```text
invoices.read
invoices.create
invoices.update
invoices.issue
invoices.cancel
```

Esto permite separar:

```text
consulta
alta
edición de borradores
emisión
cancelación
```

### Auditoría

Se incorporan eventos:

```text
INVOICE_CHANGE
INVOICE_ISSUE
INVOICE_CANCEL
```

Se conserva trazabilidad sobre:

- creación;
- modificación;
- emisión;
- cancelación;
- importe;
- moneda;
- número administrativo;
- relaciones comerciales.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/invoices
```

La vista permite:

- listar facturas;
- buscar;
- crear;
- editar borradores;
- emitir;
- cancelar;
- consultar total;
- consultar pagado;
- consultar saldo;
- registrar cobros;
- utilizar la interacción visual ARCA por fila.

### Base de datos

La implementación incorpora:

```text
Invoice
InvoiceItem
InvoiceStatus
Payment.invoiceId
```

con relaciones hacia:

```text
Company
Client
Quote
Operation
Payment
```

La migración es:

```text
20261029080000_add_administrative_invoicing
```

### Integración futura

Administrative invoicing queda preparado para integrarse posteriormente con:

```text
AccountEntry
```

dentro de Cuenta corriente.

Conceptualmente:

```text
Invoice ISSUED
→ movimiento de deuda

Payment REGISTERED
→ movimiento de cancelación
```

sin utilizar `client.balance` como fuente de verdad.

También queda preparado para incorporar la futura épica ARCA sin convertir la numeración administrativa actual en una numeración fiscal falsa.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run invoicing:check
npm run payments:check
npm run build
```

El smoke test valida:

- Invoice;
- InvoiceItem;
- estados;
- permisos RBAC;
- Client;
- Quote;
- Operation;
- `Payment.invoiceId`;
- emisión;
- cobro parcial;
- `PARTIALLY_PAID`;
- cobro total;
- `PAID`;
- relación factura/cobro;
- aislamiento multiempresa.

Durante la validación también se corrigió la separación entre `paymentInclude` y `guaranteeInclude` en el módulo de cobros, evitando que Prisma intentara resolver una relación `invoice` inexistente sobre `Guarantee`.

Con este módulo, Yacaré incorpora facturación administrativa trazable sin mezclar todavía el dominio interno con emisión fiscal ARCA.

---

## Cuenta corriente

### Current account ledger

Yacaré incorpora una cuenta corriente auditable para clientes basada en movimientos financieros persistidos.

La regla central es:

```text
AccountEntry
→ fuente de verdad del saldo
```

No se utiliza:

```text
client.balance
```

como fuente única de verdad.

El saldo se reconstruye desde los movimientos registrados.

### Ledger

Se incorpora:

```text
AccountEntry
```

con los tipos:

```text
INVOICE
PAYMENT
CREDIT
DEBIT
ADJUSTMENT
GUARANTEE
```

Cada movimiento conserva contexto como:

- empresa;
- cliente;
- tipo;
- importe;
- moneda;
- fecha;
- descripción;
- origen;
- referencia de origen;
- clave idempotente;
- usuario creador cuando corresponde;
- indicador de impacto sobre saldo.

### Convención de saldo

La cuenta corriente utiliza una convención algebraica explícita:

```text
INVOICE     +importe
DEBIT       +importe

PAYMENT     -importe
CREDIT      -importe

ADJUSTMENT  conserva signo

GUARANTEE   informativo
```

El saldo comercial se calcula como:

```text
SUM(AccountEntry.amount)
WHERE affectsBalance = true
```

### Facturación

Cuando una factura pasa a:

```text
ISSUED
```

se genera automáticamente:

```text
AccountEntry
type = INVOICE
amount = +Invoice.totalAmount
```

Ejemplo:

```text
Factura emitida: 100.000

Cuenta corriente:
+100.000
```

La factura continúa siendo el documento administrativo y `AccountEntry` representa el impacto financiero sobre la cuenta corriente.

### Cancelación de factura

Una factura cancelada no elimina su movimiento original.

Se registra una reversión:

```text
INVOICE      +100.000
ADJUSTMENT   -100.000
```

Resultado:

```text
Saldo = 0
```

De esta manera se preserva la historia completa.

### Cobros

Cuando se registra un cobro comercial:

```text
Payment
status = REGISTERED
```

se genera:

```text
AccountEntry
type = PAYMENT
amount = -Payment.amount
```

Ejemplo:

```text
Factura: +100.000
Cobro:    -40.000

Saldo:     60.000
```

### Anulación de cobro

Anular un Payment no elimina el movimiento anterior.

Se genera un movimiento compensatorio:

```text
PAYMENT      -40.000
ADJUSTMENT   +40.000
```

Por lo tanto, el ledger conserva tanto el hecho original como su reversión.

### Garantías

Las garantías se incorporan al ledger para trazabilidad:

```text
type = GUARANTEE
```

pero:

```text
affectsBalance = false
```

Esto significa que una garantía puede visualizarse dentro de la cuenta corriente sin modificar la deuda comercial.

Ejemplo:

```text
Factura:   +100.000
Garantía:    30.000  informativa
```

Saldo comercial:

```text
100.000
```

La regla continúa siendo:

```text
Payment
≠
Guarantee
```

### Resolución de garantías

Los eventos relevantes de una garantía también pueden registrarse como movimientos `GUARANTEE`.

Estos movimientos continúan siendo informativos y no alteran el saldo comercial.

Esto permite conservar trazabilidad del lifecycle de la garantía dentro de la historia financiera del cliente.

### Movimientos manuales

La interfaz permite registrar manualmente:

```text
CREDIT
DEBIT
ADJUSTMENT
```

No permite crear manualmente:

```text
INVOICE
PAYMENT
GUARANTEE
```

porque esos movimientos deben originarse desde sus respectivos módulos.

### Débito

Un movimiento:

```text
DEBIT
```

aumenta la deuda del cliente.

Ejemplo:

```text
Débito: 50.000
→ +50.000
```

### Crédito

Un movimiento:

```text
CREDIT
```

reduce la deuda.

Ejemplo:

```text
Crédito: 10.000
→ -10.000
```

### Ajuste

`ADJUSTMENT` conserva explícitamente el signo ingresado.

Ejemplos:

```text
+5.000
→ aumenta saldo

-5.000
→ reduce saldo
```

Esto permite representar correcciones administrativas sin reinterpretar automáticamente su sentido.

### Idempotencia

Los movimientos automáticos utilizan:

```text
sourceKey
```

única.

Ejemplos:

```text
invoice:issued:<id>
invoice:cancelled:<id>

payment:registered:<id>
payment:voided:<id>

guarantee:received:<id>
guarantee:resolved:<id>
```

Esta clave evita que un retry, doble request o reejecución genere dos movimientos para el mismo evento financiero.

### Atomicidad

La creación del movimiento financiero se integra dentro de las mismas transacciones utilizadas por Facturación, Cobros y Garantías cuando corresponde.

Conceptualmente:

```text
emitir Invoice
+
crear AccountEntry
=
misma operación transaccional
```

y:

```text
registrar Payment
+
crear AccountEntry
=
misma operación transaccional
```

Esto evita estados intermedios inconsistentes.

### Backfill

La migración reconstruye movimientos para la historia financiera ya existente.

Se consideran:

```text
Facturas emitidas
→ INVOICE

Facturas canceladas
→ reversión

Cobros registrados
→ PAYMENT

Cobros anulados
→ reversión

Garantías
→ GUARANTEE
```

El backfill utiliza claves idempotentes para evitar duplicación.

Por lo tanto, Cuenta corriente no comienza vacía después de incorporar el módulo.

### Multi-moneda

Los movimientos conservan su moneda.

Los saldos no mezclan monedas distintas.

Ejemplo:

```text
ARS 1.500.000
USD 2.400
```

en lugar de producir un único total matemáticamente inválido.

La conversión entre monedas queda reservada para el módulo de Monedas y tipos de cambio.

### RBAC

Se incorporan permisos:

```text
current_accounts.read
current_accounts.adjust
```

La separación permite:

```text
current_accounts.read
→ consultar ledger y saldos

current_accounts.adjust
→ registrar CREDIT, DEBIT y ADJUSTMENT
```

### Auditoría

Los movimientos manuales generan auditoría mediante:

```text
ACCOUNT_ENTRY_ADJUSTMENT
```

y conservan referencia del usuario que realizó el movimiento cuando corresponde.

Los movimientos automáticos conservan además su origen y `sourceKey`.

### Eliminación segura

La eliminación de Clientes considera ahora también:

```text
AccountEntry
```

Un cliente con historia en Cuenta corriente no puede eliminarse físicamente.

Se prioriza conservación o desactivación.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/current-accounts
```

La pantalla permite:

- consultar saldo por cliente;
- visualizar movimientos;
- buscar;
- filtrar por cliente;
- identificar moneda;
- identificar tipo;
- consultar fecha;
- consultar descripción;
- consultar importe;
- visualizar saldo acumulado;
- visualizar garantías informativas;
- registrar movimientos manuales autorizados.

Las garantías se muestran explícitamente como movimientos que:

```text
No impactan saldo
```

### Base de datos

La implementación incorpora:

```text
AccountEntry
AccountEntryType
```

con relaciones hacia:

```text
Company
Client
```

y referencias opcionales a los orígenes financieros correspondientes.

La migración es:

```text
20261029090000_add_current_account_ledger
```

### Integración futura con proveedores

El diseño actual se concentra en cuentas corrientes de Clientes.

El ledger queda preparado conceptualmente para extenderse posteriormente a Proveedores sin utilizar campos de saldo manuales.

### Integración con Monedas

El siguiente módulo podrá incorporar:

```text
Currency
ExchangeRate
```

sin reemplazar los importes históricos del ledger.

Cada `AccountEntry` continuará conservando su moneda original y la futura capa de tipos de cambio podrá agregar valoración histórica sin alterar movimientos existentes.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run current-accounts:check
npm run invoicing:check
npm run payments:check
npm run build
```

El smoke test valida, entre otros casos:

```text
Factura       +1000
Cobro          -400
Crédito        -100
Débito          +50
Ajuste          -25
Garantía        +300  informativa
```

con saldo comercial final:

```text
525
```

La garantía permanece visible pero fuera del cálculo.

También se validan:

- AccountEntry;
- tipos del ledger;
- permisos RBAC;
- movimientos automáticos;
- movimientos manuales;
- reversas;
- idempotencia;
- separación de garantías;
- aislamiento multiempresa;
- regresión de Facturación;
- regresión de Cobros.

Con este módulo, Yacaré incorpora una fuente de verdad financiera auditable para cuentas corrientes de clientes basada en movimientos y no en saldos persistidos manualmente.

---

## Monedas y tipos de cambio

### Currencies and exchange rates

Yacaré incorpora soporte inicial multimoneda con histórico de cotizaciones y snapshots financieros.

La separación conceptual es:

```text
Currency
→ maestro de monedas

ExchangeRate
→ cotización histórica por fecha
```

Inicialmente se crean por empresa:

```text
ARS
USD
```

### Moneda base

La moneda base inicial es:

```text
ARS
```

La convención utilizada para monedas extranjeras es:

```text
cantidad de ARS por 1 unidad de moneda extranjera
```

Ejemplo:

```text
1 USD = 1.450 ARS

rate = 1450
```

Esta convención queda centralizada para evitar interpretaciones distintas entre módulos.

### Currency

Se incorpora:

```text
Currency
```

con información como:

- código;
- nombre;
- símbolo;
- cantidad de decimales;
- moneda base;
- estado activo/inactivo;
- empresa.

ARS se crea como moneda base activa.

USD se crea como moneda extranjera activa.

El modelo queda preparado para agregar nuevas monedas posteriormente sin cambiar la arquitectura.

### ExchangeRate

Se incorpora:

```text
ExchangeRate
```

Cada cotización conserva:

```text
currency
rateDate
rate
source
notes
```

Existe una única cotización por:

```text
Currency + fecha
```

Registrar nuevamente una cotización para la misma moneda y fecha actualiza el registro correspondiente en lugar de generar duplicados.

### Resolución histórica

Cuando un documento necesita una cotización, Yacaré busca:

```text
última ExchangeRate
con rateDate <= fecha del documento
```

Ejemplo:

```text
01/11 → USD 1.400
05/11 → USD 1.450
10/11 → USD 1.500
```

Un documento del:

```text
07/11
```

utiliza:

```text
1.450
```

La incorporación posterior de una cotización nueva no modifica documentos existentes.

### Snapshots financieros

Presupuestos, Gastos y Facturas incorporan snapshots como:

```text
exchangeRateSnapshot
exchangeRateDateSnapshot
baseCurrencySnapshot
```

Ejemplo:

```text
currency = USD
exchangeRateSnapshot = 1450
exchangeRateDateSnapshot = 2026-10-29
baseCurrencySnapshot = ARS
```

Estos valores representan el contexto monetario histórico del documento.

### Inmutabilidad histórica

Una vez consolidado el snapshot:

```text
cambiar ExchangeRate
≠
cambiar documento histórico
```

Por ejemplo:

```text
Factura emitida
USD = 1450
```

Si luego:

```text
USD = 1500
```

la Factura continúa conservando:

```text
exchangeRateSnapshot = 1450
```

No se realiza revaluación retroactiva automática.

### Presupuestos

Al crear un Presupuesto puede seleccionarse una moneda activa.

La moneda queda integrada con la política tarifaria.

Se valida que:

```text
PriceList.currency
=
Quote.currency
```

Por lo tanto no se permite combinar accidentalmente:

```text
Quote USD
+
PriceList ARS
```

La cotización del Presupuesto se resuelve utilizando su fecha de tarifación cuando corresponde.

### Cambio de moneda en Presupuestos

La moneda se define al crear el Presupuesto.

Una propuesta existente conserva su moneda.

Esto evita transformar retroactivamente una negociación comercial ya iniciada.

Cuando se necesita trabajar la misma propuesta en otra moneda, se prioriza:

```text
Duplicar presupuesto
o
crear una nueva propuesta
```

en lugar de alterar el significado económico del documento original.

### Versionado de Presupuestos

`QuoteVersion` incorpora también el contexto de moneda y cotización.

De esta forma, una versión histórica conserva:

- moneda;
- cotización aplicada;
- fecha de cotización;
- moneda base;
- precios;
- costos;
- totales.

Esto permite reconstruir correctamente una propuesta comercial histórica.

### Duplicación

Al duplicar un Presupuesto se preservan los snapshots monetarios correspondientes.

La nueva propuesta continúa siendo independiente y editable según las reglas de Quote versioning.

### Gastos

Los Gastos conservan la cotización correspondiente a:

```text
Expense.issueDate
```

Cuando cambia:

```text
moneda
o
fecha relevante
```

se vuelve a resolver el snapshot.

Modificar información no monetaria como:

```text
descripción
proveedor
notas
comprobante
```

no reescribe innecesariamente la cotización histórica.

### Gastos recurrentes

`RecurringExpense` funciona como plantilla.

No congela una cotización futura.

Cada ocurrencia generada obtiene la cotización correspondiente a su propia fecha.

Ejemplo:

```text
RecurringExpense
USD 100

Octubre
→ cotización octubre

Noviembre
→ cotización noviembre
```

Esto evita reutilizar incorrectamente la tasa existente al momento de crear la plantilla.

### Facturación

Las Facturas distinguen entre:

```text
DRAFT
y
ISSUED
```

La cotización definitiva se consolida al emitir.

Ejemplo:

```text
Factura creada DRAFT
01/11
USD = 1400

Factura emitida
05/11
USD = 1450
```

El snapshot definitivo queda:

```text
1450
```

porque la emisión representa el momento administrativo consolidado.

Una vez emitida, la cotización queda preservada.

### Históricos existentes

El backfill evita inventar información financiera.

Para registros históricos en ARS:

```text
exchangeRateSnapshot = 1
baseCurrencySnapshot = ARS
```

Para registros históricos en USD cuya cotización real no puede reconstruirse:

```text
exchangeRateSnapshot = null
```

No se utiliza automáticamente la cotización actual para completar el pasado.

La regla es:

```text
dato desconocido
≠
dato inventado
```

### Compatibilidad con históricos USD

Un documento histórico USD con:

```text
exchangeRateSnapshot = null
```

puede continuar siendo consultado y recibir cambios no monetarios cuando el lifecycle lo permita.

Sólo las acciones que requieren una nueva valuación monetaria deben resolver una cotización válida.

Esto evita bloquear registros legacy por falta de información que nunca fue almacenada.

### Cobros

Los Cobros continúan conservando su propia moneda.

Cuando están relacionados con un documento comercial, las validaciones de moneda existentes continúan aplicándose.

El módulo de Monedas centraliza qué monedas están disponibles, pero no crea un segundo mecanismo de cobros.

### Cuenta corriente

`AccountEntry` continúa almacenando la moneda original del movimiento.

Los saldos se mantienen separados por moneda.

Ejemplo:

```text
ARS 1.500.000
USD 2.400
```

No se genera automáticamente un único saldo convertido.

La Cuenta corriente conserva el hecho financiero original y la capa de cotizaciones queda disponible para valuaciones futuras.

### Cuentas por pagar

Cuentas por pagar continúa mostrando importes agrupados por moneda.

No se suman:

```text
ARS
+
USD
```

sin una regla explícita de conversión.

### Indicadores de Gastos

Los indicadores de Gastos fueron alineados con el comportamiento multi-moneda.

En lugar de:

```text
ARS 100.000
+
USD 500
=
100.500
```

se presentan valores separados:

```text
ARS 100.000
USD 500
```

para:

- total;
- pagado;
- saldo;
- vencido.

### RBAC

Se incorporan permisos:

```text
currencies.read
currencies.manage
```

La separación permite:

```text
currencies.read
→ consultar monedas y cotizaciones

currencies.manage
→ crear monedas
→ activar/desactivar
→ registrar o actualizar cotizaciones
```

### Auditoría

Se incorporan eventos:

```text
CURRENCY_CHANGE
EXCHANGE_RATE_CHANGE
```

para conservar trazabilidad sobre modificaciones del maestro y del histórico de tasas.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/currencies
```

La pantalla permite:

- visualizar monedas;
- identificar moneda base;
- consultar estado;
- crear nuevas monedas;
- activar/desactivar;
- consultar última cotización;
- registrar cotizaciones;
- indicar fecha;
- indicar fuente;
- registrar observaciones;
- consultar historial.

La interfaz explicita la convención:

```text
ARS por 1 unidad de moneda extranjera
```

### Base de datos

La implementación incorpora:

```text
Currency
ExchangeRate
```

y snapshots monetarios en:

```text
Quote
Expense
Invoice
```

La migración es:

```text
20261029100000_add_currencies_exchange_rates
```

La migración también:

- crea ARS y USD para empresas existentes;
- define ARS como moneda base;
- realiza backfill seguro de documentos ARS;
- preserva `null` cuando no existe una cotización histórica USD confiable;
- incorpora permisos RBAC.

### Integración futura

El módulo queda preparado para soportar funcionalidades posteriores como:

```text
Rentabilidad
Reportes financieros
Valuación consolidada
Conversión histórica
```

sin modificar los importes originales de los documentos.

La cotización snapshot representa el valor histórico del hecho financiero.

Una valuación posterior en otra moneda deberá tratarse como una proyección y no como una reescritura de la historia.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run currencies:check
npm run pricing:check
npm run quote-versioning:check
npm run expenses:check
npm run invoicing:check
npm run current-accounts:check
npm run payments:check
npm run build
```

El smoke test valida:

- Currency;
- ExchangeRate;
- ARS;
- USD;
- moneda base;
- histórico de cotizaciones;
- snapshots de Quote;
- snapshots de Expense;
- snapshots de Invoice;
- permisos RBAC;
- aislamiento multiempresa.

También se ejecutaron regresiones sobre Pricing, Quote versioning, Gastos, Facturación, Cuenta corriente y Cobros.

Con este módulo, Yacaré incorpora una base multimoneda histórica sin reescribir hechos financieros ni mezclar monedas incompatibles.

---

## Rentabilidad

### Profitability

Yacaré incorpora análisis de rentabilidad real por Operación utilizando ingresos y costos trazables existentes.

La fórmula conceptual es:

```text
Ingresos
- Costo snapshot
- Personal
- Subalquiler
- Logística
- Gastos directos
= Resultado
```

El módulo no persiste una tabla paralela de resultados de rentabilidad.

La información se deriva desde las fuentes de verdad existentes.

### Fuente de ingresos

Los ingresos de rentabilidad se obtienen desde Facturas vinculadas a la Operación.

Se consideran Facturas en estados:

```text
ISSUED
PARTIALLY_PAID
PAID
```

No se consideran:

```text
DRAFT
CANCELLED
```

La separación conceptual es:

```text
Invoice
→ ingreso reconocido para rentabilidad

Payment
→ cobranza / tesorería
```

Por lo tanto, el margen operativo no depende del momento en que el cliente efectivamente paga.

### Moneda base

La rentabilidad se presenta en la moneda base de la empresa.

Actualmente:

```text
ARS
```

Los documentos en moneda extranjera utilizan sus snapshots históricos de cotización.

Ejemplo:

```text
Factura USD 1.000
exchangeRateSnapshot = 1450

Ingreso rentabilidad:
ARS 1.450.000
```

No se utiliza la cotización actual para revaluar hechos históricos.

### Valuación incompleta

Si un documento en moneda extranjera requiere una cotización histórica pero no posee snapshot confiable:

```text
exchangeRateSnapshot = null
```

la Operación queda marcada como:

```text
Valuación incompleta
```

No se asume una cotización ficticia ni se convierte el importe como si fuera moneda base.

Las Operaciones incompletas quedan identificadas y se excluyen de consolidados que requieran una valuación correcta.

### Costo snapshot

Los costos operativos directos se obtienen desde:

```text
OperationItem.unitCost
```

utilizando el costo congelado en la Operación.

Por lo tanto:

```text
Costo maestro actual
≠
Costo histórico de la Operación
```

Modificar posteriormente el costo de Catálogo o Recurso no reescribe la rentabilidad histórica.

### Personal

El costo de Personal se deriva desde recursos operativos vinculados a Empleados.

Conceptualmente:

```text
OperationItem
type = RESOURCE
↓
Resource
↓
Employee
```

El costo utilizado continúa siendo:

```text
OperationItem.unitCost
```

y no:

```text
Employee.cost actual
```

Esto preserva la trazabilidad del costo existente al momento de ejecutar la Operación.

Los ítems clasificados como Personal se excluyen del bloque general de `Costo snapshot` para evitar doble contabilización.

### Responsable de Operación

El campo:

```text
Operation.responsibleEmployeeId
```

no genera automáticamente un costo.

La relación de responsable no contiene por sí sola información suficiente como:

```text
horas
jornadas
cantidad
tarifa
```

Por lo tanto, el costo de Personal se reconoce únicamente cuando existe una participación operativa trazable mediante Resource/OperationItem.

### Subalquiler

Los costos de Subalquiler se obtienen desde:

```text
Subrental.totalCost
```

para registros vinculados a la Operación en estados relevantes como:

```text
CONFIRMED
COMPLETED
```

Los Subalquileres `DRAFT` o `CANCELLED` no impactan la rentabilidad.

Actualmente `Subrental.totalCost` no posee una moneda propia, por lo que se interpreta en la moneda base de la empresa.

### Clasificación de Gastos

Para separar Logística de Gastos directos se incorpora:

```text
ExpenseProfitabilityType
```

con valores:

```text
DIRECT
LOGISTICS
EXCLUDED
```

### Gasto directo

Un Expense vinculado a una Operación con:

```text
profitabilityType = DIRECT
```

se incluye como:

```text
Gastos directos
```

Esto permite representar costos específicos de una Operación que no forman parte del snapshot original.

### Logística

Un Expense vinculado a una Operación con:

```text
profitabilityType = LOGISTICS
```

se incluye como:

```text
Logística
```

No se infiere el costo logístico por nombre de categoría, proveedor o descripción.

La clasificación es explícita.

### Excluido

Un Expense con:

```text
profitabilityType = EXCLUDED
```

no impacta el cálculo de rentabilidad.

Esto permite vincular un gasto operacionalmente sin necesariamente incluirlo dentro del margen de la Operación.

### Gastos recurrentes

`RecurringExpense` incorpora también:

```text
profitabilityType
```

Cada ocurrencia generada hereda esa clasificación.

Por ejemplo:

```text
RecurringExpense
profitabilityType = LOGISTICS

↓ genera

Expense
profitabilityType = LOGISTICS
```

### Gastos multimoneda

Los Gastos en moneda extranjera utilizan:

```text
Expense.exchangeRateSnapshot
```

para convertir su costo a moneda base.

Ejemplo:

```text
Expense USD 200
exchangeRateSnapshot = 1450

Costo:
ARS 290.000
```

Nuevamente, se utiliza la cotización histórica del documento.

### Resultado

Para cada Operación:

```text
totalCost =
  snapshotCost
+ personnelCost
+ subrentalCost
+ logisticsCost
+ directExpenses
```

y:

```text
result =
revenue - totalCost
```

El margen porcentual se calcula como:

```text
margin =
result / revenue × 100
```

cuando existe ingreso mayor a cero.

### Operaciones incluidas

Se consideran Operaciones en estados:

```text
PLANNED
IN_PREPARATION
IN_PROGRESS
COMPLETED
```

Se excluyen:

```text
DRAFT
CANCELLED
```

Esto permite analizar Operaciones confirmadas y en ejecución, además de las ya completadas.

Una Operación todavía no facturada puede aparecer con:

```text
Ingresos = 0
```

lo que permite identificar trabajo operativo sin ingreso reconocido todavía.

### Reporte por Operación

La vista muestra:

- Operación;
- Cliente;
- Fecha;
- Ingresos;
- Costo snapshot;
- Personal;
- Subalquiler;
- Logística;
- Gastos directos;
- Resultado;
- Margen;
- estado de valuación.

Este reporte representa la vista más detallada de rentabilidad real.

### Reporte por Cliente

El reporte por Cliente consolida las Operaciones correctamente valuadas de cada cliente.

Muestra conceptos como:

```text
Ingresos
Costos
Resultado
Margen
Cantidad de Operaciones
```

Las Operaciones con valuación incompleta se identifican por separado para no contaminar el consolidado.

### Reporte por Período

El reporte por período agrupa resultados mensualmente.

La fecha principal utilizada es:

```text
Operation.startsAt
```

con fallback sobre:

```text
Operation.createdAt
```

El reporte muestra:

- período;
- ingresos;
- costos;
- resultado;
- margen;
- cantidad de Operaciones.

### Margen por Producto

El reporte por Producto representa:

```text
Margen directo por producto
```

y no una rentabilidad completamente distribuida.

Los ingresos reales existen a nivel de Factura/Operación.

Cuando no existe una relación estructurada directa entre `InvoiceItem` y `CatalogItem`, Yacaré distribuye el ingreso de la Operación utilizando el peso comercial de los ítems del Presupuesto.

Ejemplo:

```text
Ingreso facturado Operación:
1.000.000

Producto A:
60 % del valor comercial

Producto B:
40 % del valor comercial
```

Resultado:

```text
Producto A
→ ingreso asignado 600.000

Producto B
→ ingreso asignado 400.000
```

Luego se resta el costo snapshot directo correspondiente.

### Costos indirectos por Producto

No se distribuyen automáticamente:

```text
Personal
Subalquiler
Logística
Gastos directos
```

entre productos.

Hacerlo requeriría una política de prorrateo explícita.

Ejemplos posibles serían:

```text
por ingreso
por costo
por cantidad
por horas
por peso logístico
```

Como esa regla todavía no existe, Yacaré evita presentar una precisión artificial.

### Indicadores

La pantalla presenta indicadores consolidados de:

```text
Ingresos
Costo total
Resultado
Margen
```

en moneda base.

También informa cuando existen:

```text
Operaciones con valuación incompleta
```

### Fuente única de verdad

No se crea una entidad:

```text
Profitability
```

con resultados persistidos.

El reporte se deriva desde:

```text
Operation
Invoice
OperationItem
Resource
Employee
Subrental
Expense
ExchangeRate snapshots
```

Esto evita mantener un segundo total que pueda quedar desactualizado.

### RBAC

Se incorpora:

```text
profitability.read
```

El acceso al análisis de rentabilidad queda protegido por RBAC debido al carácter sensible de la información financiera.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/profitability
```

La pantalla incorpora las vistas:

```text
Por operación
Por cliente
Por producto
Por período
```

y permite consultar indicadores consolidados y Operaciones con valuación pendiente.

### Base de datos

El módulo no crea una tabla de resultados de rentabilidad.

La migración agrega:

```text
ExpenseProfitabilityType
Expense.profitabilityType
RecurringExpense.profitabilityType
profitability.read
```

La migración es:

```text
20261029110000_add_profitability
```

Los Gastos existentes reciben inicialmente:

```text
DIRECT
```

para evitar excluirlos silenciosamente del análisis.

Posteriormente pueden reclasificarse como:

```text
LOGISTICS
EXCLUDED
```

cuando corresponda.

### Integración futura

La estructura queda preparada para evolucionar hacia:

- reporting financiero avanzado;
- costos logísticos estructurados;
- asignación de personal por horas/jornadas;
- reglas formales de prorrateo;
- dashboards ejecutivos;
- análisis histórico y comparativo.

Estas extensiones podrán mejorar la precisión sin reescribir los hechos históricos actuales.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run profitability:check
npm run expenses:check
npm run currencies:check
npm run invoicing:check
npm run quote-versioning:check
npm run build
```

El smoke test valida un escenario conceptual como:

```text
Ingreso factura       1.200
Costo snapshot         -400
Personal               -300
Logística               -50
Gasto directo           -25
---------------------------
Resultado                425
```

También valida:

- clasificación de Gastos;
- Personal separado del costo snapshot;
- ExpenseProfitabilityType;
- RecurringExpense;
- permiso RBAC;
- moneda base;
- integración con snapshots de cotización.

Con este módulo, Yacaré incorpora análisis de rentabilidad trazable sin duplicar información financiera ni inventar costos o conversiones que el sistema todavía no puede justificar.

---

## Documentos privados

### Private document storage

Yacaré incorpora una capa central de almacenamiento privado para archivos empresariales sensibles.

La regla principal de autorización es:

```text
Session
→ Tenant
→ Permission
→ Entity
→ Document
```

El objetivo es evitar que comprobantes, documentación de empleados u otros archivos internos queden disponibles mediante URLs públicas permanentes.

### Modelo Document

Se incorpora:

```text
Document
```

con información como:

```text
companyId
entityType
entityId
storageKey
originalName
mimeType
size
uploadedBy
createdAt
```

`Document` representa la metadata autorizable del archivo.

El contenido binario se mantiene fuera de PostgreSQL.

### Entidades iniciales

La primera integración soporta:

```text
EMPLOYEE
EXPENSE
```

mediante:

```text
DocumentEntityType
```

La estructura queda preparada para incorporar posteriormente documentos de otras entidades sin crear un sistema de archivos paralelo por módulo.

### Aislamiento multiempresa

Todo documento pertenece explícitamente a:

```text
companyId
```

Por lo tanto, conocer un `documentId` no es suficiente para acceder al archivo.

El backend valida siempre que:

```text
Document.companyId
=
tenant activo
```

y que la entidad asociada pertenezca también al mismo tenant.

### Autorización por contexto

El permiso genérico de Documentos no reemplaza los permisos del dominio asociado.

Ejemplo para legajos:

```text
documents.read
+
employees.read
```

Para administrar documentación de empleados:

```text
documents.manage
+
employees.update
```

Para Gastos:

```text
documents.read
+
expenses.read
```

y para modificación:

```text
documents.manage
+
expenses.update
```

Esto evita utilizar el módulo documental como bypass para consultar entidades que el usuario no puede ver normalmente.

### Descarga privada

Los archivos no se exponen directamente mediante rutas públicas.

La descarga se realiza mediante un endpoint autenticado que vuelve a validar:

```text
Session
Tenant
Permission
Entity
Document
```

antes de acceder al almacenamiento físico.

La solicitud incluye el contexto de:

```text
entityType
entityId
```

para impedir utilizar únicamente un ID de documento como mecanismo de descubrimiento.

### Storage privado

Los archivos no se almacenan dentro de:

```text
/public
```

ni deben quedar accesibles mediante el servidor estático de Next.js.

La configuración puede utilizar:

```text
PRIVATE_DOCUMENT_STORAGE_PATH
```

En desarrollo puede resolverse mediante un directorio privado fuera del repositorio.

En producción la variable debe apuntar a almacenamiento persistente privado.

La arquitectura queda preparada para evolucionar hacia proveedores como:

```text
persistent volume
S3-compatible storage
Azure Blob
Google Cloud Storage
```

sin cambiar el modelo `Document`.

### Protección contra configuración pública

La capa de storage rechaza configuraciones que intenten guardar archivos dentro de:

```text
/public
```

Esto reduce el riesgo de publicar accidentalmente documentación empresarial sensible.

### Storage keys

Los archivos utilizan:

```text
storageKey
```

opaco.

La clave física no depende directamente del nombre original del archivo.

Esto evita exponer estructuras previsibles como:

```text
/empresa/empleado/dni.pdf
```

El nombre original se conserva únicamente como metadata y para la descarga autorizada.

### Headers de descarga

Las respuestas de archivos privados utilizan políticas orientadas a evitar cache público y sniffing de contenido.

Entre otras:

```text
Cache-Control: private, no-store
Pragma: no-cache
X-Content-Type-Options: nosniff
```

### Empleados

Los nuevos archivos de legajo se administran mediante `Document`.

El flujo queda:

```text
Employee
↓
Document
entityType = EMPLOYEE
entityId = Employee.id
```

La interfaz permite:

- consultar documentos privados;
- subir archivos;
- descargar;
- eliminar según permisos.

### EmployeeDocument legacy

El modelo histórico:

```text
EmployeeDocument
```

se conserva para compatibilidad.

Puede contener metadata previa como:

```text
type
expiresAt
notes
fileUrl
```

No se realiza una migración automática del binario porque una URL histórica no garantiza que Yacaré controle realmente ese archivo.

La regla queda:

```text
referencias legacy
→ se conservan

nuevas cargas
→ Document privado
```

El mecanismo anterior de agregar documentación nueva mediante URL deja de ser el flujo normal.

### Gastos

Los comprobantes nuevos de Gastos utilizan también almacenamiento privado.

El vínculo queda:

```text
Expense
↓
Document
entityType = EXPENSE
entityId = Expense.id
```

Desde la interfaz del Gasto pueden administrarse sus archivos asociados.

### Expense.receiptUrl legacy

El campo histórico:

```text
Expense.receiptUrl
```

se conserva temporalmente para no destruir referencias existentes.

Sin embargo, las nuevas cargas dejan de depender de URLs públicas o externas como mecanismo principal.

La experiencia nueva utiliza `Document`.

### Binarios fuera de PostgreSQL

PostgreSQL conserva únicamente metadata y relaciones.

El contenido del archivo se almacena en la capa privada de storage.

Esto evita utilizar la base relacional como repositorio de binarios y permite cambiar el proveedor de almacenamiento sin alterar las entidades de negocio.

### Tamaño y formatos

La primera política define un límite de archivo de:

```text
10 MB
```

y bloquea formatos especialmente riesgosos para carga documental directa, incluyendo contenido ejecutable o interpretable como HTML/JavaScript/SVG cuando corresponde.

Los formatos documentales habituales continúan permitidos.

### Uploaded by

Cada documento conserva:

```text
uploadedBy
```

relacionado con el usuario que realizó la carga.

Esto permite saber quién incorporó el archivo y deja la estructura preparada para auditoría documental más detallada.

### Eliminación

Eliminar un documento implica gestionar:

```text
metadata Document
+
archivo físico privado
```

La operación continúa validando:

```text
companyId
entityType
entityId
documentId
```

antes de actuar.

No se permite eliminar un archivo perteneciente a otro tenant o entidad simplemente conociendo su ID.

### RBAC

Se incorporan:

```text
documents.read
documents.manage
```

Estos permisos funcionan en combinación con los permisos propios de la entidad asociada.

`documents.read` no otorga acceso universal a todos los archivos de la empresa.

### Interfaz

No se incorpora en esta etapa una biblioteca global de todos los documentos.

Los archivos se administran desde el contexto de la entidad correspondiente.

Inicialmente:

```text
/dashboard/employees
/dashboard/expenses
```

Esta decisión evita crear una pantalla transversal que pueda omitir accidentalmente reglas de autorización específicas del dominio.

### Base de datos

La implementación incorpora:

```text
Document
DocumentEntityType
```

junto con los permisos:

```text
documents.read
documents.manage
```

La migración es:

```text
20261029120000_add_private_documents
```

### Integración futura

El módulo queda preparado para incorporar almacenamiento privado en:

```text
Invoices
Suppliers
Operations
Purchase Orders
Clients
Delivery Notes
```

entre otras entidades.

También permite reemplazar posteriormente el storage local por object storage sin modificar el modelo de autorización.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run private-documents:check
npm run employees:check
npm run expenses:check
npm run build
```

El smoke test valida:

- tabla `Document`;
- relación por empresa;
- `entityType`;
- `entityId`;
- `storageKey`;
- `mimeType`;
- tamaño;
- usuario que realizó la carga;
- entidades iniciales `EMPLOYEE` y `EXPENSE`;
- permisos `documents.read` y `documents.manage`.

También se validaron regresiones sobre Empleados y Gastos.

Con este módulo, Yacaré deja de depender de URLs públicas permanentes para nueva documentación sensible y establece una capa reutilizable de archivos privados autorizados por tenant, permisos y entidad.

---

## Reportes

### Reporting

Yacaré incorpora una capa transversal de reporting construida sobre las fuentes reales del sistema.

La arquitectura conceptual es:

```text
Fuentes reales
↓
Reporting services
↓
Filtros / agrupaciones
↓
Comercial
Operaciones
Inventario
Finanzas
Rentabilidad
↓
CSV / Excel / PDF
```

El módulo evita persistir una segunda copia de métricas o resultados que pueda quedar desactualizada.

### Fuente única de verdad

Reporting no crea una tabla paralela con totales precalculados.

Los reportes se construyen reutilizando módulos existentes como:

```text
Quote
Operation
Stock
Invoice
Expense
AccountEntry
Profitability
```

De esta forma, una modificación válida en el dominio se refleja automáticamente en el reporte correspondiente.

### Grupos de reportes

La primera versión incorpora:

```text
Comercial
Operaciones
Inventario
Finanzas
Rentabilidad
```

Cada grupo mantiene sus propias reglas y permisos.

### Comercial

El reporte Comercial se alimenta principalmente desde Presupuestos.

Permite analizar:

- cantidad de Presupuestos;
- distribución por estado;
- importes por moneda;
- principales clientes;
- detalle de Presupuestos;
- evolución dentro del período seleccionado.

Los importes continúan manteniendo separación por moneda.

No se realizan sumas incorrectas como:

```text
ARS
+
USD
```

sin una regla de conversión explícita.

### Operaciones

El reporte de Operaciones utiliza directamente `Operation`.

Incluye información como:

- Operación;
- Cliente;
- tipo;
- estado operativo;
- estado logístico;
- responsable;
- fecha;
- cantidad de Operaciones por estado;
- cantidad por tipo.

Esto permite analizar carga operativa y distribución del trabajo sin crear una fuente paralela.

### Inventario

El reporte de Inventario reutiliza el motor existente de Stock.

Se muestran conceptos como:

```text
Stock físico
Reservado
Disponible
Faltante
Stock mínimo
Estado
Tipo operativo
```

La lógica es la misma que utiliza la pantalla de Stock.

Por lo tanto, Reporting no implementa una segunda fórmula para `CONSUMABLE` o `RETURNABLE`.

### Perfil y preferencias del usuario (P3.36)

Accesible desde el menú superior **Mi perfil** (`/dashboard/profile`) para cualquier usuario autenticado, independientemente de su rol en la empresa.

- Nombre y apellido editables en el `User` global; el nombre visible se sincroniza.
- Avatar guardado fuera de la base de datos en almacenamiento privado, accedido exclusivamente por `/api/profile/avatar` con sesión válida.
- Preferencias globales por `UserPreference`: `locale`, `dateFormat`, `timeZone`, `theme`.
- Email mostrado como identidad sensible de solo lectura. **No existe un flujo de cambio de email habilitado** hasta integrar envío/verificación real.
- Auditoría de cambios de perfil y avatar, sin almacenar secretos ni binarios.
- El perfil no requiere permisos administrativos ni altera membresías, roles, RBAC o datos de empresa.
- Las preferencias quedan persistidas para futura aplicación transversal; no implican traducción global ni alternancia completa de tema en esta entrega.

Validar con `npm run user-profile:check`, `npx tsc --noEmit` y `npm run build` tras aplicar la migración.

## Estado actual del inventario

El reporte de Inventario representa el estado actual.

No intenta reconstruir una fotografía histórica simplemente aplicando un filtro de fechas.

Una futura funcionalidad de stock histórico requerirá eventos o snapshots específicamente diseñados para ese objetivo.

### Finanzas

El reporte Financiero puede incorporar:

```text
Facturas
Gastos
Cuenta corriente
```

Las subsecciones se habilitan individualmente según los permisos del usuario.

### Facturas

La subsección de Facturas permite consultar, entre otros datos:

- fecha;
- número;
- Cliente;
- estado;
- moneda;
- importe;
- vencimiento.

La información proviene directamente del módulo de Facturación administrativa.

### Gastos

La subsección de Gastos permite consultar:

- fecha;
- descripción;
- proveedor;
- estado;
- moneda;
- importe;
- pagado;
- saldo;
- vencimiento.

Los saldos continúan derivándose desde `Expense + ExpensePayment`.

Reporting no persiste otro saldo financiero.

### Cuenta corriente

La subsección de Cuenta corriente utiliza `AccountEntry`.

Permite consultar movimientos comerciales como:

- fecha;
- Cliente;
- tipo;
- descripción;
- referencia;
- moneda;
- importe.

Los movimientos informativos que no afectan saldo pueden tratarse separadamente según el contexto del reporte.

### Rentabilidad

Reporting reutiliza directamente el motor de P2.26.

Conceptualmente:

```text
buildProfitabilityReport(...)
```

continúa siendo la fuente de cálculo.

La fórmula sigue siendo:

```text
Ingresos
- Costo snapshot
- Personal
- Subalquiler
- Logística
- Gastos directos
= Resultado
```

No existe un segundo cálculo de rentabilidad dentro de Reporting.

### Filtro por período

La interfaz incorpora:

```text
Desde
Hasta
```

El período puede aplicarse sobre:

```text
Comercial
Operaciones
Finanzas
Rentabilidad
```

Rentabilidad fue extendida para aceptar un rango opcional sin modificar su comportamiento original cuando el filtro no está presente.

La pantalla específica:

```text
/dashboard/profitability
```

continúa funcionando de manera independiente.

### Exportación CSV

Los reportes pueden exportarse como:

```text
CSV
```

La exportación contiene únicamente la información que el usuario está autorizado a consultar.

Cuando un grupo contiene más de una subsección, la salida mantiene separación lógica entre ellas.

### Exportación Excel

Los reportes pueden exportarse como:

```text
.xlsx
```

Cuando corresponde, el archivo utiliza múltiples hojas.

Ejemplo para Finanzas:

```text
Facturas
Gastos
Cuenta corriente
```

Ejemplo para Rentabilidad:

```text
Operaciones
Clientes
Productos
Periodos
```

Esto permite conservar una estructura útil para análisis posterior.

### Exportación PDF

También se incorpora exportación:

```text
PDF
```

Los documentos incluyen contexto como:

- empresa;
- reporte;
- período;
- secciones autorizadas;
- tablas correspondientes.

Los PDFs se generan como documentos privados de respuesta y no como archivos públicos permanentes.

### Seguridad de exportaciones

La autorización de una exportación sigue la misma lógica que la visualización.

Conceptualmente:

```text
Session
↓
Tenant activo
↓
reporting.read
↓
permiso del dominio
↓
datos del tenant
↓
exportación
```

La regla central es:

```text
lo que el usuario puede ver
=
lo que el usuario puede exportar
```

No existe un endpoint de exportación con permisos más amplios que la pantalla.

### RBAC

Se incorpora:

```text
reporting.read
```

Este permiso habilita el acceso al módulo de Reportes, pero no concede automáticamente acceso a todos los dominios.

Cada grupo requiere además el permiso correspondiente.

### Comercial

Requiere:

```text
reporting.read
+
quotes.read
```

### Operaciones

Requiere:

```text
reporting.read
+
operations.read
```

### Inventario

Requiere:

```text
reporting.read
+
inventory.read
```

### Rentabilidad

Requiere:

```text
reporting.read
+
profitability.read
```

### Finanzas

Las subsecciones se autorizan individualmente mediante:

```text
invoices.read
expenses.read
current_accounts.read
```

Por lo tanto, un usuario puede acceder a Reportes financieros sin necesariamente visualizar todos los componentes administrativos.

### Aislamiento multiempresa

Todas las consultas se ejecutan dentro del tenant activo.

El `companyId` no se toma desde parámetros arbitrarios del navegador como autoridad.

El usuario no puede modificar la URL para construir un reporte perteneciente a otra empresa.

### Interfaz

La gestión se encuentra disponible en:

```text
/dashboard/reports
```

La pantalla incorpora navegación entre:

```text
Comercial
Operaciones
Inventario
Finanzas
Rentabilidad
```

junto con filtro por período y acciones de exportación.

### Navegación

Se incorpora:

```text
Reportes
```

a la navegación principal para usuarios autorizados.

Esto reemplaza el estado histórico donde la opción había sido retirada temporalmente hasta contar con una implementación funcional real.

### Persistencia

Reporting no crea una entidad:

```text
Report
```

ni almacena resultados consolidados redundantes.

Los datos se calculan como proyecciones sobre las fuentes existentes.

Esto mantiene una única fuente de verdad para cada dominio.

### Base de datos

La única migración necesaria para esta primera versión incorpora el permiso:

```text
reporting.read
```

La migración es:

```text
20261029130000_add_reporting_permission
```

El permiso se incorpora inicialmente a los roles de sistema correspondientes según la política RBAC existente.

### Integración futura

La arquitectura queda preparada para extender Reporting con:

- dashboards ejecutivos;
- comparación entre períodos;
- KPIs configurables;
- gráficos;
- reportes programados;
- envío automático;
- histórico de stock;
- reporting financiero consolidado;
- nuevas exportaciones;
- vistas específicas por rol.

Estas extensiones pueden construirse encima de los mismos servicios sin duplicar los dominios actuales.

### Validación

La implementación fue validada mediante:

```text
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run reporting:check
npm run profitability:check
npm run current-accounts:check
npm run expenses:check
npm run invoicing:check
npm run build
```

El smoke test específico valida 23 assertions relacionadas con:

- Comercial;
- Operaciones;
- Inventario;
- Finanzas;
- Rentabilidad;
- CSV;
- Excel;
- PDF;
- `reporting.read`;
- navegación;
- tenant scope;
- reutilización del motor de Stock;
- reutilización del motor de Rentabilidad;
- Facturas;
- Gastos;
- Cuenta corriente;
- autorización de exportaciones;
- respuestas privadas sin cache público.

Con este módulo, Yacaré completa una primera capa transversal de reporting reutilizando los datos reales del producto y manteniendo aislamiento multiempresa, RBAC y trazabilidad.

---

## Estado de v0.1.0

La versión `v0.1.0` representa el primer MVP pilot-ready de Yacaré.

El cierre de esta versión incluyó:

- Dashboard conectado a datos reales.
- Revisión visual completa.
- Consistencia de UX/UI entre módulos.
- Mejoras de navegación desktop y mobile.
- Buscador global.
- Mejoras de contraste y formularios.
- Cierre de modales mediante `Escape` y backdrop.
- Reglas de eliminación segura.
- Importación masiva de Recursos.
- Mejoras de experiencia en Clientes, Catálogo, Recursos, Packs, Stock, Presupuestos y Operaciones.
- Validaciones finales de TypeScript y build de producción.
- Recorrido end-to-end del flujo principal.

La preparación de datos de demostración y del material de presentación se realizará de forma separada, para construir una demo controlada y coherente con el usuario piloto.

Quedan fuera del alcance inmediato:

- Reportes avanzados.
- Proveedores.
- Órdenes de compra.
- Múltiples depósitos.
- Lotes y vencimientos.
- Inventario contable avanzado.
- Asignación individual avanzada de recursos.
- Integración real con Google/Microsoft.
- Recuperación de contraseña.

---

## Versionado

Durante la construcción inicial se utilizaron versiones:

```text
v0.0.x
```

La versión:

```text
v0.1.0
```

corresponde al primer MVP suficientemente estable y completo para ser presentado y utilizado en un piloto real.

---

## Yacaré

**Tu negocio, en equilibrio.**

## Design System (P3.39)

Los tokens semánticos y componentes reutilizables están documentados en [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md). La migración del Design System es gradual. El modo oscuro está disponible mediante la preferencia de usuario (P3.41). Validación: `npm run design-system:check`.


## P3.40 — Dialog standardization

`Dialog` y `Drawer` comparten cierre con Escape/backdrop, manejo del foco, semántica accesible y protección `dirty` y `pending`. `DeleteConfirmDialog` usa el nuevo primitivo para las eliminaciones compartidas. Ver `docs/DIALOG_STANDARD.md`. La migración de modales legacy y prompts nativos queda pendiente.


### P3.40 — segunda pasada de unificación de dialogs

- Proveedores y Empleados adoptan Dialog del Design System con footer fijo.
- Compras, Gastos, Cobros y Facturación eliminan wrappers locales en favor del Dialog común.
- Eliminación de proveedores se confirma con diálogo destructivo.
- Auditoría y pendientes en `docs/DIALOG_AUDIT_P340.md`.


### P3.42 — Dashboard personalizable
Cada usuario puede personalizar Inicio con widgets disponibles según sus permisos y los módulos habilitados de su empresa. Los cambios se guardan por usuario y empresa. Ver `docs/CUSTOM_DASHBOARD.md`.


### P3.43 — Centro de Integraciones
La pantalla `/dashboard/integrations` concentra el estado y la configuración no secreta por empresa. Ver `docs/INTEGRATION_CENTER.md`.

### P3.44 Credential / Secret Vault
Integration secrets use the `SecretStore` abstraction; see `docs/SECRET_VAULT.md`. Enable only after configuring protected external encrypted storage.


### P3.45 — Cotizaciones automáticas de monedas
Configuración por empresa, proveedor intercambiable BCRA/Frankfurter y worker programado con token privado. Ver [docs/EXCHANGE_RATE_PROVIDERS.md](docs/EXCHANGE_RATE_PROVIDERS.md).
