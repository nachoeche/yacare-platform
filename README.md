# Yacaré

**Yacaré** es una plataforma SaaS multiempresa pensada para centralizar y simplificar la gestión de negocios.

Permite administrar clientes, productos, servicios, stock, recursos, packs, presupuestos y operaciones desde un mismo sistema, manteniendo una base flexible que pueda adaptarse a distintos rubros.

> **Tu negocio, en equilibrio.**

---

## Estado actual

**Versión actual: `v0.1.0`**

El proyecto alcanzó su primer MVP pilot-ready, con los principales flujos funcionales implementados, estabilizados y visualmente unificados.

Actualmente se encuentran implementados los módulos base necesarios para recorrer el flujo principal:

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
↓
Stock
```

La versión `v0.1.0` consolida el primer MVP listo para demostración y validación con usuarios piloto.

---

## Funcionalidades actuales

### Autenticación y multiempresa

- Inicio de sesión mediante Better Auth.
- Gestión y recuperación de sesión.
- Cierre de sesión.
- Registro de usuarios.
- Protección de rutas autenticadas.
- Soporte multiempresa base mediante membresías `CompanyUser`.
- Separación de información por `companyId`.
- Validación explícita de orígenes confiables para los flujos de autenticación.

La autenticación fue estabilizada para soportar correctamente los orígenes de desarrollo autorizados sin deshabilitar las protecciones CSRF de Better Auth.

La gestión avanzada de membresías, invitaciones y selección segura de empresa activa forma parte del siguiente bloque de desarrollo.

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

### Importación masiva

Yacaré permite realizar cargas masivas mediante archivos Excel y CSV para agilizar la configuración inicial de una empresa.

Actualmente se soporta importación para:

- Catálogo.
- Recursos.

La importación incluye:

- Plantillas descargables.
- Validación previa.
- Vista previa.
- Detección de errores y duplicados.
- Creación y actualización de registros.

En Catálogo, la actualización se realiza por SKU.

En Recursos, la coincidencia se realiza por nombre dentro de la empresa, ignorando mayúsculas y minúsculas.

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

Antes de confirmar una Operación, Yacaré calcula disponibilidad de productos y recursos.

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

Los faltantes no bloquean la confirmación.

Cuando una Operación utiliza recursos, debe tener fecha y hora de inicio y fin para poder confirmarse.

Las reservas de recursos consideran solapamiento horario.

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
Vista comercial / PDF
↓
Aceptación
↓
Operación
↓
Necesidades y disponibilidad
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
↓
Gestión central de Stock
```

---

## Próximo bloque de desarrollo

### Tenant Membership, Invitations & Active Company

El siguiente bloque P0 estará enfocado en completar la base multiempresa de Yacaré.

Objetivos principales:

- eliminar la dependencia de seleccionar implícitamente la primera empresa disponible;
- permitir múltiples membresías por usuario;
- incorporar invitaciones seguras por email;
- impedir que un usuario pueda elegir arbitrariamente una empresa existente durante el registro;
- persistir y validar la empresa activa desde servidor;
- crear un `TenantContext` reutilizable;
- preparar la base para RBAC y database-per-tenant;
- agregar pruebas de aislamiento entre empresas.

Este bloque se implementará antes de introducir permisos granulares y nuevos módulos provenientes de Kairós.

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