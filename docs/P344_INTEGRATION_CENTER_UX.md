# P3.44 — Integration Center: UI de credenciales

## Alcance
- Tarjetas compactas con proveedor, estado, referencia a credencial y última sincronización.
- Acceso **Administrar** mediante Dialog del Design System (P3.40) con configuración general y credenciales.
- Persisten rutas API, permisos RBAC, validaciones CompanyModule y `SecretStore` anteriores, sin cambios.
- Campos de credenciales vacíos al enviar; nunca se vuelven a cargar del backend.
- La rotación/revocación mantiene feedback explícito y la revocación requiere una segunda confirmación destructiva, dentro del editor.
- Bloqueo de cierre mientras se procesa una operación, protección de cambios `dirty`.

## Archivos
- `src/components/integration-center/integration-center-client.tsx`
- `src/components/integration-center/secret-controls.tsx`

## Notas
- No requiere migraciones Prisma ni nuevas dependencias.
- El almacén cifrado y los endpoints de seguridad no se modifican.
- Una credencial guardada NO indica que el servicio esté conectado.
- Para administrar secretos se necesita `integrations.secrets.manage`; configuración general necesita `company.manage`.
- El control de revocación es una confirmación destructiva interna en el Dialog de administración. No presenta valores secretos.

## Verificaciones locales
```powershell
npx tsc --noEmit
npm run secret-vault:check
npm run integration-center:check
npm run rbac-completeness:check
npm run company-modules:check
npm run audit:check
npm run build
```

## Pruebas funcionales
1. Entrar a Centro de Integraciones: las tarjetas son compactas y muestran el estado correcto.
2. Abrir Administrar ARCA: campos de configuración y credenciales en pestañas distintas.
3. Cambiar un campo, cerrar con Escape/backdrop: aparece aviso de descartar cambios.
4. Guardar configuración: conserva el valor al actualizar, pero no marca CONNECTED ficticiamente.
5. Escribir un secreto ficticio; guardar y confirmar que se limpia el textarea y aparece el estado Configurada.
6. Rotar un secreto ficticio: el valor se limpia, el indicador se mantiene y no se muestra el anterior.
7. Revocar: se requiere confirmación explícita; cancelar no elimina nada.
8. Sin permiso de secretos: no aparece la pestaña correspondiente. Sin `company.manage`: configuración en solo lectura.
9. Probar con otra empresa: no se heredan credenciales ni configuración.
10. Revisar en DevTools (Network) que las respuestas no contengan valores de secreto; las peticiones de alta/rotación sí transmiten temporalmente el valor por HTTPS en entornos remotos.

## Validación realizada al preparar la entrega
- Sintaxis TSX de los dos archivos mediante transpiler TypeScript: OK.
- ZIP diferencial verificado.
- `tsc` y `next build` deben ejecutarse en el repositorio actualizado del usuario.
