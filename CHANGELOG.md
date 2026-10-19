# Changelog

Todos los cambios relevantes de Yacaré se documentan en este archivo.

El proyecto utiliza versiones `v0.0.x` durante la construcción inicial del MVP. La versión `v0.1.0` queda reservada para el primer MVP suficientemente estable para ser utilizado en un piloto real.

---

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

## Próxima versión

## [v0.1.0] - First pilot-ready MVP

Objetivo previsto:

- estabilización general;
- revisión visual completa;
- consistencia de UX/UI;
- validaciones finales;
- datos de demo;
- recorrido end-to-end;
- corrección de errores;
- preparación para presentación y piloto.
