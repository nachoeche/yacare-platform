# P3.40 — Auditoría de diálogos (segunda pasada)

Referente visual: **Nuevo menú** (Menús/Packs). Patrón objetivo: encabezado fijo, contenido desplazable, acciones visibles, foco y Escape/backdrop controlados.

## Integrados con Dialog común

- Tarifas: creación de lista, período y tarifa (primera corrección).
- Subalquileres y Transportistas: formularios y confirmaciones (primera corrección).
- **Proveedores:** creación/edición y contactos; footer fijo y protección de cambios; eliminación con diálogo destructivo.
- **Empleados:** editor de legajo con cabecera y acciones fijas.
- **Compras, Gastos, Cobros y Facturación:** sustituido contenedor local de Modal por `Dialog` compartido; deben revisarse individualmente flujos internos de confirmación y `dirty`.
- Clientes, Catálogo, Recursos, Packs y Operaciones: DeleteConfirmDialog común (primera fase).

## Pendientes que requieren migración funcional específica

- `window.prompt` / `window.confirm` en Remitos (confirmación de entrega real, cantidades, anulación), Devoluciones, Compras (recepción de stock), Roles, Presupuestos, Operaciones, Documentos, Empleados, Proveedores (errores de contacto) y Configuración de empresa.
- Formularios propios en otros módulos grandes (Constructores de Presupuestos/Operaciones, Stock, operaciones de plataforma) requieren revisión individual sin alterar el dominio.
- Algunos botones de acción permanecen dentro del scroll en modales legacy: extraer al `footer` del Dialog en la siguiente pasada.
- La protección `dirty` debe ligarse a la comparación real del estado inicial de cada formulario; no asumir que el simple cambio de contenedor la agrega.

## Validación

Verificar alta/edición/cancelación, ESC, click fuera, Tab/Shift+Tab, focus restore, formularios largos con acciones visibles, permisos, errores backend y ausencia de cambios al cancelar. Ejecutar `npm run dialogs:check`, `npx tsc --noEmit` y `npm run build` en repositorio actualizado.

**Nota:** este paquete es una corrección progresiva, no el cierre definitivo de todos los puntos del criterio P3.40.
