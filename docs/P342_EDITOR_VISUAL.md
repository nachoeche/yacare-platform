# P3.42 - Mejora del editor visual

## Cambios

- En modo Personalizar se muestra un panel lateral derecho en escritorio (`lg`), con el catálogo autorizado y botón `+`.
- Los widgets activos se reordenan arrastrando el asa de seis puntos sobre otro widget. Implementación con HTML Drag & Drop nativo, **sin dependencias nuevas**.
- Flechas Subir/Bajar como alternativa compatible con teclado y dispositivos táctiles.
- Se mantiene selección de tamaño permitido y botón Quitar.
- Guardar envía el mismo `PATCH /api/dashboard/layout`; el backend sigue validando RBAC, CompanyModule, IDs, tamaños y usuario/empresa.
- Cancelar restaura el último diseño guardado; Mostrar todos vuelve a agregar todos los widgets autorizados del catálogo.
- Tras guardar se recarga el dashboard para solicitar datos de nuevos widgets exclusivamente desde el backend.

## Instalación

Reemplazar `src/components/dashboard/custom-dashboard.tsx`. El script `scripts/check-custom-dashboard-editor.mjs` es opcional y puede ejecutarse con `node scripts/check-custom-dashboard-editor.mjs`.

No se modifica Prisma, el backend, ni `package.json`. Trabajar sobre `feature/custom-dashboard`.

## Pruebas

1. Entrar a Inicio, presionar Personalizar y comprobar panel derecho en escritorio.
2. Agregar widget con +; debe desaparecer del catálogo y aparecer en el dashboard.
3. Arrastrar un widget sobre otro usando el asa; debe cambiar el orden. Probar también las flechas.
4. Cambiar tamaño, quitar, Cancelar; se debe recuperar el diseño anterior.
5. Editar, Guardar, refrescar; debe persistir el orden y tamaño.
6. Cambiar de usuario/empresa y comprobar aislamiento.
7. Revocar permisos o deshabilitar módulos y comprobar que los widgets no autorizados nunca se listan ni se consultan.
8. Probar tema claro, oscuro, viewport celular y teclado.

## Nota

El arrastre nativo está orientado a escritorio. En dispositivos táctiles se usan los controles accesibles Subir/Bajar; un arrastre táctil completo requeriría integración de una biblioteca de gestos como dnd-kit. Esta solución no instala esa dependencia y preserva el lockfile actual.
