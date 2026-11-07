# P3.42 — Dashboard personalizable

## Alcance

- **Inicio** es configurable por usuario y por empresa activa.
- Widgets declarativos: `id`, `moduleKey`, `requiredPermission`, `dataProvider`, `sizes`.
- `GET /api/dashboard/layout` devuelve exclusivamente el catálogo autorizado y el layout filtrado.
- `PATCH /api/dashboard/layout` valida tamaño, unicidad, IDs y autorizaciones antes de persistir; la identidad y empresa vienen del contexto autenticado, nunca del payload.
- En render SSR los proveedores de datos solo se invocan **después de filtrar por permisos y CompanyModule**.
- Si no existe layout guardado, se utiliza la composición por defecto de widgets autorizados. Si existe un layout guardado vacío, se respeta.
- Al revocar permisos o deshabilitar módulos, los widgets afectados desaparecen del render. Si vuelven a habilitarse, pueden agregarse de nuevo.

## Instalación

1. Crear `feature/custom-dashboard` desde `develop` actualizado.
2. Copiar únicamente los archivos del paquete manteniendo estructura.
3. Ejecutar `npx prisma migrate dev` en desarrollo, `npx prisma generate`, `npx tsc --noEmit`, `npm run custom-dashboard:check`, `npm run build`.
4. En otros ambientes aplicar migraciones con `npx prisma migrate deploy` según proceso del proyecto.

## Pruebas funcionales

1. Abrir Inicio como usuario comercial y editar distribución.
2. Agregar, quitar, reordenar y cambiar tamaños; guardar y refrescar.
3. Cambiar de empresa; personalizar distinto; volver a la primera y comprobar persistencia separada.
4. Iniciar sesión con otro usuario de la misma empresa: no debe heredar el layout del primero.
5. Quitar `quotes.read` o deshabilitar módulo `quotes` y refrescar: ningún widget de presupuestos ni sus datos deben aparecer.
6. Enviar manualmente PATCH con IDs no autorizados, duplicados o tamaños inválidos; debe devolver 400 y no guardar.
7. Usuario sin layout guardado: debe mostrar widgets predeterminados autorizados.
8. Comprobar modos claro y oscuro, visualización vacía y botón de volver a editar.

## Limitaciones conocidas

- El orden se ajusta mediante botones accesibles subir/bajar, no drag-and-drop.
- El acceso “Nuevo presupuesto” se oculta si no existe `quotes.create` o el módulo `quotes` está deshabilitado.
- Se reutilizan dominios existentes (`Prisma` con `companyId` y `getStockManagementItems`); el catálogo facilita conectar otros servicios de Reporting en futuros widgets.
- Se ha reconstruido el código desde las entregas incrementales disponibles en esta conversación. Verificar contra la rama `develop` final antes de sobrescribir componentes modificados por otros MR.
