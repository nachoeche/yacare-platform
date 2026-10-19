# Changelog

Todos los cambios relevantes de Yacaré se documentan en este archivo.

El proyecto utiliza versiones `v0.0.x` durante la construcción inicial del MVP. La versión `v0.1.0` queda reservada para el primer MVP suficientemente estable para ser utilizado en un piloto real.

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
- Las modificaciones de composición o planificación actualizan las reservas dentro del flujo de negocio correspondiente.

### Corregido

- Inconsistencias entre el estado de una Operación confirmada y sus reservas luego de editar cantidades, composición o fechas.
- Manejo de recursos manuales que debían continuar bloqueando disponibilidad después de completar una Operación.

---

## [v0.0.8] - Availability and reservations

### Agregado

- Cálculo de disponibilidad para productos con control de stock.
- Cálculo de disponibilidad para recursos según cantidad total y solapamiento horario.
- Reservas de productos al confirmar Operaciones.
- Reservas de recursos al confirmar Operaciones.
- Detección de faltantes sin bloquear la confirmación.
- Políticas de liberación de recursos:
  - `AUTO`;
  - `MANUAL`.
- Estados de reservas de productos:
  - `RESERVED`;
  - `CONSUMED`;
  - `RELEASED`;
  - `CANCELLED`.
- Estados de reservas de recursos:
  - `RESERVED`;
  - `PENDING_RELEASE`;
  - `RELEASED`;
  - `CANCELLED`.

### Cambiado

- Al confirmar una Operación, el estado pasa de `DRAFT` a `PLANNED` y se generan reservas.
- Al completar una Operación:
  - los productos reservados pasan a `CONSUMED`;
  - se genera un `StockMovement OUT`;
  - los recursos `AUTO` pasan a `RELEASED`;
  - los recursos `MANUAL` pasan a `PENDING_RELEASE`.
- Al cancelar una Operación, las reservas activas pasan a `CANCELLED`.
- La disponibilidad de recursos considera únicamente reservas que se superponen con la franja horaria de la Operación.

### Reglas de disponibilidad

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

La documentación detallada de esas versiones puede reconstruirse a partir del historial de Git y de las ramas `release/0.0.x`.