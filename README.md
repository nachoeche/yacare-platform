# Yacaré

**Yacaré** es una plataforma SaaS multiempresa pensada para centralizar y simplificar la gestión de negocios.

Permite administrar clientes, productos, servicios, stock, recursos, packs, presupuestos y operaciones desde un mismo sistema, manteniendo una base flexible que pueda adaptarse a distintos rubros.

> **Tu negocio, en equilibrio.**

---

## Estado actual

**Versión actual: `v0.0.9`**

El proyecto se encuentra en etapa de construcción del primer MVP funcional.

Actualmente se encuentran implementados los módulos base necesarios para recorrer el flujo:

```text
Catálogo
↓
Recursos
↓
Packs
↓
Presupuestos
↓
Operaciones
↓
Reservas y ejecución
```

---

## Funcionalidades actuales

### Autenticación y multiempresa

- Inicio de sesión.
- Gestión de sesión.
- Soporte multiempresa.
- Selección de empresa activa.
- Separación de información por `companyId`.

---

### Catálogo

Gestión unificada de:

- Productos.
- Servicios.
- Categorías.
- Costos.
- Precios.
- Unidades.
- Estado activo/inactivo.

Los productos pueden configurarse opcionalmente para controlar stock.

---

### Stock

Actualmente Yacaré cuenta con la base transaccional de stock:

- Registro de movimientos.
- Ingresos.
- Egresos.
- Ajustes.
- Stock inicial.
- Historial de movimientos.
- Reserva de productos desde Operaciones confirmadas.
- Consumo automático mediante movimientos `OUT` al completar una Operación.
- Cálculo de stock disponible considerando reservas activas.

Para productos con control de stock:

```text
Stock físico
- Reservado
= Disponible
```

La siguiente evolución del módulo será una vista central de gestión de stock, orientada a edición rápida e inventario operativo.

---

### Importación masiva

Permite cargar información del catálogo mediante archivos estructurados para agilizar la configuración inicial de una empresa.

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

Un recurso puede representar costo interno sin necesariamente tener un precio comercial propio.

La disponibilidad se calcula dinámicamente según las reservas que se superponen con la franja horaria de una Operación.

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

Cuando un producto, recurso o Pack se incorpora a un presupuesto, sus datos son copiados.

Por lo tanto:

```text
Cambiar el maestro
≠
Cambiar presupuestos existentes
```

El presupuesto conserva su propia versión de la información.

---

### Operaciones

Las Operaciones representan la ejecución real de algo que la empresa debe realizar.

Una Operación puede:

```text
Crearse manualmente
        o
Nacer desde un presupuesto aceptado
```

Esto permite cubrir distintos escenarios.

Ejemplos:

```text
Catering
→ Evento

Ferretería
→ Venta / Pedido

Alquiler
→ Reserva / Alquiler

Empresa de servicios
→ Servicio / Instalación

Uso interno
→ Mantenimiento / Trabajo interno
```

El cliente es opcional, permitiendo operaciones como ventas rápidas de mostrador o tareas internas.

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

Una operación también puede cancelarse.

Los estados `COMPLETED` y `CANCELLED` se consideran terminales dentro del flujo operativo actual.

#### Composición

Una Operación puede contener:

- Productos.
- Servicios.
- Recursos.
- Packs.
- Packs anidados.

Al igual que los Presupuestos, las Operaciones utilizan snapshots independientes.

```text
Pack maestro
↓
Snapshot del Presupuesto
↓
Snapshot de la Operación
```

Cada nivel conserva su propia versión.

Modificar posteriormente el Pack o el Presupuesto original no altera automáticamente una Operación existente.

#### Necesidades operativas

El sistema consolida automáticamente lo necesario para ejecutar la operación:

```text
Productos
Servicios
Recursos
Costo estimado
```

Las cantidades consideran Packs y Subpacks de forma recursiva.

Estas necesidades se utilizan para calcular disponibilidad y generar reservas.

#### Disponibilidad y reservas

Antes de confirmar una Operación, Yacaré calcula la disponibilidad de productos y recursos.

Para productos:

```text
Stock físico
- Reservado
= Disponible

Necesario
- Disponible
= Faltante
```

Para recursos:

```text
Cantidad total
- Reservado en la franja horaria
= Disponible

Necesario
- Disponible
= Faltante
```

Los faltantes no bloquean la confirmación. La reserva conserva la necesidad completa de la Operación para mantener visible lo que todavía debe resolverse.

Cuando una Operación utiliza recursos, debe tener fecha y hora de inicio y fin para poder confirmarse.

Las reservas de recursos consideran solapamiento horario. Dos franjas adyacentes, por ejemplo `18:00-20:00` y `20:00-23:00`, no se consideran superpuestas.

#### Lifecycle operativo

Al confirmar una Operación:

```text
DRAFT
→ PLANNED
→ reservas de productos y recursos
```

Al completar una Operación:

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

Al cancelar una Operación:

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

Cada Operación posee una hoja operativa que puede utilizarse internamente.

Incluye:

- Cliente.
- Tipo de operación.
- Estado.
- Fechas.
- Ubicación.
- Presupuesto de origen.
- Productos necesarios.
- Servicios necesarios.
- Recursos necesarios.
- Costo estimado.
- Notas internas.

También puede:

- Imprimirse.
- Exportarse a PDF.

---

## Conceptos principales

### Producto

Bien vendible o consumible.

Ejemplos:

```text
Bebida
Silla
Tornillo
Caja
Materia prima
```

---

### Servicio

Prestación comercial suficientemente atómica.

Ejemplos:

```text
Instalación
Animación
Transporte
Asesoramiento
```

---

### Recurso

Elemento interno necesario para realizar una actividad.

Ejemplos:

```text
Bartender
Camión
Horno
Taladro
Salón
```

---

### Pack

Combinación reutilizable de productos, servicios, recursos y otros Packs.

Funciona como una plantilla.

---

### Presupuesto

Instancia comercial editable creada para un cliente determinado.

Es un snapshot independiente del maestro.

---

### Operación

Representa la ejecución real.

Puede originarse desde un presupuesto o crearse directamente.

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

Ejemplo:

```text
src/modules/
├── catalog/
├── clients/
├── resources/
├── packs/
├── quotes/
└── operations/
```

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
Vista comercial
↓
PDF
↓
Aceptación
↓
Operación
↓
Vista de necesidades y disponibilidad
↓
Confirmación
↓
Reservas
↓
Ejecución
↓
Completada / Cancelada
↓
Consumo de stock / liberación de recursos
```

---

## Próximos pasos

La siguiente etapa prioritaria es completar la experiencia visual del primer MVP.

Entre las funcionalidades previstas se encuentran:

- Vista central de Stock tipo planilla.
- Edición inline para gestión rápida del inventario.
- Ajustes de stock con trazabilidad mediante movimientos.
- Búsqueda y filtros de stock.
- Mejoras generales de UX y consistencia visual.
- Datos de demostración y recorrido final del producto.
- Configuración de empresa.
- Costos reales.
- Asignación concreta de personas o recursos individuales.
- Reportes, en una etapa posterior.

---

## Versionado

El proyecto utiliza versionado semántico.

```text
v0.0.x
```

corresponde a versiones incrementales durante la construcción inicial.

```text
v0.1.0
```

quedará reservado para el primer MVP suficientemente estable y completo para ser utilizado en un piloto real.

---

## Yacaré

**Tu negocio, en equilibrio.**