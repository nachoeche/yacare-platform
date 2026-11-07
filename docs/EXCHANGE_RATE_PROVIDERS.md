# P3.45 — Cotizaciones automáticas de monedas

## Alcance

- **Rama**: `feature/exchange-rate-providers` (desde `develop` actualizado).
- **Proveedores**: `bcra` (API pública BCRA Estadísticas Cambiarias) y `frankfurter` (API pública Frankfurter v2). Ambos son intercambiables mediante `ExchangeRateProvider`.
- **Moneda base**: ARS. Los valores representan ARS por una unidad de la moneda seleccionada. Para empresas con moneda base distinta de ARS, el worker falla explícitamente; no se debe aplicar una conversión incorrecta.
- **Configuración**: Integration Center (`exchange_rates`) y Monedas. `source`, `currencies` (CSV), `frequency` (`daily`/`every_6h`), `automatic`. Para sincronizar, la integración debe estar habilitada, las monedas deben existir y estar activas y el CompanyModule `currencies` debe estar habilitado.
- **Permisos**: `currencies.read` para ver; `currencies.manage` para configurar y sincronizar. Job por secreto `EXCHANGE_RATE_CRON_SECRET`, nunca por un usuario del navegador.

## Persistencia e idempotencia

`ExchangeRateImport` registra por `(companyId, currencyId, rateDate, provider)` el importe y resultado `IMPORTED` o `PRESERVED`. Hay una restricción única en PostgreSQL. El servicio crea `ExchangeRate` solo cuando NO existe la combinación moneda+fecha; una entrada manual o de otro proveedor gana. No se modifican documentos emitidos ni los snapshots que almacenan tasas congeladas. La carga manual existente conserva su comportamiento: el usuario puede actualizar explícitamente la tasa del maestro desde Monedas, pero **no** se actualizan snapshots de facturas/presupuestos.

**Importante**: BCRA y Frankfurter pueden utilizar metodologías, fechas y referencias diferentes. La fecha de cotización es la fecha **publicada por el proveedor**, no la fecha del CronJob. No se simulan cotizaciones de días inhábiles y no se reescriben importaciones anteriores al cambiar de proveedor.

## Ejecución manual

En **Dashboard → Monedas y tipos de cambio → Cotizaciones automáticas**: seleccionar proveedor, monedas, frecuencia, habilitar integración y guardar. Luego **Actualizar ahora**. La pantalla conserva el formulario actual de carga manual.

## Programación

La API `POST /api/cron/exchange-rates` exige encabezado `Authorization: Bearer <EXCHANGE_RATE_CRON_SECRET>` (32 caracteres mínimo). No admite secreto por URL. Debe invocarse periódicamente desde un scheduler externo, por ejemplo cada hora. El worker respeta las preferencias por empresa y la ventana de 6 o 24 horas desde la última sincronización exitosa.

Generar el secreto de Cron en el entorno privado (sin subir a Git):

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Configurar `EXCHANGE_RATE_CRON_SECRET` en el proceso Next.js y en el CronJob vía Kubernetes Secret. El scheduler debe llamar al endpoint con TLS, sin registrar el bearer ni el payload de autenticación. **Sin scheduler activo, la actualización automática no se ejecuta**. Para despliegues de múltiples réplicas se recomienda un lock distribuido por ejecución para evitar consultas duplicadas; la unicidad SQL protege las importaciones, pero no reduce tráfico simultáneo al proveedor.

## Seguridad y diagnóstico

- Proveedores con URLs de hostname fijo; no se permite URL arbitraria ni seguir redirects.
- Timeout de 12 segundos y límite de respuesta de 1 MB.
- No se registran valores de credenciales. Los proveedores públicos no requieren Secret Vault; un adapter con API key futuro deberá leer el secreto mediante `SecretStore` exclusivamente en el servidor.
- La integración conserva `lastSyncAt`, `status` `CONNECTED`/`ERROR` y un error diagnóstico acotado.
- El job filtra empresas con `CompanyModule.currencies` activo.
- Error de provider no detiene el procesamiento de las demás empresas; reintento en próxima ejecución.

## Verificación

```powershell
npx prisma migrate dev
npx prisma generate
npx tsc --noEmit
npm run exchange-rate-providers:check
npm run integration-center:check
npm run rbac-completeness:check
npm run company-modules:check
npm run audit:check
npm run build
```

Pruebas funcionales: carga manual existente; configuración por empresa; actualización manual; repetir dos veces y verificar idempotencia; cambiar proveedor y comprobar preservación; desactivar módulo `currencies` y comprobar bloqueo; revocar permiso y esperar 403; invalidar cron secret y esperar 401; forzar fallo del proveedor y verificar `ERROR`, sin alterar snapshots históricos.

## Límites antes de producción

Confirmar adecuación de metodología BCRA para la facturación concreta; los tipos oficiales no necesariamente corresponden al tipo de cambio comercial requerido. Los conectores externos tienen disponibilidad, límites y licencias propias. Se recomienda alertas del worker, bloqueo distribuido para múltiples instancias, métricas y pruebas de integración con respuesta real antes del despliegue productivo.
