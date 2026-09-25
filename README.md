# Yacaré

**Tu negocio, en equilibrio.**

Yacaré es una plataforma web SaaS multiempresa orientada a centralizar y simplificar la gestión comercial y operativa de pequeñas y medianas empresas.

El sistema busca ofrecer un núcleo flexible y reutilizable para distintos rubros, permitiendo administrar clientes, productos, servicios, recursos, stock, packs, costos y presupuestos desde una misma plataforma.

La primera implementación está orientada al rubro de eventos y catering, pero la arquitectura del producto no depende de un vertical específico.

---

## Estado actual

Versión actual:

```text
v0.0.6
```

Actualmente se encuentran desarrollados los siguientes módulos:

### Autenticación y multiempresa

- Registro e inicio de sesión.
- Gestión de sesión.
- Creación automática de empresa durante el onboarding.
- Roles de usuario dentro de una empresa.
- Empresa activa.
- Separación de datos por empresa.

### Catálogo

- Gestión de productos y servicios.
- Categorías por empresa.
- SKU, unidad, costo y precio de venta.
- Activación y desactivación.
- Edición de productos y servicios.
- Productos con control de stock.

### Stock

- Registro de stock inicial.
- Ajustes manuales de stock.
- Historial de movimientos.
- Cálculo de stock actual a partir de movimientos.

### Importación masiva

- Importación de catálogo mediante Excel y CSV.
- Plantilla Excel descargable.
- Validación previa de archivos.
- Vista previa de registros.
- Detección de altas y actualizaciones mediante SKU.
- Creación automática de categorías.
- Resumen de registros creados y actualizados.

### Clientes

- Creación y edición de clientes.
- Información comercial y de contacto.
- Búsqueda.
- Activación y desactivación.
- Separación de datos por empresa.

### Recursos

- Gestión de personas, equipos, vehículos, espacios y otros recursos internos.
- Clasificación libre por tipo.
- Unidad de uso o costo.
- Costo base.
- Precio de venta opcional.
- Capacidad por unidad.
- Cantidad disponible.
- Activación y desactivación.

### Menús / Packs

- Creación y edición de packs reutilizables.
- Incorporación de productos y servicios.
- Incorporación de recursos.
- Inclusión de otros packs.
- Configuración de cantidades.
- Cálculo automático de costo estimado.
- Cálculo automático de precio base.
- Cálculo de ganancia estimada y margen.
- Cálculo recursivo para packs anidados.
- Prevención de referencias circulares.
- Activación y desactivación.

Los packs funcionan como configuraciones maestras reutilizables que luego pueden utilizarse como base para construir presupuestos.

### Presupuestos

- Creación y edición de presupuestos asociados a clientes.
- Estados de Borrador, Enviado, Aceptado, Rechazado y Cancelado.
- Incorporación de productos y servicios individuales.
- Incorporación de recursos.
- Incorporación de packs completos.
- Soporte para packs anidados.
- Edición de cantidades.
- Edición independiente de los componentes del presupuesto.
- Eliminación de ítems y grupos.
- Snapshot de los valores utilizados al momento de armar la propuesta.
- Cálculo automático de costo estimado.
- Cálculo automático de precio base.
- Cálculo de ganancia estimada y margen.
- Precio final editable.
- Confirmación del presupuesto.
- Vista comercial separada de la información interna.
- Generación y descarga de presupuestos en PDF.

Los presupuestos funcionan como una instancia independiente de los elementos maestros utilizados para construirlos.

Esto permite modificar nombres, cantidades, costos y precios dentro de un presupuesto sin alterar los productos, servicios, recursos o packs originales.

A su vez, los cambios posteriores realizados sobre los maestros no modifican presupuestos ya creados.

La vista comercial y el PDF muestran únicamente la información destinada al cliente y ocultan datos internos como costos, ganancia, margen, notas internas y recursos internos.

---

## Conceptos principales

La estructura funcional de Yacaré se apoya actualmente en los siguientes conceptos:

- **Producto:** bien vendible o consumible.
- **Servicio:** prestación comercial simple o suficientemente atómica.
- **Recurso:** persona, equipo, vehículo, espacio o activo interno necesario para prestar algo.
- **Pack:** combinación reutilizable y editable de productos, servicios, recursos y otros packs.
- **Presupuesto:** snapshot editable de una combinación para un cliente concreto.

Los packs funcionan como plantillas reutilizables, mientras que los presupuestos funcionan como instancias personalizables sin modificar los datos maestros.

---

## Arquitectura

El proyecto utiliza una arquitectura de monolito modular.

```text
src/
├── app/
├── components/
├── modules/
├── lib/
└── generated/
```

Cada empresa mantiene sus datos aislados mediante `companyId`.

---

## Stack tecnológico

- Next.js
- React
- TypeScript
- Tailwind CSS
- PostgreSQL
- Prisma ORM
- Better Auth
- React PDF

---

## Flujo actual

Actualmente Yacaré permite completar el siguiente recorrido:

```text
Ingresar
→ gestionar clientes
→ gestionar productos y servicios
→ gestionar recursos
→ crear packs reutilizables
→ crear un presupuesto
→ agregar packs o elementos individuales
→ personalizar cantidades, costos y precios
→ revisar costo, precio base, ganancia y margen
→ definir precio final
→ confirmar presupuesto
→ visualizar propuesta comercial
→ generar PDF
```

---

## Versionado

El proyecto utiliza versionado semántico.

```text
v0.0.1 - Base técnica, autenticación y multiempresa
v0.0.2 - Catálogo, Stock e Importación masiva
v0.0.3 - Clientes
v0.0.4 - Recursos
v0.0.5 - Menús / Packs
v0.0.6 - Presupuestos
```

---

## Yacaré

**Tu negocio, en equilibrio.**