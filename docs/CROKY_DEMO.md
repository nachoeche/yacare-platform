# P3.46 — Croky: asistente de demostración

## Alcance
- Panel flotante visible dentro del Dashboard autenticado.
- Apertura, cierre, Escape, enfoque de texto, reinicio de conversación.
- Respuestas de ayuda predefinidas sobre las funciones de Yacaré, con enlaces hacia los módulos pertinentes.
- Preguntas sugeridas según la ruta activa.
- Estética Yacaré, compatible con tokens de claro/oscuro.
- Los mensajes solo existen en memoria del navegador mientras el componente está montado.

## Limitaciones explícitas
- **No es todavía un modelo de IA**. La interfaz está preparada para reemplazar el motor de respuestas local por un endpoint LLM autenticado.
- No consulta datos de la empresa, no realiza operaciones y no promete conexión real con ARCA o terceros.
- Los enlaces respetan la protección de ruta existente, pero para una futura versión AI los módulos/acciones ofrecidos deben filtrarse por RBAC y CompanyModule también en el backend.
- No enviar datos personales ni secretos al chat de demostración. El campo no transmite datos a ningún servicio.

## Archivo diferencial
- `src/components/croky/croky-assistant.tsx`: nuevo componente.
- `src/app/dashboard/layout.tsx`: montaje global sobre la base conocida de P3.41 (revisar cambios locales recientes antes de sobrescribir).

## Pruebas
1. Entrar a `/dashboard`, abrir/cerrar Croky y usar Escape.
2. Escribir sobre presupuestos, stock, ARCA y verificar respuestas orientativas.
3. Abrir cada ruta del sistema y probar preguntas sugeridas diferentes.
4. Cambiar entre Dark/Light, inspeccionar móvil.
5. Cerrar sesión y comprobar que el asistente no aparece en `/login`.
6. Confirmar en Network que el chat no hace llamadas a API.

## Siguiente fase sugerida
Agregar un endpoint autenticado para IA real, recuperación segura de contexto por empresa, controles RBAC, registros sin contenido sensible y políticas de límites/uso por empresa.
