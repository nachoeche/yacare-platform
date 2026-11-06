# P3.40 — Sistema estándar de dialogs

## Principios

- Preferir `Dialog` y `Drawer` de `src/components/ui/overlays.tsx`.
- `role="dialog"`, `aria-modal`, nombre accesible, foco inicial, ciclo de Tab y restitución del foco.
- Escape y clic en backdrop cierran por defecto; `pending` bloquea cierre durante escrituras.
- `dirty` exige confirmar explícitamente que se descartan cambios; nunca se descarta por Escape ni clic fuera.
- `variant="destructive"` para cambios críticos; usar botones de intención `danger`.
- `DeleteConfirmDialog` migra las eliminaciones compartidas en Clientes, Catálogo, Recursos, Packs y Operaciones.
- `useModalDismiss` se mantiene como adaptador para overlays legacy; acepta `dirty` y `onDirtyClose`, pero nuevos componentes deben usar los primitivos.
- Prohibido introducir nuevas llamadas a `window.confirm` o `window.prompt`. Las existentes en los módulos operativos requieren sustitución gradual por formularios propios antes de considerarse completamente migradas.

## Ejemplo de uso

```tsx
<Dialog open={open} onClose={onClose} title="Editar" dirty={dirty} pending={saving}
  footer={<Button onClick={save} disabled={saving}>Guardar</Button>}>
  <form>...</form>
</Dialog>
```

## Validación

`npm run dialogs:check`, `npx tsc --noEmit`, `npm run build` y pruebas manuales de Escape, backdrop, tabulación, foco recuperado y confirmación de cambios sin guardar.

**Alcance:** estandariza los primitivos y confirmaciones compartidas; la migración de cada modal legacy y los prompts nativos de Compras, Remitos, Pricing, etc. sigue pendiente.
