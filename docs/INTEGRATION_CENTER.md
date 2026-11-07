# P3.43 — Integration Center

## Objetivo y alcance

Punto central de administración por empresa. **No establece conexiones externas**: ARCA, FX, Calendar, Email, Drive y Webhooks figuran como catálogo preparatorio.

- Ruta: `/dashboard/integrations`.
- API: `GET/PATCH /api/integrations` (sin caché).
- RBAC reutiliza `company.read` para visualizar y `company.manage` para configurar.
- CompanyModule controla la visibilidad **por proveedor**: ARCA→invoicing, cotizaciones→currencies, calendario→agenda, email→quotes, Drive→reporting, webhooks→operations.
- No se agrega un nuevo CompanyModule `integrations` (la pantalla agrupa integraciones asociadas a módulos contratados).
- Control-plane multiempresa: tabla Integration con companyId, unique(companyId, provider).
- Credenciales: `secretRef` existe para un futuro Vault/KMS; en P3.43 no se permite escribirlo ni leerlo por API; el frontend solo recibe `hasCredentialReference` booleano.
- Los campos config tienen esquema allowlist por proveedor. Se rechazan claves desconocidas, tamaños fuera de límite y vocabulario de secretos; no se aceptan blobs arbitrarios.
- `CONNECTED` y `ERROR` solo podrán ser actualizados por futuros conectores internos. El usuario alterna `PENDING` / `DISABLED`. Nunca mostrar éxito de conexión falsa.
- Registro de cambios en AuditLog con acción `INTEGRATION_CHANGE` y exclusión de secretos; no auditar credenciales.
- Errores de conectores futuros: sanitizar ANTES de guardar `lastError` para evitar credenciales en mensajes.

## Instalación

1. Crear `feature/integration-center` desde `develop` actualizado.
2. Copiar solamente los archivos del ZIP en el repositorio.
3. `npx prisma migrate dev` y `npx prisma generate`.
4. `npm run integration-center:check`.
5. `npx tsc --noEmit`, `npm run rbac-completeness:check`, `npm run company-modules:check`, `npm run audit:check`, `npm run build`.

## Pruebas funcionales

- Empresa A vs B: cambiar empresa y verificar aislamiento.
- Rol solo `company.read`: visualizar sin editar; sin ese permiso: 403 y menú oculto.
- Deshabilitar `invoicing` u otro módulo: el proveedor respectivo desaparece tanto en UI como API; PATCH devuelve 400.
- Guardar config sin secretos; recargar; deshabilitar/habilitar; verificar estados PENDING/DISABLED.
- Intentar PATCH incluyendo `secretRef`, `status: CONNECTED`, `token`, campo desconocido o config excesiva: rechazo sin persistencia.
- Comprobar que GET nunca contiene el valor `secretRef` ni credenciales, y que la auditoría registra cambios de configuración.
- Verificar light/dark y versión móvil.

## Fuera de alcance

- OAuth, certificados ARCA, secretos reales y conexión a terceros.
- Sincronización, retries, health checks, webhook delivery y jobs.
- Platform Admin puede controlar disponibilidad de módulos con el sistema de entitlements existente; no tiene un editor especial de credenciales.

## Ajuste UX — campos y estados (P3.43)

- Se conserva el esquema persistido: no hay nuevas columnas ni migraciones.
- El campo `environment` de ARCA se edita con opciones `testing` (Homologación) y `production` (Producción). El servidor valida la enumeración. Los valores ya guardados son compatibles.
- Los demás campos incorporan textos de ayuda y placeholders no secretos. No se solicitan tokens, certificados ni claves.
- `Guardar y habilitar` registra `PENDING`, **no** establece conexión externa. `Guardar configuración` actualiza la configuración existente y `Deshabilitar` registra `DISABLED`.
- El centro no pretende ofrecer pruebas de conexión hasta implementar proveedores reales.
- Los tipos de configuración, catálogo permitido, aislamiento por empresa y AuditLog siguen controlados por backend.

### Prueba del ajuste

1. Abrir ARCA y elegir Homologación / Producción; guardar y refrescar.
2. Intentar por API `environment: "invalid"`; debe rechazarse.
3. Comprobar textos descriptivos en todas las tarjetas, tanto claro como oscuro.
4. Habilitar una configuración: debe mostrar Pendiente de conexión, nunca Conectada.
5. Confirmar que no se muestran ni admiten `secretRef` ni tokens.
