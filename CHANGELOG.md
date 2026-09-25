# Changelog

Todas las modificaciones importantes del proyecto se documentarán en este archivo.

El formato está basado en Keep a Changelog y el proyecto utiliza versionado semántico.

**Versión actual:** `v0.0.6`

---

## [0.0.7] - 2026-09-25

### Added

- Se incorporó el módulo de Operaciones.
- Se agregó la posibilidad de crear Operaciones manualmente.
- Se agregó la posibilidad de generar Operaciones a partir de Presupuestos aceptados.
- Se incorporó soporte para Operaciones sin cliente asociado.
- Se agregaron los tipos de Operación:
  - EVENT
  - SALE
  - ORDER
  - RENTAL
  - SERVICE
  - INTERNAL
  - OTHER
- Se incorporaron los estados operativos:
  - DRAFT
  - PLANNED
  - IN_PREPARATION
  - IN_PROGRESS
  - COMPLETED
  - CANCELLED
- Se agregó soporte para fecha y hora de inicio y fin.
- Se agregó ubicación y notas internas para las Operaciones.
- Se incorporó la composición de Operaciones mediante productos, servicios, recursos y Packs.
- Se agregó soporte para Packs anidados dentro de Operaciones.
- Se implementó el snapshot independiente de información al crear una Operación.
- Se agregó trazabilidad hacia el Presupuesto, Pack, ítem de catálogo o recurso de origen.
- Se incorporó edición de cantidades y datos de los ítems dentro de la Operación.
- Se agregó eliminación de ítems y grupos de Operación.
- Se agregó el cálculo consolidado de necesidades operativas.
- Se agregó consolidación automática de:
  - Productos.
  - Servicios.
  - Recursos.
  - Costo estimado.
- Se incorporó el botón de confirmación de Operaciones.
- Al confirmar una Operación en estado DRAFT, pasa a estado PLANNED.
- Se agregó una Vista Operativa independiente del builder.
- Se agregó soporte para impresión de la Hoja de Operación.
- Se agregó exportación de Operaciones a PDF.
- Se agregó acceso al Presupuesto de origen desde una Operación generada a partir de un Presupuesto.
- Se agregó el módulo Operaciones a la navegación principal.

### Changed

- Se extendió el flujo principal de Yacaré para continuar desde Presupuestos hacia la ejecución operativa.
- Los Packs agregados a una Operación son copiados como snapshots independientes.
- Los Presupuestos convertidos en Operaciones generan un nuevo snapshot de su composición.
- Los cambios posteriores realizados sobre Packs o Presupuestos originales no modifican Operaciones existentes.
- El cliente dejó de ser un requisito obligatorio dentro del dominio operativo.
- La gestión operativa prioriza cantidades, necesidades y costos internos por sobre información comercial.
- La información de Recursos forma parte del consolidado operativo.
- La Vista Operativa muestra información interna que no forma parte de la Vista Comercial de un Presupuesto.

### Notes

- Una Operación puede existir sin Presupuesto.
- Una Operación puede existir sin Cliente.
- Los Presupuestos deben encontrarse en estado ACCEPTED para generar una Operación a partir de ellos.
- Un mismo Presupuesto puede dar origen a más de una Operación.
- La confirmación de una Operación no la vuelve inmutable en esta versión.
- La reserva automática de stock todavía no forma parte del módulo.
- Los movimientos de stock asociados a Operaciones se incorporarán en una versión posterior.
- La asignación concreta de personas o recursos todavía no forma parte del alcance.
- Los costos actuales de una Operación representan costos estimados provenientes del snapshot.
- La Vista Operativa y el PDF están orientados al uso interno de la empresa.

## [0.0.6] - 2026-09-24

### Added

- Se incorporó el módulo de gestión de Presupuestos.
- Se agregó la creación y edición de presupuestos asociados a clientes.
- Se incorporaron estados para seguimiento comercial: Borrador, Enviado, Aceptado, Rechazado y Cancelado.
- Se agregó la posibilidad de incorporar productos, servicios y recursos individuales dentro de un presupuesto.
- Se incorporó la posibilidad de agregar packs completos.
- Se agregó soporte para packs anidados dentro de presupuestos.
- Se incorporó una estructura de snapshot para conservar los valores utilizados al momento de crear la propuesta.
- Se agregó edición independiente de nombre, descripción, unidad, cantidad, costo y precio de los ítems del presupuesto.
- Se incorporó edición de cantidades de packs y componentes.
- Se agregó eliminación de ítems y grupos completos.
- Se incorporó el cálculo automático de costo estimado, precio base, ganancia y margen.
- Se agregó un precio final editable para definir el valor comercial de la propuesta.
- Se incorporó una acción de confirmación del presupuesto.
- Se agregó una vista comercial independiente de la vista interna de gestión.
- Se incorporó generación y descarga de presupuestos en formato PDF.
- Se agregó navegación entre el constructor del presupuesto, la vista comercial y el PDF.
- Se amplió la navegación del dashboard con acceso al módulo de Presupuestos.

### Changed

- Los packs agregados a un presupuesto ahora se copian como una instancia independiente de su configuración maestra.
- Los cambios posteriores realizados sobre productos, servicios, recursos o packs maestros no modifican presupuestos ya creados.
- El precio final se inicializa con el precio base y puede modificarse manualmente antes de confirmar la propuesta.
- La vista comercial oculta información interna como costos, ganancia, margen, notas internas y recursos internos.
- La confirmación del presupuesto se mantiene independiente de su estado comercial.
- Se mantuvo el aislamiento de datos por empresa en todas las operaciones del módulo.

### Notes

- Los presupuestos funcionan como snapshots editables de una combinación de productos, servicios, recursos y packs.
- Las referencias a los elementos maestros se conservan para trazabilidad, pero los cálculos utilizan los valores almacenados dentro del presupuesto.
- El precio base se calcula a partir de los precios de venta de los componentes.
- El precio final representa el valor comercial definitivo que se mostrará al cliente.
- Los recursos pueden representar únicamente costos internos y no necesitan tener precio de venta.
- La vista comercial y el PDF no exponen información económica interna.
- Esta versión completa el flujo inicial de creación, armado, cálculo, presentación comercial y generación de PDF de un presupuesto.

---

## [0.0.5] - 2026-09-24

### Added

- Se incorporó el módulo de gestión de Menús / Packs.
- Se agregó la creación y edición de packs reutilizables por empresa.
- Se incorporó la posibilidad de combinar productos y servicios del catálogo dentro de un pack.
- Se agregó la posibilidad de incorporar recursos internos dentro de un pack.
- Se incorporó soporte para incluir otros packs dentro de un pack.
- Se agregó configuración de cantidades por componente.
- Se incorporó el cálculo automático del costo estimado.
- Se agregó el cálculo automático del precio base de venta.
- Se incorporó el cálculo de ganancia estimada y margen sobre venta.
- Se agregó cálculo recursivo de costos y precios para packs anidados.
- Se incorporaron validaciones para evitar referencias circulares entre packs.
- Se agregó validación para asegurar que los componentes utilizados pertenezcan a la empresa activa.
- Se incorporó activación y desactivación de packs.
- Se agregó confirmación previa antes de modificar el estado de un pack.
- Se incorporaron mensajes visuales de éxito y error.
- Se agregó precio de venta configurable a los recursos.

### Changed

- Se actualizó el modelo económico de recursos para diferenciar costo interno y precio de venta.
- Se actualizó el constructor de packs para mostrar costo y precio de venta de forma independiente.
- Se incorporó un resumen económico con costo estimado, precio base, ganancia estimada y margen.
- Se ajustó la selección de cantidades para trabajar actualmente con valores enteros.
- Se amplió la navegación del dashboard con acceso al módulo de Menús / Packs.
- Se mantuvo el aislamiento de datos por empresa.

### Notes

- Los packs funcionan como configuraciones maestras reutilizables.
- Un pack puede contener productos, servicios, recursos y otros packs.
- Un pack no puede contenerse a sí mismo ni generar referencias circulares indirectas.
- Los costos y precios de packs anidados se calculan de forma recursiva.
- Los componentes sin precio de venta configurado no aportan valor al precio base del pack.
- Los cambios realizados sobre un pack modifican su configuración maestra.
- En futuras versiones, los presupuestos tomarán una copia independiente de la composición del pack para permitir modificaciones sin alterar el maestro.

---

## [0.0.4] - 2026-09-22

### Added

- Se incorporó el módulo de gestión de recursos.
- Se agregó la creación y edición de recursos por empresa.
- Se incorporó clasificación libre por tipo de recurso.
- Se agregó unidad de uso o costo configurable.
- Se incorporó costo base por recurso.
- Se agregó capacidad por unidad y unidad de capacidad.
- Se incorporó cantidad disponible configurable.
- Se agregó búsqueda por nombre, descripción, tipo y unidad.
- Se incorporó activación y desactivación de recursos.
- Se agregó confirmación previa antes de modificar el estado.
- Se incorporaron mensajes visuales de éxito y error.

### Changed

- Se amplió la navegación del dashboard con acceso al módulo de Recursos.
- Se mantuvo el aislamiento de datos por empresa.
- Se mejoró la experiencia responsive de listados y modales.

### Notes

- La cantidad disponible se administra como un valor configurable en esta versión.
- No se implementan todavía reservas ni disponibilidad por fecha.
- La capacidad es opcional y permite expresar, por ejemplo, personas, kg o porciones cubiertas por cada unidad del recurso.
- La gestión avanzada de disponibilidad quedará asociada a futuras funcionalidades de operaciones y reservas.

---

## [0.0.3] - 2026-09-22

### Added

- Se incorporó el módulo de gestión de clientes.
- Se agregó la creación de clientes asociados a la empresa activa.
- Se incorporó la edición de información de clientes.
- Se agregó búsqueda por nombre, razón social, identificación fiscal, email y teléfono.
- Se incorporó la activación y desactivación de clientes sin eliminarlos.
- Se agregó confirmación previa antes de modificar el estado de un cliente.
- Se incorporaron mensajes visuales de éxito y error para cambios de estado.

### Changed

- Se amplió la navegación del dashboard con acceso al módulo de Clientes.
- Se mantuvo el aislamiento de datos por empresa dentro del módulo.
- Se mejoró la experiencia responsive de la pantalla y formularios de clientes.

### Notes

- El campo de identificación fiscal no es único por empresa en esta versión.
- Los clientes inactivos se conservan en la base de datos y pueden volver a activarse.
- La importación masiva de clientes queda fuera del alcance de esta versión.

---

## [0.0.2] - 2026-09-22

### Added

- Se incorporó el módulo de catálogo para la gestión de productos y servicios.
- Se agregó la administración de categorías por empresa.
- Se incorporaron los campos de SKU, unidad, costo, precio de venta, descripción y estado del ítem.
- Se agregó soporte para productos con control de stock.
- Se incorporó el registro de stock inicial mediante movimientos de inventario.
- Se agregó la funcionalidad de ajuste manual de stock con trazabilidad mediante movimientos.
- Se incorporó el cálculo de stock actual a partir del historial de movimientos.
- Se agregó la posibilidad de activar y desactivar productos y servicios sin eliminarlos.
- Se incorporó la edición de productos y servicios existentes.
- Se agregó la importación masiva de catálogo mediante archivos Excel y CSV.
- Se incorporó una plantilla Excel descargable para facilitar la carga masiva.
- Se agregó validación automática de archivos antes de realizar la importación.
- Se incorporó una vista previa de los registros a importar.
- Se agregó detección de altas y actualizaciones según SKU.
- Se incorporó la creación automática de categorías durante la importación.
- Se agregó soporte para actualización de productos existentes sin modificar sus movimientos históricos de stock.
- Se incorporó un resumen final de registros creados y actualizados luego de una importación.

### Changed

- Se mejoró la experiencia de usuario del catálogo mediante filtros, búsqueda y estados visuales.
- Se mejoró la visualización de costos y precios de venta.
- Se mejoró el flujo de carga masiva mostrando previamente qué registros serán creados o actualizados.
- Se mejoró el procesamiento de archivos para detectar automáticamente la fila de encabezados.

### Notes

- El stock no se almacena directamente en el producto. Se calcula a partir de los movimientos de inventario asociados.
- El stock inicial solo se aplica durante la creación de un producto.
- Al actualizar un producto existente mediante importación, el stock inicial del archivo no modifica el stock actual.
- Los productos se identifican para actualización mediante su SKU dentro de cada empresa.

---

## [0.0.1] - 2026-09-21

### Added

- Se creó la estructura inicial de Yacaré.
- Se configuró Next.js, TypeScript y Tailwind CSS.
- Se incorporó PostgreSQL mediante Docker.
- Se configuró Prisma como ORM.
- Se agregó autenticación mediante Better Auth.
- Se implementó registro e inicio de sesión.
- Se incorporó la estructura multiempresa.
- Se agregó la creación automática de una empresa durante el onboarding.
- Se implementaron roles de usuario dentro de una empresa.
- Se creó la estructura inicial del dashboard.
- Se agregó sidebar y navegación principal.
- Se incorporó la identidad visual inicial de Yacaré.

### Notes

- Esta versión establece la base técnica y arquitectónica sobre la cual se desarrollarán los distintos módulos de gestión.