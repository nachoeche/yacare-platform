# Changelog

Todos los cambios relevantes de Yacaré se documentan en este archivo.

El historial conserva las versiones iniciales del MVP y la release estable `v0.2.0`. La rama `release/v1.0.0` agrupa la preparación de la próxima versión; no implica por sí sola una publicación o etiqueta `v1.0.0`.

---

## [Unreleased]

### Preparación de `release/v1.0.0` — seguridad, UX y rendimiento (P5.48–P5.52)

> Estado al 2026-11-12: implementación y validaciones locales completadas; mejoras funcionales probadas por el equipo en el hosting de demostración. La etiqueta y la promoción de `v1.0.0` a `main` quedan sujetas al proceso formal de publicación.

#### P5.48 — Optimización del contexto multiempresa
- Se redujo el costo recurrente de sesión, membresía, permisos RBAC, módulos y capacidades mediante reutilización de lecturas en el contexto de solicitud y consultas más eficientes a PostgreSQL.
- Se mantuvieron la autorización obligatoria en backend, el aislamiento por empresa y los permisos efectivos como `CompanyModule + RBAC`.
- Se incorporaron mediciones opcionales para localizar diferencias entre ejecución local y Render/Neon sin exponer secretos en el log.

#### P5.49 — Navegación y estados de carga
- Se incorporaron estados de carga con skeletons para las 37 rutas del Dashboard, respetando modo claro/oscuro y accesibilidad.
- La navegación muestra indicadores de transición y la pantalla inicial renderiza sus widgets progresivamente, sin bloquear unos por los otros.
- Se ajustaron verificaciones estructurales de navegación y tema a la arquitectura vigente.

#### P5.50 — Infraestructura, Neon y observabilidad
- Se añadieron diagnóstico optativo de CPU, memoria y pools PostgreSQL, endpoint público mínimo `/api/health` y herramientas de benchmark y análisis HAR.
- Se verificó el uso de conexión pooled de Neon y la ubicación regional de Render en São Paulo; la observabilidad permite comparar latencia real del servidor antes de decidir cambios de infraestructura.
- Se ajustó la resolución de IP de Better Auth detrás del proxy de Render, manteniendo los límites de solicitudes y su persistencia.
- Los indicadores de rendimiento se habilitan por variables de entorno; no forman parte del logging operativo permanente recomendado.

#### P5.51 — Consultas críticas y streaming
- Se separó el renderizado progresivo de widgets del Dashboard con límites de `Suspense` independientes.
- Se mejoraron consultas y se instrumentaron secciones de Facturas, Gastos, Monedas, Rentabilidad, Agenda y Devoluciones para identificar autorización y consultas lentas.
- Se eliminaron actualizaciones redundantes de monedas por lecturas habituales: ARS/USD se crean solo cuando faltan, manteniendo la inicialización necesaria.
- En Agenda se previenen respuestas obsoletas al cambiar rápidamente de filtros o períodos.
- Se conservó la política de prefetch controlado de Next.js, sin desactivar de forma indiscriminada las precargas RSC.

#### P5.52 — Escalabilidad, búsqueda y análisis del bundle
- Se agregó paginación del lado PostgreSQL (50 registros por página) en Clientes, Operaciones, Stock, Compras y Facturas, y se sumaron índices de apoyo.
- Se trasladó la búsqueda principal de esos listados a consultas limitadas por empresa antes de paginar, preservando filtros globales disponibles y criterios de navegación.
- Las recargas posteriores a operaciones en Compras y Facturas mantienen el contexto de página y búsqueda.
- Croky utiliza carga diferida para reducir el trabajo inicial del cliente cuando el asistente no se abre.
- Se añadió caché por solicitud a determinadas lecturas de referencia, sin caché global compartida de sesiones, permisos o datos confidenciales de empresas.
- Se incluyeron auditorías del JavaScript generado por Next.js y de los chunks asociados a rutas.
- Se aplicó la migración `20261112120000_p552_pagination_indexes` en la base de demostración; su aplicación debe verificarse de manera independiente en otros ambientes.

#### Validación y límites conocidos
- Se validaron TypeScript, build de producción, RBAC, Company Modules, auditoría, migraciones y pruebas funcionales de los flujos afectados, de acuerdo con los registros de la etapa.
- La mejora observada de latencia local del contexto se sitúa habitualmente alrededor de 180–190 ms con conexiones estabilizadas; no debe presentarse como SLA ni rendimiento universal del hosting.
- Los filtros calculados de disponibilidad de Stock y algunos filtros u ordenaciones secundarios de Operaciones siguen operando sobre la página visible; requieren evolución específica para obtener resultados globales con grandes volúmenes.
- La auditoría de bundles marcó un chunk de aproximadamente 250,9 KiB gzip que sigue siendo candidato a inspección por ruta; no se atribuye su peso a una dependencia concreta sin evidencia.

#### Herramientas de desarrollo
- Se conservan los checks estructurales y de seguridad del producto como tests de regresión.
- Los benchmarks, analizadores HAR y diagnósticos de Neon son herramientas de investigación optativas; ver `docs/SCRIPTS_AUDIT_V1.md` para su clasificación y ejecución segura.


### P3.45 — Cotizaciones automáticas de monedas
- Adapters BCRA / Frankfurter y configuración por empresa.
- Sincronización manual y programada, controles RBAC, status y diagnóstico.
- Importaciones idempotentes sin sobrescribir valores existentes ni documentos emitidos.


### P3.43 — Integration Center
- Catálogo multiempresa de integraciones, estados PENDING/CONNECTED/ERROR/DISABLED, configuración no secreta, auditoría y autorización RBAC/CompanyModule.
- La conexión real con terceros y custodia de credenciales quedan reservadas a conectores futuros.


### P3.42 — Dashboard personalizable
- Widgets filtrados por CompanyModule y RBAC antes de consultar datos.
- Layout por usuario y empresa, editor de orden/tamaño y fallback a configuración predeterminada.
- Endpoint de persistencia validada y migración Prisma para DashboardLayoutPreference.


### Dark Mode (P3.41)

- Applied persisted UserPreference.theme with System/Light/Dark choices.
- Added an early theme bootstrap and server-backed dashboard theme selection.
- Added OS theme change and cross-tab synchronization.
- Added a legacy Tailwind dark compatibility layer and preserved semantic status colors.
- Kept printed documents and exports independent from app theme.
- Added `npm run dark-mode:check` and docs/DARK_MODE.md.

### P3.40 — segunda pasada de unificación de dialogs

- Proveedores y Empleados adoptan Dialog del Design System con footer fijo.
- Compras, Gastos, Cobros y Facturación eliminan wrappers locales en favor del Dialog común.
- Eliminación de proveedores se confirma con diálogo destructivo.
- Auditoría y pendientes en `docs/DIALOG_AUDIT_P340.md`.


### P3.40 — Dialog standardization foundation

- Se unificó Dialog y Drawer con foco accesible, Escape, backdrop, restitución de foco y bloqueo durante operaciones pendientes.
- Se incorporó protección `dirty` con confirmación explícita de descarte de cambios.
- Las confirmaciones de eliminación compartidas utilizan el Dialog estándar con variante destructiva.
- Se fortaleció el adaptador legacy `useModalDismiss`.
- Se agregaron `docs/DIALOG_STANDARD.md` y `npm run dialogs:check`.
- La sustitución total de prompts nativos y modales específicos queda pendiente de migración gradual.


### P3.39 — Design System (P4 UX foundation)

- Define semantic CSS and Tailwind tokens for background, surfaces, foreground, muted, border, primary, success, warning and danger.
- Prepare an opt-in dark color palette without changing the currently selected theme.
- Add shared UI foundations for Button, Input, Select, Textarea, Table, Badge, Tabs, EmptyState, Skeleton, Toast, Dialog and Drawer.
- Migrate shared deletion confirmation, Operations table and Company Settings toward semantic tokens.
- Update application title, description and language.
- Document the patterns and limitations in `docs/DESIGN_SYSTEM.md`.
- Add `npm run design-system:check`. No changes to database, permissions or business rules.
- Remaining: progressive rollout through other modules and focus trapping for overlay components.


### P3.38 — Operations table / Excel-like

- Replaced the Operations card list with a compact, sortable table and a sticky header.
- Added search plus client, status, responsible and start-date-range filters.
- Added 25/50/100-row client-side pagination for high-volume browsing (500+ rows).
- Added configurable columns with user-specific persisted layout in `UserPreference.operationsTableColumns`.
- Added `GET` and `PATCH /api/operations/table-preferences` using authenticated identity and `operations.read`.
- Preserved operation detail URLs and existing domain actions; no inline mutations bypass operation services.
- Creation and draft deletion controls respect `operations.create` and `operations.delete`.
- Added `npm run operations-table:check` and the additive migration `20261107030000_add_operations_table_preferences`.


### P3.37 — Navegación agrupada por dominios

- Se reorganizó la navegación en nueve dominios temáticos definidos por un registry central.
- Se añadieron `group` y `order` a las 26 rutas existentes, sin cambiar URLs ni permisos.
- Se centralizó el filtrado por módulo contratado y permiso RBAC en `getVisibleNavigationGroups`.
- Sidebar desktop y drawer mobile reutilizan `NavigationGroups` y eliminan filtros duplicados.
- Los grupos vacíos no aparecen; Integraciones queda preparado sin entradas visibles.
- Se incorporaron secciones plegables, apertura automática del grupo activo y atributos accesibles.
- Se agregó `npm run navigation-groups:check`; no hay migración de base de datos.
- Pendientes de validación local: TypeScript, build y pruebas funcionales con diferentes roles y tenants.



### P3.36 - Perfil y preferencias del usuario

- Se agregó `Mi perfil` al dropdown personal de Topbar, disponible para usuarios autenticados sin permisos administrativos.
- Se creó `/dashboard/profile` con edición de nombre, apellido y avatar personal.
- Se incorporó `UserPreference` para guardar idioma, formato de fecha, zona horaria y preferencia de tema globalmente por usuario.
- Se agregaron APIs `/api/profile` y `/api/profile/avatar` con validación de sesión y modificación exclusiva del propio usuario.
- El avatar se guarda en storage privado con validación MIME/firma, límite de 2 MB y descarga autenticada.
- La modificación directa del email queda bloqueada hasta que se configure un sistema real de verificación por correo.
- Se incorporaron eventos de auditoría `USER_PROFILE_CHANGE` y `USER_AVATAR_CHANGE`.
- Se agregó la migración `20261107020000_add_user_profile` y `npm run user-profile:check`.
- Las preferencias se persisten; su aplicación visual y localización en todos los módulos se deja para evolución posterior.



### P3.35 — Company Settings

- Se agregó `/dashboard/settings/company` con lectura autorizada, edición restringida y acceso desde el menú de usuario.
- Se incorporaron campos de identidad fiscal, contacto, ubicación y zona horaria a `Company`, conservando `id` y `slug` inmutables.
- Se incorporaron `company.read` y `company.manage`, independientes de los entitlements comerciales.
- Se incorporó `CompanyHistory` para conservar cambios de nombre, razón social e identificación fiscal.
- Se agregaron eventos de auditoría `COMPANY_SETTINGS_CHANGE` y `COMPANY_BRANDING_CHANGE`.
- Se habilitó branding privado por compañía: imágenes PNG/JPG/WebP validadas y servidas mediante endpoint autenticado.
- Se incorporó `CompanyBrandingSnapshot` para congelar identidad y logo de Presupuestos, Remitos y Facturas al emitirse.
- Se integró nombre y logo al PDF de Presupuestos, Remitos y hoja operativa, con historial inmutable donde existe snapshot.
- Se evitó la modificación libre de moneda base desde Configuración de empresa.
- Se agregó migración `20261107010000_add_company_settings` y `npm run company-settings:check`.
- Se ejecutó el chequeo estático P3.35. Build, migración real y pruebas funcionales pendientes de validación local.


### P3.34 — RBAC Completeness / autorización granular

- Se completó la revisión de permisos granulares y su aplicación consistente en acciones visibles de los módulos, conservando la autorización obligatoria del backend.
- Se verificó la distinción entre permisos de consulta y de gestión, especialmente `subrentals.read` y `subrentals.manage`.
- Se corrigió la recepción de `canManage` en `SubrentalsPageClient`, de modo que la interfaz de Subalquileres muestra las acciones de creación y edición únicamente a usuarios autorizados.
- Se preserva el principio de acceso efectivo: **módulo habilitado + permiso RBAC**, con aislamiento por empresa y sin otorgar capacidades por ocultamiento o visibilidad de UI.
- Se validaron `npx tsc --noEmit`, `npm run rbac-completeness:check`, `npm run rbac:check`, `npm run company-modules:check`, `npm run audit:check` y `npm run build`.
- Se completaron las pruebas funcionales de roles, acciones limitadas, bloqueos del backend, módulos por empresa y aislamiento multiempresa.

### Variantes de módulos, feature flags y providers por tenant

- Se agregó `ModuleVariant` para resolver variantes funcionales estructuradas por empresa.
- Se agregó `FeatureFlag` para capacidades puntuales, experimentales o configurables.
- Se definió una capa central de capabilities separada de `CompanyModule` y RBAC.
- Se mantuvo la separación `CompanyModule = módulo contratado` y `FeatureFlag = capacidad puntual`.
- Se agregaron scopes de feature flags `COMPANY`, `ROLE` y `USER`.
- Se definió prioridad de resolución `USER → ROLE → COMPANY → default`.
- Se incorporaron defaults seguros para variantes y flags.
- Las capacidades experimentales permanecen deshabilitadas salvo configuración explícita.
- Se agregó resolución central de variantes y flags desde `TenantContext`.
- `TenantContext` expone módulos habilitados, variantes, features y configuración efectiva.
- Se agregó `GET /api/tenant/capabilities` para diagnóstico de capacidades resueltas del tenant autenticado.
- Un feature flag no puede habilitar una funcionalidad cuyo módulo padre se encuentre deshabilitado.
- Los overrides configurados se conservan aunque el módulo se deshabilite y vuelven a ser efectivos al reactivarlo.
- Los feature flags no reemplazan RBAC ni conceden permisos por sí mismos.
- Se agregaron eventos de auditoría `PLATFORM_MODULE_VARIANT_CHANGE` y `PLATFORM_FEATURE_FLAG_CHANGE`.
- Platform Admin permite administrar Variantes y Feature Flags desde `/platform/companies/[id]`.
- Las claves de variantes y flags se validan contra catálogos centrales.
- Se agregó soporte de providers intercambiables por tenant.
- Cada módulo del catálogo deriva un slot `<module>.provider`.
- Los 25 módulos utilizan `standard` como provider default seguro.
- Se agregó un registry central y reutilizable de providers.
- La resolución de providers evita branching hardcodeado por `companyId`, slug o nombre de empresa.
- La foundation permite registrar providers específicos por módulo sin crear forks globales del producto.
- Se incorporó carga dinámica para seleccionar la implementación correspondiente al tenant.
- Clientes se convirtió en el primer módulo integrado de punta a punta con providers reales.
- Las rutas `/dashboard/clients`, `/api/clients` y `/api/clients/[id]` permanecen estables mientras delegan en el provider seleccionado.
- El provider `standard` conserva el comportamiento completo existente de Clientes.
- Se agregó un template reutilizable para crear providers específicos sin copiar innecesariamente el core.
- Se agregó una foundation global de providers para Catálogo, Recursos, Empleados, Transportistas, Proveedores, Compras, Gastos, Cuentas por pagar, Cobros, Facturación, Cuenta corriente, Monedas, Rentabilidad, Reporting, Packs, Inventario, Pricing, Subalquileres, Logística, Remitos, Devoluciones, Agenda, Presupuestos y Operaciones.
- La foundation global define selección y fallback; la delegación funcional completa puede incorporarse módulo por módulo cuando exista una necesidad real.
- Se agregó `npm run module-providers:check`.
- Se agregó `npm run module-providers-global:check`.
- Se corrigieron los smoke tests de providers para validar el catálogo dinámico de slots en lugar de depender de strings hardcodeados.
- Se agregó una variante `demo` de Clientes para validar funcionalmente providers por tenant.
- La variante Demo reutiliza el comportamiento estándar y modifica únicamente elementos visibles de la interfaz.
- Se validó `clients.provider = demo` en un tenant mientras otro continuaba utilizando `standard`.
- Se verificó aislamiento entre tenants, mantenimiento de las mismas URLs públicas y conservación de datos.
- Se verificó que volver de `demo` a `standard` restaure la experiencia original sin pérdida de información.
- Se validaron correctamente TypeScript, `module-providers:check`, `module-providers-global:check`, `module-variants:check`, `company-modules:check`, `rbac:check`, `audit:check` y `npm run build`.
- La arquitectura queda preparada para que cualquier módulo pueda incorporar implementaciones específicas por empresa sin recurrir a `src/company-x`, condicionales dispersos ni forks completos de Yacaré.


### Entitlements / módulos por empresa

- `CompanyModule` pasa a representar entitlements efectivos por tenant.
- Se incorporó un catálogo estable de 25 module keys.
- Platform Admin y Provisioning validan las claves contra el catálogo central.
- Se agregó `CompanyModule.configVersion` para versionar settings simples por módulo.
- Se mantiene `CompanyModule.config` únicamente para configuración liviana; los datos de dominio complejos continúan utilizando modelos propios.
- Se incorporaron los guards centrales `requireModule(...)` y `assertModule(...)`.
- La autorización efectiva combina módulo habilitado + permiso RBAC.
- Un usuario no puede acceder a un módulo deshabilitado aunque su rol conserve permisos asociados al dominio.
- `TenantContext` expone permisos efectivos considerando los módulos habilitados.
- La navegación desktop y mobile se filtra por módulo + permiso.
- La búsqueda global respeta los módulos habilitados.
- Los módulos que comparten permisos utilizan un `moduleKey` explícito para conservar fronteras independientes.
- Se aplicó enforcement específico a dominios como Pricing, Agenda, Logística, Remitos, Devoluciones y Subalquileres.
- Las APIs de módulos deshabilitados responden con acceso denegado en backend.
- Deshabilitar un módulo no elimina ni modifica sus datos.
- Reactivar un módulo restaura el acceso a la funcionalidad y a los datos existentes.
- Se agregó backfill para mantener habilitados los módulos existentes en tenants legacy.
- Las empresas provisionadas conservan únicamente los módulos contratados durante el alta.
- Se mejoró `/platform` con búsqueda y filtros por tenant.
- Se agregaron filtros por estado, plan, modo de tenant y health.
- Se agregó visualización de módulos activos por empresa.
- Se incorporó la pantalla `/platform/companies/[id]`.
- La administración por tenant se organiza en Resumen, Módulos, Suscripción, Infraestructura y Auditoría.
- La pestaña Módulos incorpora búsqueda, filtros por estado y grupo funcional, nombres legibles y keys técnicas.
- La habilitación/deshabilitación se realiza mediante switches con confirmación.
- La interfaz informa explícitamente que deshabilitar un módulo no elimina datos.
- Los cambios de módulos continúan auditándose desde el Control Plane.
- Health check e información de infraestructura quedan disponibles dentro de la ficha del tenant.
- Se agregó la migración `20261106200000_enforce_company_module_entitlements`.
- Se agregó `npm run company-modules:check`.
- Se corrigió el smoke test para validar correctamente la unicidad de `CompanyModule(companyId, key)` mediante el índice único creado por Prisma.
- Se validaron correctamente Prisma, TypeScript, `company-modules:check`, `company-provisioning:check`, `platform-admin:check`, `tenant-db:check`, `rbac:check`, `audit:check` y `npm run build`.
- Se validó manualmente la administración de módulos desde Platform Admin, el bloqueo efectivo, la conservación de datos, la reactivación y la nueva experiencia de administración por tenant.


### Provisioning controlado de empresas

- Se eliminó la creación pública e irrestricta de `Company`.
- El alta de empresas pasa a realizarse exclusivamente mediante provisioning controlado desde el Control Plane.
- `/register` deja de crear empresas y queda reservado al flujo de usuarios invitados.
- Se bloqueó el onboarding público anterior como mecanismo de creación de tenant.
- El backend rechaza intentos directos de crear empresas fuera del proceso autorizado.
- El cliente no puede utilizar un `companyId` elegido libremente como autoridad.
- Se agregó un servicio central de provisioning para crear `Company`, `TenantConnection`, `Subscription`, RBAC base, `CompanyModule` y OWNER inicial.
- El tenant inicia en estado `PROVISIONING`.
- El tenant pasa a `ACTIVE` únicamente al finalizar correctamente el proceso.
- La creación de estructuras de empresa se ejecuta de forma transaccional para evitar tenants parcialmente configurados.
- Se agregó un registro persistente de intentos de provisioning.
- Se incorporaron estados `RUNNING`, `SUCCEEDED` y `FAILED`.
- Los intentos conservan información de diagnóstico como empresa, OWNER, plan, módulos, timestamps y error.
- Se agregó idempotencia mediante `requestKey` único.
- Repetir una solicitud con el mismo `requestKey` no crea una segunda empresa.
- Cuando el OWNER ya existe, se crea su membership y rol `OWNER`.
- Cuando el OWNER no existe, se genera una `CompanyInvitation` con rol `OWNER`.
- El Platform Admin no crea ni administra contraseñas de usuarios finales.
- El provisioning permite registrar módulos iniciales mediante `CompanyModule`.
- El enforcement transversal de módulos queda reservado para la etapa de Company Modules / Entitlements.
- Se agregó historial consultable de intentos de provisioning desde el plano de control.
- Se agregó auditoría específica del proceso de provisioning.
- Se agregó `npm run company-provisioning:check`.
- Se validaron correctamente Prisma, TypeScript, `company-provisioning:check`, `platform-admin:check`, `tenant-db:check`, `rbac:check`, `audit:check` y `npm run build`.
- Se validó manualmente el flujo de registro por invitación, alta de empresa, OWNER inicial, módulos contratados, idempotencia y aislamiento entre tenants.


### Platform Admin / Control Plane

- Se agregó una capa de administración global de Yacaré separada del RBAC de cada tenant.
- Se incorporó el rol global `PLATFORM_ADMIN`.
- `PLATFORM_ADMIN` pertenece al usuario global y no reemplaza ni hereda automáticamente `OWNER`.
- Se mantiene la separación entre permisos de plataforma y permisos empresariales.
- Se agregó el panel `/platform`.
- El acceso a `/platform` se autoriza antes de resolver `TenantContext`.
- Los usuarios sin privilegios globales no pueden acceder al Control Plane aunque sean `OWNER` de una empresa.
- Se reutilizan `User`, `Company`, `TenantConnection`, `Subscription`, `CompanyModule` y `AuditLog`.
- No se creó un segundo modelo de empresas ni un RBAC paralelo para tenants.
- Se agregó listado global de empresas.
- Se agregó visualización de estado de tenant.
- Se agregó visualización de modo `SHARED_DATABASE` / `DEDICATED_DATABASE`.
- Se agregó visualización de estado de migración y salud.
- Se agregó creación de empresas desde el Control Plane.
- La creación inicializa `Company`, `TenantConnection`, `Subscription`, RBAC base y OWNER inicial.
- Cuando el email del OWNER ya existe, se crea su membership y rol `OWNER`.
- Cuando el email del OWNER no existe, se crea una `CompanyInvitation` con rol `OWNER`.
- El Platform Admin no crea ni administra contraseñas de clientes.
- Se agregó suspensión de tenants.
- Se agregó reactivación de tenants.
- Se mantiene el comportamiento fail-safe de la capa database-per-tenant.
- La reactivación queda condicionada a un estado de infraestructura/migración consistente.
- Se agregó health check desde el Control Plane.
- Se agregó administración de metadata `CompanyModule`.
- La activación/desactivación transversal de módulos en UI y backend queda reservada para la etapa de entitlements por empresa.
- Se agregaron eventos de auditoría `PLATFORM_COMPANY_CREATE`, `PLATFORM_TENANT_SUSPEND`, `PLATFORM_TENANT_REACTIVATE`, `PLATFORM_TENANT_HEALTH_CHECK`, `PLATFORM_MODULE_CHANGE` y `PLATFORM_ADMIN_BOOTSTRAP`.
- Se agregó el comando `npm run platform-admin:bootstrap -- <email>` para promover explícitamente un usuario existente al rol global `PLATFORM_ADMIN`.
- El bootstrap del primer Platform Admin queda auditado.
- El script de bootstrap no crea usuarios inexistentes.
- La impersonación queda explícitamente deshabilitada en esta etapa.
- La arquitectura queda preparada para una futura impersonación temporal, visible, con motivo y auditoría.
- Se agregó la migración correspondiente al Platform Admin.
- Se agregó `npm run platform-admin:check`.
- Se validaron correctamente Prisma, TypeScript, `platform-admin:check`, `tenant-db:check`, `rbac:check`, `audit:check` y `npm run build`.
- Se validó manualmente el flujo completo de acceso global, alta de empresas, OWNER inicial, suspensión, reactivación, health check y módulos por empresa.


---

## [v0.2.0] - 2026-11-06

### Release estable

- Se consolidó en una release estable todo el roadmap funcional implementado hasta P2.29.
- La release se estabilizó desde `release/v0.2.0` sin incorporar nuevas features.
- Se validó el esquema Prisma y el estado de las migraciones.
- Se regeneró Prisma Client correctamente.
- Se validó TypeScript mediante `npx tsc --noEmit`.
- Se validó el build de producción con Next.js/Turbopack.
- Se ejecutó la regresión de autenticación, tenants, database-per-tenant y RBAC.
- Se ejecutaron los smoke tests disponibles de inventario, disponibilidad, logística, maestros, comercial, administración, finanzas y reporting.
- Se corrigieron fixtures de `pricing:check` y `profitability:check` para preservar `operationalTypeSnapshot` en productos `NON_STOCK`.
- Se eliminó el warning de Turbopack generado por el acceso dinámico intencional al storage de documentos privados.
- Se validó funcionalmente el flujo de negocio mediante casos reales antes de promover la release.
- `main` pasa a representar la referencia estable del producto en `v0.2.0`.
- Los fixes de estabilización deben reintegrarse también en `develop` para mantener continuidad de desarrollo.

### Alcance consolidado

La release incluye, entre otras capacidades:

- autenticación y multiempresa;
- RBAC y roles personalizados;
- database-per-tenant foundation;
- productos consumibles, retornables y `NON_STOCK`;
- inventario físico avanzado;
- disponibilidad y concurrencia;
- subalquileres;
- pricing y listas de precios;
- logística;
- remitos y entregas;
- devoluciones;
- agenda;
- empleados;
- transportistas;
- versionado de Presupuestos;
- proveedores;
- compras y recepciones;
- gastos;
- cuentas por pagar;
- cobros y garantías;
- facturación administrativa;
- cuenta corriente;
- monedas y tipos de cambio;
- rentabilidad;
- documentos privados;
- framework de importaciones;
- reporting y exportaciones.




### Reportes

- Se agregó el módulo `Reporting`.
- Se incorporó la pantalla `/dashboard/reports`.
- Se agregó `Reportes` a la navegación principal.
- Se incorporaron los grupos `Comercial`, `Operaciones`, `Inventario`, `Finanzas` y `Rentabilidad`.
- Reporting reutiliza las fuentes reales del sistema y no crea una tabla paralela de métricas.
- El reporte Comercial se construye desde Presupuestos.
- Comercial incluye cantidad de Presupuestos, distribución por estado, importes por moneda, principales clientes y detalle.
- Los importes comerciales mantienen separación por moneda.
- El reporte de Operaciones se construye desde `Operation`.
- Operaciones permite analizar estado, tipo, logística, responsable, fechas y distribución operativa.
- El reporte de Inventario reutiliza el motor central de Stock.
- Inventario muestra stock físico, reservado, disponible, faltante, mínimo, estado y tipo operativo.
- No se implementó una segunda fórmula de inventario dentro de Reporting.
- Inventario representa el estado actual y no simula stock histórico mediante filtros de fecha.
- El reporte Financiero puede incluir Facturas, Gastos y Cuenta corriente.
- La subsección de Facturas reutiliza el módulo de Facturación administrativa.
- La subsección de Gastos reutiliza `Expense + ExpensePayment`.
- La subsección de Cuenta corriente reutiliza `AccountEntry`.
- Reporting no persiste saldos financieros redundantes.
- El reporte de Rentabilidad reutiliza directamente `buildProfitabilityReport(...)`.
- No se agregó un segundo cálculo de rentabilidad.
- Se extendió Rentabilidad para aceptar filtros opcionales de período.
- Se incorporaron filtros `Desde` y `Hasta`.
- Los filtros de período aplican sobre Comercial, Operaciones, Finanzas y Rentabilidad.
- Se agregó exportación CSV.
- Se agregó exportación Excel.
- Se agregó exportación PDF.
- Las exportaciones Excel pueden generar múltiples hojas según las secciones del reporte.
- Finanzas puede exportar hojas separadas para Facturas, Gastos y Cuenta corriente.
- Rentabilidad puede exportar hojas separadas para Operaciones, Clientes, Productos y Períodos.
- Las exportaciones PDF incluyen empresa, reporte, período y secciones autorizadas.
- Los PDFs de Reporting no se publican mediante URLs permanentes.
- Se incorporó el permiso RBAC `reporting.read`.
- `reporting.read` habilita el módulo pero no reemplaza los permisos del dominio fuente.
- Comercial requiere además `quotes.read`.
- Operaciones requiere además `operations.read`.
- Inventario requiere además `inventory.read`.
- Rentabilidad requiere además `profitability.read`.
- Finanzas autoriza individualmente `invoices.read`, `expenses.read` y `current_accounts.read`.
- Cada endpoint de exportación vuelve a validar tenant y permisos.
- La regla de autorización queda alineada como `lo que el usuario puede ver = lo que puede exportar`.
- Todas las consultas permanecen limitadas al tenant activo.
- No se agregó una entidad `Report` ni una segunda fuente de verdad.
- Se agregó la migración `20261029130000_add_reporting_permission`.
- Se agregó `npm run reporting:check`.
- El smoke test valida 23 assertions sobre grupos, permisos, tenant, exportaciones y reutilización de servicios existentes.
- Se ejecutaron regresiones con `profitability:check`, `current-accounts:check`, `expenses:check` e `invoicing:check`.
- Se validaron correctamente `npx prisma migrate dev`, `npx prisma generate`, `npx tsc --noEmit`, los checks relacionados y `npm run build`.
- El módulo queda preparado para dashboards ejecutivos, KPIs, comparaciones entre períodos, reportes programados y futuras vistas analíticas.



### Framework de importaciones

- Se agregó el módulo `Import framework`.
- Se generalizó el flujo de importación masiva mediante un pipeline común.
- El pipeline estándar queda definido como `UPLOAD → PARSE → VALIDATE → PREVIEW → CONFIRM → PROCESS → RESULT`.
- Se centralizó el parseo compartido de archivos Excel y CSV.
- Se centralizó la normalización de encabezados, strings, números y booleanos.
- Se centralizó la detección de aliases de columnas.
- Se agregó un registro central de tipos de importación.
- Se agregó un modelo de adapters por módulo.
- Cada adapter mantiene sus propias reglas de negocio, validaciones, preview, procesamiento y permiso.
- El framework no incorpora reglas específicas de Catálogo o Recursos dentro de su núcleo.
- Se migró Catálogo para utilizar el framework compartido.
- Catálogo conserva su regla de creación/actualización por SKU.
- Se migró Recursos para utilizar el framework compartido.
- Recursos conserva su regla de coincidencia por nombre dentro de la empresa.
- Se agregaron endpoints genéricos `POST /api/imports/[type]/preview` y `POST /api/imports/[type]/confirm`.
- Catálogo utiliza los endpoints genéricos del framework.
- Recursos utiliza los endpoints genéricos del framework.
- Las rutas históricas de importación de Catálogo y Recursos se mantienen como wrappers de compatibilidad.
- Se preserva el comportamiento visible de las pantallas existentes de importación.
- Se mantienen los permisos `catalog.import` y `resources.import`.
- No se agregó un permiso genérico que permita evitar la autorización específica del módulo.
- Se registraron como destinos futuros `CLIENTS`, `SUPPLIERS`, `EMPLOYEES`, `STOCK` y `PRICING`.
- Los destinos futuros permanecen deshabilitados hasta contar con un adapter completo.
- No se creó una entidad `ImportJob` ni una tabla paralela de importaciones.
- Los datos procesados continúan escribiéndose directamente en sus modelos de negocio reales.
- El framework queda preparado para incorporar posteriormente historial persistente de jobs sin modificar el contrato de adapters.
- Se agregó `npm run import-framework:check`.
- El smoke test valida 25 assertions sobre pipeline, registry, adapters, parser, endpoints e integración con Catálogo y Recursos.
- Se validaron correctamente `npx prisma generate`, `npx tsc --noEmit`, `npm run import-framework:check` y `npm run build`.
- El módulo queda preparado para extender importaciones a Clientes, Proveedores, Empleados, Stock y Tarifas sin duplicar infraestructura.



### Documentos privados

- Se agregó el módulo `Private document storage`.
- Se incorporó la entidad `Document` como metadata central para archivos privados.
- Se incorporó `DocumentEntityType`.
- La primera integración soporta documentos asociados a `EMPLOYEE` y `EXPENSE`.
- Cada documento conserva `companyId`, `entityType`, `entityId`, `storageKey`, `originalName`, `mimeType`, `size`, `uploadedBy` y fecha de creación.
- Los binarios no se almacenan dentro de PostgreSQL.
- Los archivos dejan de depender de URLs públicas permanentes como mecanismo normal de acceso.
- La autorización de descarga sigue `Session → Tenant → Permission → Entity → Document`.
- Se valida el tenant antes de resolver el archivo.
- Se valida también el permiso propio de la entidad asociada.
- `documents.read` no permite consultar documentos de una entidad cuyo permiso de lectura no posee el usuario.
- `documents.manage` se combina con el permiso de modificación de la entidad correspondiente.
- La descarga utiliza un endpoint autenticado y no una ruta estática pública.
- La descarga valida `entityType` y `entityId` además del `documentId`.
- Los archivos no se almacenan dentro de `/public`.
- Se agregó soporte para `PRIVATE_DOCUMENT_STORAGE_PATH`.
- El backend rechaza configuraciones que apunten el storage privado dentro de `/public`.
- Los `storageKey` son opacos y no dependen directamente del nombre original del archivo.
- Se agregaron headers `private, no-store` y `nosniff` para la entrega de documentos.
- Se integraron documentos privados en Empleados.
- Las nuevas cargas de documentación de legajos utilizan `Document`.
- Se conserva `EmployeeDocument` para compatibilidad histórica.
- Las URLs legacy de `EmployeeDocument` no se convierten artificialmente en archivos privados si el binario original no está bajo control de Yacaré.
- Se integraron documentos privados en Gastos.
- Los nuevos comprobantes de Gastos utilizan `Document`.
- Se conserva `Expense.receiptUrl` temporalmente para compatibilidad histórica.
- La UI nueva deja de utilizar URLs externas como mecanismo principal para comprobantes.
- Se incorporó un límite inicial de 10 MB por archivo.
- Se agregaron restricciones iniciales sobre tipos de archivo potencialmente peligrosos.
- Cada documento conserva el usuario que realizó la carga mediante `uploadedBy`.
- La eliminación gestiona tanto metadata como archivo físico privado bajo autorización.
- Se incorporaron permisos RBAC `documents.read` y `documents.manage`.
- No se agregó una biblioteca documental global en esta etapa; los archivos se administran desde el contexto de Empleados y Gastos.
- Se agregó la migración `20261029120000_add_private_documents`.
- Se agregó `npm run private-documents:check`.
- El smoke test valida Document, tenant, entidad, storage key, metadata, usuario de carga y permisos.
- Se ejecutaron regresiones con `employees:check` y `expenses:check`.
- Se validaron correctamente `npx prisma migrate dev`, `npx prisma generate`, `npx tsc --noEmit`, los checks relacionados y `npm run build`.
- El módulo queda preparado para incorporar almacenamiento privado en Facturas, Proveedores, Operaciones, Compras y otras entidades sin cambiar el modelo central de autorización.



### Rentabilidad

- Se agregó el módulo `Profitability`.
- Se incorporó el cálculo de rentabilidad por Operación.
- La fórmula considera `Ingresos - Costo snapshot - Personal - Subalquiler - Logística - Gastos directos = Resultado`.
- Los ingresos se obtienen desde Facturas vinculadas a la Operación en estados `ISSUED`, `PARTIALLY_PAID` y `PAID`.
- Los Cobros no se utilizan como fuente de ingresos de rentabilidad para evitar mezclar margen con timing de caja.
- Las Facturas `DRAFT` y `CANCELLED` quedan excluidas.
- La rentabilidad se expresa en la moneda base de la empresa.
- Las Facturas en moneda extranjera utilizan `exchangeRateSnapshot` histórico.
- Las Operaciones con documentos que requieren cotización pero no poseen snapshot confiable se marcan como valuación incompleta.
- Las valuaciones incompletas se excluyen de consolidados que requieren importes comparables.
- El costo snapshot se obtiene desde `OperationItem.unitCost`.
- Los cambios posteriores en costos maestros no reescriben la rentabilidad histórica.
- El costo de Personal se deriva de `OperationItem` de tipo `RESOURCE` vinculados a `Employee`.
- El costo de Personal utiliza `OperationItem.unitCost` y no `Employee.cost` actual.
- Los recursos contabilizados como Personal se excluyen del costo snapshot general para evitar doble conteo.
- `Operation.responsibleEmployeeId` no genera costo automáticamente al no contener horas, jornadas o tarifa imputable.
- Los Subalquileres `CONFIRMED` y `COMPLETED` vinculados a una Operación aportan `Subrental.totalCost`.
- Se incorporó `ExpenseProfitabilityType` con `DIRECT`, `LOGISTICS` y `EXCLUDED`.
- Los Gastos `DIRECT` vinculados a una Operación se consideran Gastos directos.
- Los Gastos `LOGISTICS` vinculados a una Operación se consideran costo de Logística.
- Los Gastos `EXCLUDED` no impactan la rentabilidad.
- No se infiere Logística por nombres de categorías, proveedores o descripciones.
- `RecurringExpense` incorpora `profitabilityType` y las ocurrencias generadas heredan la clasificación.
- Los Gastos en moneda extranjera utilizan su snapshot histórico de cotización.
- El resultado se calcula como ingreso menos costo total.
- El margen porcentual se calcula como resultado dividido ingresos cuando existe ingreso mayor a cero.
- Se consideran Operaciones `PLANNED`, `IN_PREPARATION`, `IN_PROGRESS` y `COMPLETED`.
- Se excluyen Operaciones `DRAFT` y `CANCELLED`.
- Se agregó reporte de margen por Operación.
- Se agregó reporte consolidado por Cliente.
- Se agregó reporte por Período.
- Se agregó reporte de margen directo por Producto.
- El ingreso por Producto se distribuye según el peso comercial de los ítems del Presupuesto cuando no existe vínculo estructurado directo entre InvoiceItem y CatalogItem.
- No se distribuyen automáticamente Personal, Subalquiler, Logística ni Gastos directos entre Productos sin una política formal de prorrateo.
- La interfaz informa explícitamente que el reporte de Producto representa margen directo.
- Se agregaron indicadores de Ingresos, Costo total, Resultado y Margen.
- Se agregó identificación de Operaciones con valuación incompleta.
- No se creó una tabla `Profitability`; los resultados se derivan dinámicamente desde las fuentes existentes.
- La rentabilidad reutiliza `Operation`, `Invoice`, `OperationItem`, `Resource`, `Employee`, `Subrental`, `Expense` y snapshots de cotización.
- Se incorporó el permiso RBAC `profitability.read`.
- Se agregó la pantalla `/dashboard/profitability`.
- Se agregó `Rentabilidad` a la navegación principal.
- Se agregó la migración `20261029110000_add_profitability`.
- Los Gastos existentes se clasifican inicialmente como `DIRECT` para evitar perder costos silenciosamente.
- Se agregó `npm run profitability:check`.
- El smoke test valida ingresos, costo snapshot, Personal, Logística, Gasto directo, Resultado, clasificación de Gastos y RBAC.
- Se ejecutaron regresiones con `expenses:check`, `currencies:check`, `invoicing:check` y `quote-versioning:check`.
- Se validaron correctamente `npx prisma migrate dev`, `npx prisma generate`, `npx tsc --noEmit`, los checks relacionados y `npm run build`.
- El módulo queda preparado para reporting avanzado, asignación horaria de Personal, costos logísticos estructurados y políticas futuras de prorrateo.



### Monedas y tipos de cambio

- Se agregó el módulo `Currencies and exchange rates`.
- Se incorporó la entidad `Currency`.
- Se incorporó la entidad `ExchangeRate`.
- Se agregaron `ARS` y `USD` como monedas iniciales por empresa.
- `ARS` se define como moneda base inicial.
- Se definió la convención `rate = cantidad de ARS por 1 unidad de moneda extranjera`.
- Las cotizaciones se almacenan históricamente por fecha.
- La resolución utiliza la última cotización disponible con `rateDate <= fecha del documento`.
- Se evita modificar documentos históricos cuando cambia una cotización posterior.
- Se incorporaron `exchangeRateSnapshot`, `exchangeRateDateSnapshot` y `baseCurrencySnapshot` en `Quote`.
- Se incorporaron snapshots equivalentes en `Expense`.
- Se incorporaron snapshots equivalentes en `Invoice`.
- Los Presupuestos pueden seleccionar monedas activas al crearse.
- Se valida compatibilidad entre `Quote.currency` y `PriceList.currency`.
- La moneda de un Presupuesto existente se conserva para preservar la negociación original.
- `QuoteVersion` conserva el contexto monetario y de cotización histórica.
- La duplicación de Presupuestos preserva snapshots monetarios.
- Los Gastos resuelven la cotización según `Expense.issueDate`.
- Cambiar fecha o moneda de un Gasto vuelve a resolver el snapshot.
- Modificar campos no monetarios no reescribe innecesariamente la cotización histórica.
- Los Gastos recurrentes no congelan una tasa futura en la plantilla.
- Cada ocurrencia de `RecurringExpense` obtiene la cotización correspondiente a su propia fecha.
- Las Facturas consolidan su cotización definitiva al pasar a `ISSUED`.
- Una Factura `DRAFT` no congela anticipadamente la tasa definitiva de emisión.
- El backfill de documentos históricos en ARS utiliza cotización `1`.
- Los documentos históricos USD sin cotización confiable conservan `exchangeRateSnapshot = null`.
- No se utiliza la cotización actual para inventar información histórica faltante.
- Los registros legacy USD sin snapshot continúan permitiendo cambios no monetarios cuando corresponde.
- Cobros y Cuenta corriente continúan conservando sus monedas originales.
- Los saldos de Cuenta corriente permanecen separados por moneda.
- Cuentas por pagar mantiene indicadores separados por moneda.
- Se corrigieron los indicadores de Gastos para no sumar ARS y USD dentro de una misma métrica.
- Se incorporaron permisos RBAC `currencies.read` y `currencies.manage`.
- Se agregaron eventos de auditoría `CURRENCY_CHANGE` y `EXCHANGE_RATE_CHANGE`.
- Se agregó la pantalla `/dashboard/currencies`.
- Se agregó `Monedas` a la navegación principal.
- La interfaz permite gestionar monedas, estado, moneda base, cotizaciones, fechas, fuentes, notas e histórico.
- Se agregó la migración `20261029100000_add_currencies_exchange_rates`.
- Se agregó `npm run currencies:check`.
- El smoke test valida Currency, ExchangeRate, ARS, USD, moneda base, snapshots, RBAC e aislamiento multiempresa.
- Se ejecutaron regresiones con `pricing:check`, `quote-versioning:check`, `expenses:check`, `invoicing:check`, `current-accounts:check` y `payments:check`.
- Se validaron correctamente `npx prisma migrate dev`, `npx prisma generate`, `npx tsc --noEmit`, todos los checks financieros relacionados y `npm run build`.
- El módulo queda preparado para Rentabilidad, valuación histórica y reportes financieros multi-moneda.



### Cuenta corriente

- Se agregó el módulo `Current account ledger`.
- Se incorporó la entidad `AccountEntry` como ledger auditable por Cliente.
- Se incorporó `AccountEntryType` con `INVOICE`, `PAYMENT`, `CREDIT`, `DEBIT`, `ADJUSTMENT` y `GUARANTEE`.
- El saldo deja de depender de un campo persistido tipo `client.balance`.
- El saldo comercial se deriva desde la suma de movimientos con `affectsBalance = true`.
- Se definió la convención `INVOICE` y `DEBIT` como movimientos positivos.
- Se definió `PAYMENT` y `CREDIT` como movimientos negativos.
- `ADJUSTMENT` conserva el signo explícito del importe.
- `GUARANTEE` se registra como movimiento informativo con `affectsBalance = false`.
- Se mantuvo la separación financiera entre `Payment` y `Guarantee`.
- Emitir una Factura crea automáticamente un movimiento `INVOICE`.
- Cancelar una Factura genera un movimiento compensatorio en lugar de eliminar el movimiento original.
- Registrar un `Payment` genera automáticamente un movimiento `PAYMENT`.
- Anular un `Payment` genera una reversión mediante movimiento compensatorio.
- Los eventos relevantes de Garantías generan movimientos `GUARANTEE` sin afectar saldo.
- Los movimientos automáticos se integran dentro de las transacciones de Facturación y Cobros para evitar estados parciales.
- Se incorporó `sourceKey` idempotente para impedir duplicación de movimientos ante retries.
- Se agregaron claves de origen para emisión/cancelación de Facturas, alta/anulación de Cobros y lifecycle de Garantías.
- Se agregó backfill de Facturas, Cobros y Garantías existentes durante la migración.
- El backfill conserva idempotencia y evita que el ledger comience vacío.
- Se agregaron movimientos manuales `CREDIT`, `DEBIT` y `ADJUSTMENT`.
- Se bloqueó la creación manual de `INVOICE`, `PAYMENT` y `GUARANTEE`.
- Los movimientos manuales conservan motivo, fecha, moneda, Cliente y usuario creador.
- Se agregó soporte multi-moneda sin sumar monedas distintas dentro de un único saldo.
- Se incorporaron permisos RBAC `current_accounts.read` y `current_accounts.adjust`.
- Se agregó auditoría de ajustes manuales mediante `ACCOUNT_ENTRY_ADJUSTMENT`.
- La eliminación segura de Clientes ahora considera también historial `AccountEntry`.
- Se agregó la pantalla `/dashboard/current-accounts`.
- Se agregó `Cuenta corriente` a la navegación principal.
- La interfaz permite consultar movimientos, saldos, filtros, saldo acumulado y registrar ajustes autorizados.
- Las Garantías se muestran explícitamente como movimientos que no impactan saldo.
- Se agregó la migración `20261029090000_add_current_account_ledger`.
- Se agregó `npm run current-accounts:check`.
- El smoke test valida Factura `+1000`, Cobro `-400`, Crédito `-100`, Débito `+50`, Ajuste `-25` y Garantía informativa, obteniendo saldo comercial `525`.
- Se ejecutaron también `npm run invoicing:check` y `npm run payments:check` como pruebas de regresión.
- Se validaron correctamente `npx prisma migrate dev`, `npx prisma generate`, `npx tsc --noEmit`, `npm run current-accounts:check`, `npm run invoicing:check`, `npm run payments:check` y `npm run build`.
- El módulo queda preparado para extender cuentas corrientes a Proveedores y para integrar posteriormente Monedas y tipos de cambio.



### Facturación administrativa

- Se agregó el módulo `Administrative invoicing`.
- Se incorporaron las entidades `Invoice` e `InvoiceItem`.
- Se incorporó `InvoiceStatus` con `DRAFT`, `ISSUED`, `PARTIALLY_PAID`, `PAID` y `CANCELLED`.
- Las Facturas pueden relacionarse con `Client`, `Quote` y `Operation`.
- Se agregó `Payment.invoiceId` para vincular cobros comerciales con Facturas.
- No se creó un segundo modelo de cobros dentro de Facturación.
- El importe pagado se deriva desde `Payment` vigentes vinculados a la Factura.
- El saldo se calcula como `Invoice.totalAmount - SUM(Payment REGISTERED)`.
- No se persiste un `paidAmount` redundante.
- Las Facturas en `DRAFT` permanecen editables.
- Al pasar a `ISSUED`, la composición queda congelada administrativamente.
- Los ítems conservan descripción, cantidad, precio unitario, total de línea y posición.
- El total de la Factura se calcula desde sus ítems.
- Se agregó numeración administrativa secuencial por empresa con formato `INV-00000001`.
- La numeración utiliza lock transaccional para evitar duplicados concurrentes.
- La numeración interna no representa numeración fiscal ARCA.
- Los estados `PARTIALLY_PAID` y `PAID` se actualizan según los cobros vigentes.
- Anular un cobro recalcula automáticamente el estado de la Factura.
- Se agregó protección contra sobrecobro.
- La registración de cobros sobre Facturas utiliza lock transaccional por Factura.
- Se bloquea la cancelación de Facturas que todavía poseen cobros `REGISTERED`.
- La cancelación requiere motivo.
- Se agregaron snapshots históricos de Cliente, Presupuesto y Operación.
- La eliminación segura de Clientes ahora considera también Facturas.
- Las Garantías permanecen separadas de Facturación y no poseen relación con `Invoice`.
- Se corrigió el módulo de Cobros separando `paymentInclude` de `guaranteeInclude`.
- Se agregó un botón `ARCA` por fila como interacción visual sin implementación fiscal detrás.
- No se incorporaron todavía CAE, punto de venta, WSFE ni emisión fiscal.
- Se incorporaron permisos RBAC `invoices.read`, `invoices.create`, `invoices.update`, `invoices.issue` e `invoices.cancel`.
- Se agregaron eventos de auditoría `INVOICE_CHANGE`, `INVOICE_ISSUE` e `INVOICE_CANCEL`.
- Se agregó la pantalla `/dashboard/invoices`.
- Se agregó `Facturación` a la navegación principal.
- Se agregó la migración `20261029080000_add_administrative_invoicing`.
- Se agregó `npm run invoicing:check`.
- El smoke test valida Invoice, InvoiceItem, estados, RBAC, relaciones comerciales, pagos parciales, pago total e integración con Payment.
- Se ejecutó también `npm run payments:check` para validar que P2.22 continúe funcionando correctamente.
- Se validaron correctamente `npx prisma migrate dev`, `npx prisma generate`, `npx tsc --noEmit`, `npm run invoicing:check`, `npm run payments:check` y `npm run build`.
- El módulo queda preparado para Cuenta corriente y para una futura épica de integración fiscal ARCA.



### Cobros, señas y garantías

- Se agregó el módulo `Payments and guarantees`.
- Se incorporó la entidad `Payment` para representar ingresos comerciales.
- Se incorporó la entidad `Guarantee` para representar valores recibidos en garantía.
- Se mantuvo una separación estricta entre cobros comerciales y garantías.
- Se incorporaron tipos de cobro `DEPOSIT`, `PARTIAL`, `FULL`, `FREIGHT` y `OTHER`.
- Se incorporaron estados de cobro `REGISTERED` y `VOIDED`.
- Los cobros registrados no se editan ni se eliminan físicamente.
- La anulación requiere motivo y preserva historial.
- Los cobros pueden relacionarse con `Client`, `Quote` y `Operation`.
- Se agregaron snapshots históricos de cliente, Presupuesto y Operación.
- Los cobros asociados a Presupuestos solo se permiten cuando el Quote se encuentra en `SENT` o `ACCEPTED`.
- Mientras no exista el módulo formal de monedas, la moneda del cobro debe coincidir con la del Presupuesto asociado.
- Se incorporaron estados de garantía `RECEIVED`, `REFUNDED`, `PARTIALLY_RETAINED` y `RETAINED`.
- Las garantías registran importe original, importe retenido, moneda, fecha, medio, referencia y resolución.
- Las garantías retenidas parcial o totalmente no se convierten automáticamente en ingresos comerciales.
- Los totales comerciales excluyen garantías.
- Se actualizó la eliminación segura de Clientes para bloquear borrado cuando existe historial de Payment o Guarantee.
- Se incorporaron permisos RBAC `payments.read`, `payments.create`, `payments.void` y `guarantees.manage`.
- Se reutilizó el evento de auditoría `PAYMENT_REGISTER`.
- Se agregaron eventos de auditoría `PAYMENT_VOID` y `GUARANTEE_CHANGE`.
- Se agregó la pantalla `/dashboard/payments`.
- La interfaz separa las vistas `Cobros` y `Garantías`.
- Se agregaron indicadores independientes para Cobros comerciales, Garantías en custodia y Garantías retenidas.
- Los indicadores mantienen separación por moneda.
- Se agregó la migración `20261029070000_add_payments_and_guarantees`.
- Se agregó `npm run payments:check`.
- Durante la validación se corrigió un detalle de tipado TypeScript en `src/modules/payments/service.ts`.
- El smoke test valida Payment, Guarantee, estados, RBAC, relaciones comerciales, retención parcial y separación entre ingresos y garantías.
- Se validaron correctamente `npx prisma migrate dev`, `npx prisma generate`, `npx tsc --noEmit`, `npm run payments:check` y `npm run build`.
- El módulo queda preparado para integrarse posteriormente con Facturación administrativa y Cuenta corriente sin rediseñar Payment ni Guarantee.



### Cuentas por pagar

- Se agregó el módulo `Accounts payable`.
- Se agregó la pantalla `/dashboard/accounts-payable`.
- Cuentas por pagar funciona como una proyección sobre `Expense + ExpensePayment`.
- No se creó una tabla `AccountsPayable`, evitando duplicar deuda, pagos o saldo.
- En esta etapa se consideran obligaciones provenientes de `Expense` con proveedor formal asociado.
- Las `PurchaseOrder` no generan deuda por sí solas.
- La vista muestra Proveedor, Documento, Fecha, Vencimiento, Importe, Pagado, Saldo y Estado.
- Se incorporaron los estados derivados `PENDING`, `PARTIAL`, `PAID`, `OVERDUE` y `CANCELLED`.
- `OVERDUE` se calcula dinámicamente por vencimiento y saldo.
- Los gastos parcialmente pagados pero vencidos se muestran como `OVERDUE`.
- El importe proviene de `Expense.amount`.
- El pagado se calcula desde `ExpensePayment`.
- El saldo se deriva como importe menos pagos acumulados.
- Registrar un `ExpensePayment` actualiza automáticamente la vista de Cuentas por pagar.
- No se agregó un segundo flujo de pagos dentro de Accounts payable.
- La registración de pagos continúa utilizando `ExpensePayment` y el permiso `expenses.pay`.
- Se agregó búsqueda por proveedor, razón social, documento y descripción.
- Se agregaron indicadores de Comprometido, Pagado, Saldo y Vencido.
- Los indicadores mantienen separación por moneda y no suman monedas distintas.
- Se incorporó el permiso RBAC `accounts_payable.read`.
- No se incorporó `accounts_payable.pay` para evitar duplicar el control financiero existente.
- Se agregó `Cuentas por pagar` a la navegación principal.
- Se agregó la migración `20261029060000_add_accounts_payable_permission`.
- Se agregó `npm run accounts-payable:check`.
- El smoke test valida permiso, campos financieros, proyección de saldo y ausencia intencional de una tabla `AccountsPayable`.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run accounts-payable:check` y `npm run build`.
- La arquitectura queda preparada para sumar futuras `SupplierInvoice` a la misma proyección sin duplicar pagos ni deuda.



### Gastos y gastos recurrentes

- Se agregó el módulo `Expense management`.
- Se incorporaron las entidades `ExpenseCategory` y `ExpenseSubcategory`.
- Se incorporó la entidad `Expense`.
- Se incorporó la entidad `RecurringExpense`.
- Se incorporó la entidad `ExpensePayment`.
- Se incorporaron los estados `PENDING`, `PARTIALLY_PAID`, `PAID` y `CANCELLED`.
- El estado `OVERDUE` se calcula dinámicamente a partir del vencimiento y saldo.
- Los gastos permiten registrar descripción, categoría, subcategoría, proveedor, Operación, comprobante, fecha, vencimiento, importe, moneda y notas.
- Se agregó soporte para comprobantes mediante metadata y URL/referencia externa.
- Los binarios de comprobantes no se almacenan dentro de PostgreSQL.
- Se agregó soporte para proveedor opcional.
- Se agregó soporte para asignación opcional a Operación.
- Se agregó soporte para pagos parciales.
- El saldo se calcula a partir del importe menos los `ExpensePayment`.
- Se bloquean pagos superiores al saldo pendiente.
- Los pagos utilizan lock transaccional por gasto para evitar sobrepagos concurrentes.
- Se agregó anulación de gastos con motivo obligatorio.
- Los gastos anulados conservan pagos y trazabilidad histórica.
- Los gastos anulados no admiten nuevos pagos.
- Se agregaron gastos recurrentes con frecuencias `WEEKLY`, `MONTHLY`, `QUARTERLY` y `YEARLY`.
- Las recurrencias almacenan `nextOccurrenceAt`.
- Se agregó generación manual de la próxima ocurrencia.
- Cada ocurrencia generada crea un `Expense` normal e independiente.
- Las recurrencias pueden activarse e inactivarse.
- Se agregó edición de recurrencias preservando gastos históricos ya generados.
- Se agregó protección sobre la fecha inicial luego de existir ocurrencias generadas.
- La eliminación segura de proveedores ahora considera Gastos y Gastos recurrentes.
- Se incorporaron permisos RBAC `expenses.read`, `expenses.create`, `expenses.update` y `expenses.pay`.
- Se separó `expenses.pay` por tratarse de una acción financiera sensible.
- Se agregaron eventos de auditoría para cambios de gastos y registración de pagos.
- Se agregó la pantalla `/dashboard/expenses`.
- Se agregó `Gastos` a la navegación principal.
- La pantalla incorpora vistas `Gastos`, `Recurrentes` y `Categorías`.
- Se agregaron indicadores de Total, Pagado, Saldo y Vencido.
- La anulación utiliza modal propio con motivo obligatorio y no `window.prompt()`.
- Se agregó la migración `20261029050000_add_expense_management`.
- Se agregó `npm run expenses:check`.
- El smoke test valida categorías, subcategorías, gastos, pagos parciales, recurrencias, RBAC e aislamiento multiempresa.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run expenses:check` y `npm run build`.
- El módulo queda preparado para construir Accounts payable como una vista derivada de Expense + ExpensePayment sin duplicar deuda.



### Compras y recepciones

- Se agregó el módulo `Purchasing`.
- Se incorporaron las entidades `PurchaseOrder` y `PurchaseOrderItem`.
- Se incorporaron las entidades `GoodsReceipt` y `GoodsReceiptItem`.
- Se incorporaron los estados de Orden `DRAFT`, `SENT`, `PARTIALLY_RECEIVED`, `RECEIVED` y `CANCELLED`.
- Se incorporaron los estados de recepción `DRAFT` y `CONFIRMED`.
- Las Órdenes de compra utilizan numeración secuencial por empresa con protección transaccional.
- Las Órdenes pueden editarse mientras permanecen en `DRAFT`.
- Al enviarse, su composición queda estable para iniciar el proceso de recepción.
- Los ítems conservan snapshots de producto, SKU, unidad, cantidad y costo unitario.
- Se agregó soporte para recepciones parciales.
- El estado de la Orden cambia automáticamente a `PARTIALLY_RECEIVED` o `RECEIVED` según las cantidades confirmadas.
- Se impide confirmar una recepción por encima del saldo pendiente.
- La confirmación utiliza lock transaccional por `PurchaseOrder` para evitar sobre-recepciones concurrentes.
- Las recepciones se crean en `DRAFT` y no afectan inventario hasta confirmarse.
- Las recepciones `CONFIRMED` son inmutables.
- Compras reutiliza el motor central de Stock mediante una función transaccional compartida.
- Los productos `CONSUMABLE` generan `StockMovement IN` al confirmarse la recepción.
- Los productos `RETURNABLE` generan `StockMovement IN` y `ReturnableInventoryMovement PURCHASE` hacia `WAREHOUSE`.
- Los productos `NON_STOCK` pueden documentarse sin generar movimiento físico.
- No se creó un ledger paralelo de inventario para Compras.
- Se integró `Supplier` como maestro formal en PurchaseOrder y GoodsReceipt.
- La eliminación segura de proveedores ahora considera historial de Compras y Recepciones.
- Se incorporaron permisos RBAC `purchasing.read`, `purchasing.create`, `purchasing.update` y `purchasing.receive`.
- Se separó `purchasing.receive` por tratarse de una acción con impacto físico de inventario.
- Se agregaron eventos de auditoría para cambios de Orden y confirmación de recepción.
- Se agregó la pantalla `/dashboard/purchasing`.
- Se agregó `Compras` a la navegación principal.
- La interfaz permite crear, editar, enviar y cancelar Órdenes, registrar recepciones parciales y confirmar recepciones.
- Se agregó la migración `20261029040000_add_purchasing`.
- Se agregó `npm run purchasing:check`.
- El smoke test valida PurchaseOrder, GoodsReceipt, recepciones parciales, StockMovement IN, RBAC e aislamiento multiempresa.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run purchasing:check` y `npm run build`.
- `SupplierInvoice / Expense`, `AccountsPayable` y `Payment` permanecen separados para módulos administrativos posteriores.



### Proveedores

- Se agregó el módulo `Supplier management`.
- Se incorporó la entidad `Supplier` como maestro único de proveedores.
- Se incorporó `SupplierContact` para administrar múltiples contactos por proveedor.
- Los proveedores permiten registrar razón social, nombre comercial, CUIT, condición fiscal, clasificación, estado, dirección y notas.
- Se agregaron datos bancarios como banco, tipo de cuenta, número de cuenta, CBU/CVU y alias.
- Se incorporaron los estados `ACTIVE` e `INACTIVE`.
- Se incorporaron condiciones fiscales `RESPONSABLE_INSCRIPTO`, `MONOTRIBUTO`, `EXENTO`, `CONSUMIDOR_FINAL` y `OTHER`.
- Se incorporaron clasificaciones `GOODS`, `SERVICES`, `RENTAL`, `LOGISTICS`, `MIXED` y `OTHER`.
- Los contactos permiten registrar nombre, rol/área, email, teléfono, contacto principal y notas.
- Se permite crear un contacto principal inicial junto con el proveedor.
- Los datos bancarios sensibles no se copian al `AuditLog`.
- Se agregó `Subrental.supplierId` como vínculo opcional hacia el maestro formal de proveedores.
- Se conserva `Subrental.providerName` como snapshot histórico.
- Los Subalquileres continúan permitiendo proveedores manuales no registrados.
- La eliminación de proveedores queda bloqueada cuando existe historial; en esos casos se prioriza `INACTIVE`.
- Se incorporaron permisos RBAC `suppliers.read`, `suppliers.create`, `suppliers.update` y `suppliers.delete`.
- OWNER y ADMIN reciben los permisos correspondientes mediante la migración.
- Se agregó la pantalla `/dashboard/suppliers`.
- Se agregó soporte para búsqueda, alta, edición, condición fiscal, clasificación, banco, dirección y contactos.
- Se agregó `Proveedores` a la navegación principal.
- El módulo queda preparado como maestro base para Compras, Gastos, Cuentas a pagar y Pagos.
- Se agregó la migración `20261029030000_add_supplier_management`.
- Se agregó `npm run suppliers:check`.
- El smoke test valida Supplier, SupplierContact, integración con Subrental, RBAC y aislamiento multiempresa.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run suppliers:check` y `npm run build`.



### Versionado y duplicación de Presupuestos

- Se agregó el módulo `Quote versioning`.
- Se incorporó la entidad `QuoteVersion`.
- Se incorporó `QuoteVersionTrigger` con `MANUAL`, `SENT` y `ACCEPTED`.
- Se agregó `Quote.frozenAt` para representar congelamiento comercial persistente.
- Las versiones almacenan un snapshot histórico completo del Presupuesto.
- El snapshot conserva cliente, grupos, ítems, cantidades, costos, precios, pricing snapshots, totales y precio final.
- `QuoteVersion` no reemplaza el modelo snapshot actual de `Quote`; funciona como historial inmutable adicional.
- Se agregó creación manual de versiones.
- Se agrega automáticamente una versión cuando un Presupuesto pasa a `SENT`.
- Se agrega automáticamente una versión cuando un Presupuesto pasa a `ACCEPTED`.
- Los Presupuestos quedan congelados al entrar por primera vez en `SENT` o `ACCEPTED`.
- El congelamiento se aplica en backend y bloquea modificaciones directas por API.
- El congelamiento es persistente aunque posteriormente el Presupuesto pase a `REJECTED` o `CANCELLED`.
- Se bloquean modificaciones de composición, cantidades, costos, precios, grupos, Packs e información comercial sobre Presupuestos congelados.
- Se agregó la acción `Duplicar presupuesto`.
- La duplicación genera un nuevo Quote independiente en `DRAFT`.
- El nuevo Quote conserva una copia profunda de grupos, ítems, cantidades, costos, precios y snapshots tarifarios.
- La duplicación no copia el historial de versiones del Presupuesto original.
- Se agregó historial de versiones dentro del constructor.
- Se agregó comparación entre una versión histórica y el estado actual del Presupuesto.
- La comparación detecta diferencias de costos, precio final, grupos, ítems, cantidades y precios.
- Se agregó protección transaccional para numeración concurrente de versiones.
- Se agregaron los endpoints `/api/quotes/[id]/versions` y `/api/quotes/[id]/duplicate`.
- Se agregó un banner de Presupuesto congelado en la interfaz.
- Las acciones de edición quedan deshabilitadas cuando `frozenAt` está definido.
- Se mantienen disponibles Vista comercial, PDF, Versiones y Duplicar sobre Presupuestos congelados.
- La migración realiza backfill de `frozenAt` para Presupuestos existentes en `SENT` o `ACCEPTED`.
- Se agregó la migración `20261029020000_add_quote_versioning`.
- Se agregó `npm run quote-versioning:check`.
- El smoke test valida versionado, congelamiento, duplicación, snapshots e aislamiento multiempresa.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run quote-versioning:check` y `npm run build`.



### Transportistas y vehículos

- Se agregó el módulo `Carrier management`.
- Se incorporó la entidad `Carrier` para representar transportistas propios o externos.
- Se incorporó la entidad `Vehicle` para representar vehículos logísticos.
- Se mantuvo la separación conceptual `Carrier = actor logístico` y `Vehicle = medio físico`.
- Se incorporaron los tipos de transportista `INTERNAL` y `EXTERNAL`.
- Se incorporaron tipos de vehículo como `CAR`, `VAN`, `TRUCK`, `MOTORCYCLE`, `TRAILER` y `OTHER`.
- Los transportistas permiten registrar nombre, razón social, CUIT, teléfono, tipo, banco, CBU/CVU, alias, datos de pago, notas y estado activo.
- Los vehículos permiten registrar nombre, patente, tipo, marca, modelo, dimensiones, capacidad, notas y estado activo.
- Un transportista puede poseer múltiples vehículos.
- También se permite un vehículo sin Carrier asociado.
- El alta de transportista permite crear opcionalmente un vehículo inicial en el mismo flujo.
- Se agregó `Operation.carrierId` y `Operation.vehicleId`.
- Se agregó `Operation.pickupCarrierId` y `Operation.pickupVehicleId` para planificación específica de retiros.
- No se creó una entidad `Pickup`; el retiro continúa derivándose de `Operation.pickupAt`.
- Se agregaron `carrierId` y `vehicleId` a `DeliveryNote`.
- Se agregaron `carrierId` y `vehicleId` a `Delivery`.
- Se conserva `carrierName` como snapshot histórico para compatibilidad documental.
- Los cambios posteriores en el maestro no modifican remitos ni entregas históricas.
- Se valida que Carrier y Vehicle pertenezcan al mismo tenant.
- Se evita combinar un vehículo asociado a un Carrier con otro transportista diferente.
- La eliminación de transportistas y vehículos queda bloqueada cuando existe historial operativo; en esos casos se prioriza desactivación.
- Se incorporaron permisos RBAC `carriers.read`, `carriers.create`, `carriers.update` y `carriers.delete`.
- OWNER y ADMIN reciben los permisos correspondientes mediante migración.
- Se agregó la pantalla `/dashboard/carriers`.
- Se reemplazaron los flujos basados en `window.prompt()` por modales consistentes con la UI de Yacaré.
- Se agregó soporte para búsqueda por nombre, razón social, CUIT y teléfono.
- Se agregó soporte para alta y edición de vehículos.
- Se agregó la migración `20261029010000_add_carrier_management`.
- Se agregó la migración `20261029013000_add_vehicle_dimensions`.
- Se agregó `npm run carriers:check`.
- El smoke test valida Carrier, Vehicle, relaciones operativas, permisos RBAC y aislamiento multiempresa.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run carriers:check` y `npm run build`.



### Empleados y legajos

- Se agregó el módulo `Employee management`.
- Se incorporó la entidad `Employee` para representar personas y legajos de RRHH.
- Se mantuvo `Resource` como concepto independiente de capacidad operativa.
- Se agregó vínculo opcional `Employee → Resource`.
- Un mismo Resource no puede vincularse simultáneamente a múltiples empleados.
- Se incorporaron los estados `ACTIVE`, `INACTIVE` y `TERMINATED`.
- Se incorporaron las formas de contratación `EMPLOYEE`, `CONTRACTOR`, `TEMPORARY` y `OTHER`.
- Los legajos permiten registrar nombre, documento, puesto, fecha de ingreso, fecha de egreso, contratación, costo, estado y notas.
- Se agregaron datos bancarios de empleado.
- Se agregó `EmployeeDocument` para registrar metadata y referencias de documentación del legajo.
- La documentación no almacena binarios dentro de la base; conserva metadata y URL/referencia para futura integración con storage privado.
- Los eventos de auditoría de empleados no copian datos bancarios ni contenido sensible de documentación.
- Se agregó `Operation.responsibleEmployeeId` como vínculo opcional hacia un empleado.
- Se conserva `Operation.responsibleName` como snapshot/fallback histórico para compatibilidad con Agenda.
- Las nuevas Operaciones pueden asociar un responsable real sin romper Operaciones históricas.
- La eliminación de empleados queda bloqueada cuando existe historial operativo relacionado; en esos casos se prioriza `INACTIVE` o `TERMINATED`.
- Se incorporaron permisos RBAC `employees.read`, `employees.create`, `employees.update` y `employees.delete`.
- OWNER y ADMIN reciben los permisos de empleados mediante la migración.
- Se agregó la pantalla `/dashboard/employees`.
- La interfaz permite búsqueda, alta, edición, estado, contratación, costo, banco, Resource opcional y documentación.
- La liquidación de sueldos queda fuera del alcance del módulo.
- Se agregó la migración `20261029000000_add_employee_management`.
- Se agregó `npm run employees:check`.
- El smoke test valida legajos, documentación, vínculo opcional con Resource, unicidad 1:1, integración con Operaciones y permisos RBAC.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run employees:check` y `npm run build`.



### Agenda operativa

- Se agregó el módulo `Operations agenda`.
- Se agregó la pantalla `/dashboard/agenda`.
- Se incorporaron vistas Día, Semana y Mes.
- Se agregó navegación temporal mediante Anterior, Hoy y Siguiente.
- La Agenda se alimenta directamente desde `Operation` y no persiste una tabla paralela de eventos.
- No se agregó una entidad `AgendaEvent`, preservando `Operation` como fuente única de verdad.
- Se incorporaron eventos derivados de Inicio operación, Entrega, Evento y Retiro.
- Para Operaciones tipo `EVENT`, `startsAt` se representa como Evento para evitar duplicados visuales.
- Se agregaron `Operation.deliveryAt` y `Operation.pickupAt` para planificación de entrega y retiro.
- La entrega planificada se mantiene separada de `Delivery.deliveredAt`, que representa la entrega realmente confirmada.
- Se agregó `Operation.responsibleName` como snapshot textual hasta incorporar el maestro formal de Empleados.
- Se agregaron filtros por estado, tipo, cliente y responsable.
- Los filtros y eventos se resuelven directamente desde Operaciones del tenant activo.
- Los nuevos campos de planificación se integraron en creación y edición de Operaciones.
- Se agregaron validaciones temporales para evitar retiros anteriores a entrega o inicio.
- La Agenda reutiliza el permiso `operations.read`.
- Se agregaron índices para `deliveryAt`, `pickupAt` y `responsibleName`.
- Se agregó la migración `20261028233000_add_operations_agenda`.
- Se agregó `npm run agenda:check`.
- El smoke test valida estructura, planificación, índices y que no exista una tabla `AgendaEvent`.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run agenda:check` y `npm run build`.



### Remitos y entregas

- Se agregó el módulo `Delivery notes and deliveries`.
- Se incorporaron los modelos `DeliveryNote`, `DeliveryNoteItem` y `Delivery`.
- Se agregaron los estados de remito `DRAFT`, `ISSUED`, `DELIVERED` y `VOIDED`.
- Los remitos se generan desde Operaciones preparadas/confirmadas sin modificar inventario al emitir o imprimir el documento.
- La numeración es secuencial por empresa con protección transaccional para evitar duplicados concurrentes.
- Se agregó soporte para impresión y exportación PDF de remitos.
- Se agregaron cantidades remitidas, entregadas, propias y externas por línea.
- Se agregó soporte para entregas parciales.
- Se separó inventario propio de unidades provenientes de subalquileres.
- Las unidades externas quedan documentadas sin incrementar ni alterar el inventario físico propio.
- Para productos `RETURNABLE`, confirmar entrega mueve inventario físico `PREPARED → DELIVERED`.
- Cuando es necesario reconciliar preparación física, se conserva trazabilidad mediante `WAREHOUSE → PREPARED → DELIVERED`.
- Para productos `CONSUMABLE`, confirmar entrega genera `StockMovement OUT`.
- El cierre de Operación descuenta únicamente el remanente todavía no entregado, evitando doble consumo de stock.
- Se agregó `carrierName` como snapshot textual hasta incorporar el maestro formal de Transportistas.
- Se registra fecha real de entrega y responsable.
- La anulación requiere motivo y solo se permite antes de una entrega confirmada.
- Un remito `DELIVERED` no puede anularse; las correcciones posteriores deben conservar trazabilidad mediante devoluciones o movimientos posteriores.
- Se bloquea la cancelación de una Operación que posea remitos activos o entregados.
- Se bloquea completar una Operación mientras exista un remito `ISSUED` pendiente.
- Se agregó la pantalla `/dashboard/delivery-notes`.
- Se agregó la migración `20261028220000_add_delivery_notes`.
- Se agregó `npm run delivery-notes:check`.
- El smoke test valida movimiento físico de retornables, estados y restricciones de cantidades.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run delivery-notes:check` y `npm run build`.



### Preparación logística

- Se agregó el módulo `Logistics preparation`.
- Se separó explícitamente `OperationStatus` de `LogisticsStatus`.
- Se incorporaron los estados logísticos `PENDING`, `IN_PREPARATION` y `PREPARED`.
- El estado logístico puede avanzar de forma independiente al estado operativo de la Operación.
- Se agregó `LogisticsPreparationItem` para registrar cantidades preparadas por producto.
- La necesidad continúa calculándose desde la composición real de la Operación, evitando duplicar `neededQuantity`.
- Se agregó cálculo automático de `Pendiente = Necesario - Preparado`.
- Se agregó soporte para preparación parcial.
- El estado logístico pasa a `PREPARED` cuando todos los productos alcanzan la cantidad necesaria.
- Se impide preparar cantidades negativas o superiores a la necesidad actual.
- La preparación queda limitada a Operaciones confirmadas y no terminales.
- Las Operaciones `COMPLETED` y `CANCELLED` no admiten cambios de preparación.
- Se agregó la pantalla `/dashboard/logistics`.
- La vista de depósito muestra Producto, Necesario, Preparado y Pendiente.
- La lectura utiliza `operations.read` y las modificaciones `operations.update`.
- Se agregaron eventos de auditoría para cambios de preparación logística.
- Se agregó la migración `20261028210000_add_logistics_preparation`.
- Se agregó `npm run logistics:check`.
- El smoke test valida preparación parcial, finalización automática y separación respecto de `OperationStatus`.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run logistics:check` y `npm run build`.



### Tarifas y listas de precios

- Se agregó el módulo `Pricing and rate lists`.
- Se incorporaron las entidades `PriceList`, `PricePeriod` y `PriceListItem`.
- Se agregó soporte para múltiples listas de precios por empresa.
- Se agregó soporte para una lista predeterminada.
- Se incorporaron períodos tarifarios para representar vigencias o temporadas dentro de una lista.
- Se incorporaron las modalidades `PER_UNIT`, `PER_DAY`, `PER_PERSON`, `PER_SERVICE` y `FIXED`.
- Se agregó resolución de tarifa por fecha de tarifación.
- La prioridad de resolución es tarifa específica del período, tarifa base de la lista y precio maestro como fallback.
- Se integraron tarifas para productos, servicios y recursos.
- Los Packs continúan representando composición reutilizable y las Listas de precios representan la política tarifaria.
- El mismo Pack puede reutilizarse con diferentes listas y períodos sin duplicar su composición.
- Los Presupuestos pueden seleccionar Lista de precios y fecha de tarifación.
- Los nuevos ítems de Presupuesto resuelven la tarifa vigente al momento de incorporarse.
- Se agregaron snapshots de modalidad, multiplicador, lista y período junto con el precio aplicado.
- Los cambios posteriores de tarifas, listas o períodos no modifican Presupuestos existentes.
- Se agregó soporte para cálculo `cantidad × precio × días` en modalidades temporales.
- La incorporación de ítems mediante Packs utiliza el mismo motor tarifario que la incorporación directa.
- Se agregó la pantalla `/dashboard/pricing` para administrar listas, períodos, tarifas y modalidades.
- Se agregó la migración `20261028200000_add_pricing_rate_lists`.
- Se agregó `npm run pricing:check`.
- El smoke test valida estructura, resolución por período, fórmulas y preservación de snapshots luego de modificar una tarifa.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run pricing:check` y `npm run build`.



### Subalquileres

- Se agregó la entidad `Subrental` para incorporar capacidad temporal alquilada a terceros.
- Cada subalquiler registra producto, proveedor como snapshot textual (`providerName`), cantidad, intervalo, costo total, estado, Operación opcional y notas.
- Se incorporaron los estados `DRAFT`, `CONFIRMED`, `CANCELLED` y `COMPLETED`.
- Solo los subalquileres `CONFIRMED` aportan capacidad temporal al motor de disponibilidad.
- La capacidad subalquilada no modifica el stock físico propio.
- Los subalquileres se consideran únicamente cuando su intervalo se superpone con el intervalo de la Operación.
- Los subalquileres asociados a una Operación específica aportan capacidad exclusivamente a esa Operación.
- Los subalquileres sin Operación asociada funcionan como capacidad temporal compartida durante su intervalo.
- Se reutiliza el mismo `pg_advisory_xact_lock` por empresa y producto para serializar cambios de capacidad externa frente a confirmaciones concurrentes.
- Se validan cantidad positiva, costo no negativo, intervalos válidos, aislamiento por tenant y productos exclusivamente `RETURNABLE`.
- Los borradores pueden editarse o eliminarse; los registros confirmados siguen un lifecycle controlado.
- Se agregó la pantalla `/dashboard/subrentals` con listado, búsqueda, filtros, creación, edición, confirmación, cancelación y finalización.
- Se actualizó la vista de disponibilidad de Operaciones para distinguir stock físico, capacidad subalquilada, reservas y disponibilidad final.
- Se agregó la migración `20261028190000_add_subrentals`.
- Se agregó `npm run subrentals:check`.
- El smoke test valida el caso `80` unidades propias + `40` subalquiladas = `120` disponibles.
- También valida que un `DRAFT` no sume capacidad y que la capacidad asociada a una Operación no aumente la disponibilidad de otra.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run subrentals:check` y `npm run build`.


### Disponibilidad avanzada y concurrencia

- Se extendió el motor existente de disponibilidad sin reemplazar la lógica actual de Operaciones, Stock y reservas.
- Se agregaron intervalos `startsAt` y `endsAt` a `ProductReservation` para modelar reservas temporales de productos retornables.
- Las reservas retornables pasan a competir únicamente cuando sus intervalos se superponen.
- Los intervalos no solapados pueden reutilizar la misma capacidad física.
- La disponibilidad de retornables distingue capacidad física libre de unidades preparadas, entregadas, retornadas pendientes de reingreso, dañadas, en reparación, perdidas o dadas de baja.
- El componente `subrentalAvailable` quedó integrado con subalquileres confirmados para sumar capacidad temporal sobre el mismo motor de disponibilidad.
- La confirmación deja de permitir sobrerreserva cuando la capacidad requerida supera la disponibilidad real.
- La validación de capacidad se ejecuta nuevamente en backend dentro de la misma transacción que crea o sincroniza reservas.
- Se agregó protección contra race conditions mediante `pg_advisory_xact_lock`, utilizando una clave por empresa y producto/recurso.
- Dos transacciones concurrentes ya no pueden confirmar reservas utilizando simultáneamente la misma capacidad previa.
- Se agregó un índice compuesto sobre empresa, producto, estado e intervalo para acelerar la evaluación de reservas solapadas.
- Se agregó la migración `20261028150000_add_advanced_availability`.
- Se agregó la migración correctiva `20261028175803_align_advanced_availability_schema` para alinear Prisma y PostgreSQL.
- Se agregó `npm run advanced-availability:check`.
- El smoke test abre conexiones PostgreSQL concurrentes reales y valida que dos reservas de `80` sobre una capacidad de `100` no puedan terminar reservando `160`.
- El mismo test valida que una reserva equivalente en un intervalo no solapado sí pueda reutilizar la capacidad.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate`, `npx tsc --noEmit`, `npm run advanced-availability:check` y `npm run build`.

### Inventario físico avanzado para retornables

- Se implementó `Returnable inventory lifecycle` para representar físicamente el ciclo de los productos `RETURNABLE`.
- Se separó explícitamente la reserva comercial del movimiento físico: reservar una unidad afecta disponibilidad, pero no significa que haya salido del depósito.
- Se incorporaron estados/conceptos físicos para representar unidades en depósito, reservadas, preparadas, entregadas, devueltas, dañadas, en reparación, perdidas y dadas de baja.
- Se incorporaron movimientos físicos auditables:
  - `INITIAL`;
  - `PURCHASE`;
  - `ADJUSTMENT`;
  - `DELIVERY`;
  - `RETURN`;
  - `DAMAGED_RETURN`;
  - `LOSS`;
  - `REPAIR`;
  - `WRITE_OFF`.
- Se agregaron balances físicos específicos para inventario retornable.
- Se agregó historial de movimientos físicos independiente del ledger de stock consumible.
- Los balances y movimientos quedan aislados por tenant.
- Los registros físicos solo pueden vincularse a productos con comportamiento operativo `RETURNABLE`.
- Se impide que los balances físicos queden en valores negativos.
- Se agregó la migración `20261028130000_add_returnable_inventory_lifecycle`.
- Se agregó el script `npm run returnable-inventory:check` para validar estructura, estados, movimientos, integridad multiempresa y reglas de balance.
- El smoke test transaccional crea datos temporales y realiza rollback al finalizar.
- Se validaron correctamente `npx prisma migrate status`, `npx prisma generate` y `npm run returnable-inventory:check`.

### Productos consumibles y retornables

- Se agregó una dimensión operativa independiente de `PRODUCT` / `SERVICE`.
- Se incorporaron `CONSUMABLE`, `RETURNABLE` y `NON_STOCK`.
- Los productos existentes con stock se migran a `CONSUMABLE`.
- Los productos existentes sin stock se migran a `NON_STOCK`.
- Catálogo permite crear, editar, visualizar y filtrar por comportamiento operativo.
- Stock distingue consumibles y retornables.
- `NON_STOCK` no participa del inventario físico.
- `CONSUMABLE` mantiene `RESERVED → CONSUMED → StockMovement OUT`.
- `RETURNABLE` no genera un `StockMovement OUT` definitivo como un consumible; su salida y retorno físicos quedan representados por el lifecycle específico de inventario retornable.
- Se agregaron `QuoteItem.operationalTypeSnapshot` y `OperationItem.operationalTypeSnapshot`.
- Se mantiene el significado histórico de Presupuestos y Operaciones aunque cambie el maestro.
- La importación de Catálogo incorpora `Comportamiento Operativo`.
- Se mantiene compatibilidad con archivos legacy sin la nueva columna.
- Se agregó la migración `20261028013000_add_returnable_products`.
- Se validaron migración, Prisma Client, TypeScript y `npm run returnable:check`.


### Fundación database-per-tenant

- Se agregó `TenantConnection` como registro central de infraestructura por empresa.
- Se agregaron los modelos `Subscription` y `CompanyModule`.
- Se incorporó soporte para modos `SHARED_DATABASE` y `DEDICATED_DATABASE`.
- Se agregaron estados de tenant como `ACTIVE`, `PROVISIONING`, `MIGRATION_REQUIRED`, `SUSPENDED`, `ARCHIVED` y `ERROR`.
- Se agregó la abstracción `getTenantDb(context)` para resolver la base de negocio sin exponer URLs concretas a los módulos.
- Se agregó `getActiveTenant()` como integración entre `TenantContext` y la capa de datos tenant.
- Se separó conceptualmente el control plane de la base de negocio.
- Los tenants existentes se registran inicialmente como `SHARED_DATABASE`.
- Las nuevas empresas crean automáticamente su `TenantConnection` y `Subscription`.
- Clientes se migró como primer módulo de referencia a la nueva frontera de datos.
- Se agregó comportamiento fail-safe para tenants suspendidos, archivados, con error o migración fallida.
- Una base dedicada no realiza fallback automático hacia la base compartida.

### Credenciales y conexiones

- Las URLs PostgreSQL con credenciales no se almacenan directamente en `TenantConnection`.
- Se agregó `secretRef` para resolver credenciales externamente.
- Se agregó protección para impedir guardar URLs PostgreSQL planas como referencia de secreto.
- Se agregó cache de Prisma Clients por tenant.
- Se agregó configuración de connection pooling y expiración de clientes cacheados.
- Se agregaron variables para controlar pool máximo, idle timeout, TTL y cantidad máxima de tenants cacheados.

### Lifecycle de infraestructura

- Se agregó un contrato de infraestructura para:
  - provisión;
  - migraciones;
  - backup;
  - restore;
  - rotación de credenciales;
  - archivo.
- Se agregaron estados de migración por tenant.
- Se agregó metadata para registrar health checks, backups, restores, migraciones y rotación de credenciales.
- Las operaciones de infraestructura quedan desacopladas de las requests web y preparadas para workers/tooling externos.

### Base de datos

- Se agregó la migración `20261027233000_add_database_per_tenant_foundation`.
- Se realizó backfill de `TenantConnection` para empresas existentes.
- Se realizó backfill de `Subscription` para empresas existentes.
- Los tenants actuales quedan registrados como `SHARED_DATABASE`, `ACTIVE` y con migración `CURRENT`.

### Validación database-per-tenant

- Se validó que todas las empresas existentes posean `TenantConnection`.
- Se validó que todas las empresas posean `Subscription`.
- Se validó el modo `SHARED_DATABASE` para tenants actuales.
- Se validó la resolución de Clientes mediante `getTenantDb(context)`.
- Se validó la creación, edición, activación/desactivación y eliminación de Clientes bajo la nueva frontera.
- Se validó el cambio de empresa sin mezcla de datos.
- Se validó la creación automática de registry y subscription para nuevas empresas.
- Se validó el bloqueo de acceso a tenants con estado `SUSPENDED`.
- Se ejecutaron correctamente migración Prisma, generación del cliente, TypeScript y `npm run tenant-db:check`.


### Roles y permisos (RBAC)

- Se agregaron los modelos `Role`, `Permission`, `RolePermission` y `CompanyUserRole`.
- Se mantuvieron los roles base `OWNER`, `ADMIN` y `MEMBER`.
- Se agregó soporte para roles personalizados por empresa.
- Se incorporó un catálogo de permisos granulares con formato `recurso.accion`.
- Se agregó el guard central `requirePermission(...)`.
- El guard valida sesión, `TenantContext`, membresía activa, roles y permisos.
- Las APIs y mutaciones sensibles pasan a validar permisos en backend.
- La UI oculta módulos y acciones según permisos sin reemplazar la validación del servidor.
- Se aplicaron permisos a Clientes, Catálogo, Recursos, Packs, Stock, Presupuestos, Operaciones, Usuarios, Invitaciones y búsqueda global.
- Se agregó protección contra escalada cross-company en asignaciones de roles.
- La base de datos impide asignar roles de una empresa a memberships de otra.
- Se agregó migración automática de memberships existentes hacia sus roles base equivalentes.
- Las nuevas empresas crean automáticamente sus roles y permisos base.
- Las invitaciones asignan correctamente el rol base correspondiente al aceptarse.

### Administración de roles

- Se agregó la pantalla `Roles y permisos`.
- Se reemplazó la vista inicial de tarjetas por una matriz de permisos tipo planilla.
- Los grupos de permisos pueden expandirse y contraerse individualmente.
- Se agregaron acciones `Expandir todo` y `Contraer todo`.
- Se agregó búsqueda de roles.
- Se agregó búsqueda de permisos.
- Se agregó búsqueda de usuarios por nombre o email.
- Se agregaron encabezados y primera columna sticky para facilitar la navegación.
- `OWNER` permanece inmutable y conserva todos los permisos.
- `ADMIN` y `MEMBER` pueden personalizarse por empresa.
- Los roles personalizados pueden crearse, renombrarse, editarse y eliminarse.
- Al eliminar un rol personalizado, se eliminan sus asignaciones sin afectar el rol base de los usuarios.
- El modal de roles permite buscar permisos y seleccionar o quitar permisos por grupo.
- Cada usuario mantiene un único rol base y puede acumular roles personalizados adicionales.

### Base de datos RBAC

- Se agregó la migración `20261027190000_add_rbac`.
- Se agregó backfill de roles para memberships existentes.
- Se agregaron restricciones de integridad para evitar asignaciones de roles entre empresas.

### Validación RBAC

- Se validó que `OWNER` conserve todos los permisos.
- Se validó que `ADMIN` y `MEMBER` puedan personalizarse sin que sus cambios se sobrescriban posteriormente.
- Se validó la creación, edición y eliminación de roles personalizados.
- Se validó la acumulación de permisos mediante múltiples roles.
- Se validó el reemplazo correcto entre roles base.
- Se validó la protección backend frente a acceso directo sin permiso.
- Se validó el bloqueo de asignaciones cross-company.
- Se validaron filtros, búsqueda y comportamiento expandible de la matriz.
- Se validó manualmente el flujo completo de administración de roles y usuarios.
- Se ejecutó correctamente `npx tsc --noEmit`.


### Multiempresa y membresías

- Se reemplazó la selección implícita de la primera empresa disponible por una empresa activa persistida y validada desde servidor.
- Se incorporó un `TenantContext` reutilizable para resolver usuario, empresa y membresía activa.
- Un mismo usuario puede pertenecer a múltiples empresas sin duplicar su identidad.
- Se agregó selector de empresa para usuarios con múltiples membresías activas.
- Se agregó `CompanyInvitation` para incorporación segura de usuarios a empresas existentes.
- Las invitaciones utilizan tokens aleatorios seguros almacenados como hash, con expiración, uso único y revocación.
- Se agregó aceptación de invitaciones para usuarios nuevos y existentes.
- Los usuarios existentes reciben una nueva membresía sin crear un segundo `User`.
- Se agregó administración de miembros e invitaciones desde la empresa.
- Se agregó activación y desactivación de membresías.
- Se agregó protección para impedir desactivar al último `OWNER` activo de una empresa.
- Se agregó persistencia de `User.activeCompanyId`.
- Se agregó `CompanyUser.lastAccessedAt`.
- Se impide que un usuario elija arbitrariamente una empresa existente durante el registro.
- La creación de una nueva empresa continúa siendo un flujo controlado que crea el `OWNER` inicial.
- La entrega real de emails de invitación queda diferida; el flujo puede completarse mediante enlace de invitación.

### Base de datos

- Se agregó la migración `20261027160000_add_tenant_membership`.
- Se agregó el modelo `CompanyInvitation`.
- Se agregaron campos para empresa activa y último acceso de membresía.

### Validación multiempresa

- Se validó la conexión PostgreSQL y la existencia de la estructura de invitaciones.
- Se validó que un usuario pueda pertenecer a múltiples empresas.
- Se validó la persistencia de empresa activa.
- Se validó la protección contra membresías duplicadas.
- Se validó el flujo de invitaciones con datos temporales y rollback.
- Se validó el cambio de empresa y el aislamiento de datos entre tenants.
- Se validó la aceptación de invitaciones para usuarios nuevos y existentes.
- Se validó la activación y desactivación de membresías.
- Se validó la protección del último `OWNER`.
- Se ejecutaron correctamente `npx prisma migrate dev`, `npx prisma generate`, `npx tsc --noEmit` y `npm run tenant:check`.


### Corregido

- Se estabilizó el flujo de autenticación con Better Auth.
- Se corrigió la validación de origen para permitir únicamente orígenes de desarrollo explícitamente autorizados.
- Se normaliza el email antes de ejecutar el inicio de sesión.
- Se verificó el funcionamiento de login, registro, logout, recuperación de sesión y rutas protegidas.
- Se preservan las protecciones CSRF de Better Auth sin habilitar orígenes dinámicos o inseguros.

### Agregado

- Variable `BETTER_AUTH_TRUSTED_ORIGINS` para configurar explícitamente los orígenes permitidos.
- Archivo `.env.example` actualizado con la configuración esperada de autenticación.
- Script de diagnóstico `auth:check` para validar:
  - variables requeridas;
  - conexión PostgreSQL;
  - tablas de Better Auth;
  - cuentas con credenciales;
  - hashes de contraseña;
  - sesiones;
  - compatibilidad básica del esquema de autenticación.

### Validación

Se validaron correctamente:

- login con usuario existente;
- registro;
- logout;
- recuperación de sesión al refrescar;
- acceso a rutas protegidas;
- redirects de `/`, `/login`, `/register` y `/dashboard`;
- acceso desde los orígenes de desarrollo configurados.

---

## [v0.1.0] - First pilot-ready MVP

### Agregado

- Dashboard conectado a datos reales.
- Indicadores reales de presupuestado del mes, productos activos, clientes activos y operaciones activas.
- Evolución de presupuestos de los últimos 30 días.
- Distribución de estados de stock.
- Listado de últimos Presupuestos y próximas Operaciones.
- Alertas de stock con navegación a filtros específicos.
- Buscador global de Yacaré con atajo `Ctrl + K`.
- Navegación mobile mediante drawer lateral.
- Acceso mobile al buscador global.
- Menú de usuario en Topbar.
- Reglas de eliminación segura para entidades principales.
- Eliminación de Presupuestos en estado `DRAFT`.
- Eliminación de Operaciones en estado `DRAFT` cuando no fueron confirmadas.
- Importación masiva de Recursos mediante Excel y CSV.
- Plantilla descargable para importación de Recursos.
- Validación, preview y detección de duplicados durante la importación de Recursos.
- Filtros por estado y tipo en Operaciones.
- Navegación desde una Operación hacia su Presupuesto de origen.
- Estados vacíos mejorados en las pantallas principales.

### Cambiado

- La versión visible del producto pasa a `v0.1.0`.
- El Dashboard deja de utilizar datos mockeados y pasa a mostrar información real.
- El logo de Yacaré navega al Dashboard.
- Clientes, Catálogo, Recursos, Packs, Stock, Presupuestos y Operaciones reciben polish visual y de UX.
- Los márgenes de Presupuestos utilizan colores semánticos.
- Las tarjetas de Stock pueden utilizarse como filtros.
- El filtro de Stock se sincroniza con la URL.
- Las Operaciones utilizan badges de estado más claros y cards navegables.
- La navegación principal se centraliza para desktop y mobile.
- El cierre de sesión pasa a estar dentro del menú de usuario.
- Se mejora el contraste de textos, inputs, selects, textareas y placeholders.
- Se eliminan visualmente los controles nativos de incremento/decremento en campos numéricos.
- Los principales modales pueden cerrarse con `Escape` o click en el backdrop.
- Los flujos de login y registro reciben mejoras visuales y de experiencia mobile.
- La ruta raíz redirige según el estado de autenticación y empresa activa.
- Se mantienen visibles las opciones de Google, Microsoft y recuperación de contraseña como base de integración futura.
- Configuración y Ayuda se retiran temporalmente de la navegación hasta contar con funcionalidades reales.

### Reglas de eliminación

- Los Clientes solo pueden eliminarse cuando no poseen Presupuestos u Operaciones asociados.
- Productos y Servicios solo pueden eliminarse cuando no tienen movimientos, reservas ni referencias históricas.
- Recursos solo pueden eliminarse cuando no tienen uso histórico ni reservas.
- Packs solo pueden eliminarse cuando no son utilizados por otras entidades.
- Presupuestos solo pueden eliminarse en estado `DRAFT`.
- Operaciones solo pueden eliminarse en estado `DRAFT` y antes de su confirmación.
- Cuando una entidad posee historial, se prioriza desactivación o conservación en lugar de borrado físico.

### Importación de Recursos

- Soporte para archivos Excel y CSV.
- Plantilla estática consistente con la experiencia de Catálogo.
- Regla de creación/actualización por nombre dentro de la empresa.
- Comparación de nombres sin distinción de mayúsculas/minúsculas.
- Detección de nombres duplicados en el archivo.
- Protección frente a nombres ambiguos existentes en base.
- En actualización, `Cantidad total` vacía conserva el valor actual.
- En creación, `Cantidad total` vacía utiliza `1`.
- Soporte de política de liberación `AUTO` y `MANUAL`.

### Validación

- Flujo funcional completo probado de punta a punta.
- Login y onboarding validados.
- Navegación desktop y mobile validada.
- Búsqueda global validada.
- Clientes, Catálogo, Recursos, Packs, Stock, Presupuestos y Operaciones validados.
- Importaciones validadas.
- Eliminación segura validada.
- Reservas y lifecycle operativo preservados.
- Generación de PDF preservada.
- Validación TypeScript completada con `npx tsc --noEmit`.
- Build de producción validado con `npm run build`.

## [v0.0.10] - Stock Management

### Agregado

- Vista central de gestión de Stock.
- Tabla tipo planilla para administrar inventario desde una única pantalla.
- Indicadores superiores para:
  - productos controlados;
  - stock bajo;
  - productos sin stock;
  - productos con faltantes.
- Búsqueda por producto, SKU o categoría.
- Filtro por estado de stock.
- Filtro por categoría.
- Campo `minStock` para definir stock mínimo por producto.
- Estados automáticos de inventario:
  - `IN_STOCK`;
  - `LOW_STOCK`;
  - `OUT_OF_STOCK`;
  - `SHORTAGE`.
- Edición inline de:
  - stock físico;
  - stock mínimo;
  - costo;
  - precio.
- Consulta del historial de movimientos por producto.
- Registro manual de movimientos de inventario desde la pantalla de Stock.
- Endpoints específicos para gestión de Stock.

### Cambiado

- Stock pasa a contar con una experiencia operativa independiente del Catálogo.
- La edición de stock físico desde la tabla genera movimientos `ADJUSTMENT` en lugar de modificar directamente un valor almacenado.
- El stock disponible considera reservas activas de Operaciones.
- Costo, precio y stock mínimo pueden administrarse rápidamente desde la vista de Stock.
- La navegación principal incluye el módulo Stock como pantalla operativa propia.
- Reportes se retira temporalmente de la navegación principal hasta contar con una implementación funcional.
- La versión visible del producto se actualiza a `v0.0.10`.

### Reglas de stock

```text
Stock físico
- Reservado
= Disponible
```

Estados:

```text
Disponible > Stock mínimo
→ IN_STOCK

Disponible <= Stock mínimo y Disponible > 0
→ LOW_STOCK

Disponible = 0
→ OUT_OF_STOCK

Disponible < 0
→ SHORTAGE
```

Movimientos:

```text
INITIAL      positivo
IN           positivo
OUT          negativo
ADJUSTMENT   con signo
```

### Integración

- Las reservas activas de Operaciones afectan el stock disponible.
- Al completar una Operación, los productos reservados pasan a `CONSUMED`.
- La finalización genera movimientos `OUT` que descuentan stock físico.
- Los cambios realizados en costo y precio afectan el maestro del producto, pero no alteran snapshots existentes de Presupuestos u Operaciones.

### Validación

- Migración Prisma ejecutada correctamente.
- Cliente Prisma regenerado.
- Validación TypeScript completada con `npx tsc --noEmit`.
- Flujo funcional de Stock probado correctamente:
  - edición inline;
  - ajustes;
  - filtros;
  - historial;
  - movimientos;
  - reservas;
  - cálculo de disponibilidad.

---

## [v0.0.9] - Reservation lifecycle improvements

### Agregado

- Liberación manual de recursos desde Operaciones completadas.
- Consulta de recursos en estado `PENDING_RELEASE`.
- Acción de liberación manual `PENDING_RELEASE -> RELEASED`.
- Resincronización automática de reservas en Operaciones confirmadas.
- Soporte de resincronización al:
  - cambiar cantidades de ítems;
  - agregar o eliminar productos;
  - agregar o eliminar recursos;
  - agregar o eliminar Packs;
  - cambiar cantidades de Packs;
  - modificar fechas y horarios.
- Reglas de edición por estado operativo.

### Cambiado

- Las Operaciones en `PLANNED`, `IN_PREPARATION` e `IN_PROGRESS` pueden ser modificadas manteniendo sus reservas sincronizadas.
- Las Operaciones `COMPLETED` y `CANCELLED` quedan bloqueadas para edición operativa.
- Los recursos con política `MANUAL` pasan a `PENDING_RELEASE` al completar la Operación y pueden liberarse posteriormente desde la interfaz.
- La validación temporal exige que la fecha/hora de fin sea estrictamente posterior a la fecha/hora de inicio.

### Corregido

- Inconsistencias entre una Operación confirmada y sus reservas luego de editar cantidades, composición o fechas.
- Manejo de recursos manuales que debían continuar bloqueando disponibilidad después de completar una Operación.

---

## [v0.0.8] - Availability and reservations

### Agregado

- Cálculo de disponibilidad para productos con control de stock.
- Cálculo de disponibilidad para recursos según cantidad total y solapamiento horario.
- Reservas de productos al confirmar Operaciones.
- Reservas de recursos al confirmar Operaciones.
- Detección de faltantes sin bloquear la confirmación.
- Políticas de liberación de recursos `AUTO` y `MANUAL`.
- Lifecycle de reservas de productos y recursos.

### Cambiado

- Al confirmar una Operación, el estado pasa de `DRAFT` a `PLANNED` y se generan reservas.
- Al completar una Operación, se consume stock y se liberan recursos según política.
- Al cancelar una Operación, las reservas activas pasan a `CANCELLED`.

---

## Versiones anteriores

Las versiones `v0.0.1` a `v0.0.7` construyeron progresivamente la base del producto:

- autenticación y multiempresa;
- catálogo y stock base;
- clientes;
- recursos;
- Packs;
- Presupuestos;
- Operaciones.

---

- P3.44: Added encrypted credential vault foundation, per-company secret references, owner-scoped sensitive RBAC permission, rotation/revocation and audit events.
