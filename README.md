# Yacaré

**Yacaré** es una plataforma SaaS multiempresa pensada para centralizar y simplificar la gestión de negocios.

Permite administrar clientes, productos, servicios, stock, recursos, packs, presupuestos y operaciones desde un mismo sistema, manteniendo una base flexible que pueda adaptarse a distintos rubros.

> **Tu negocio, en equilibrio.**

---

## Estado actual

**Versión actual: `v0.0.7`**

El proyecto se encuentra en etapa de construcción del primer MVP funcional.

Actualmente se encuentran implementados los módulos base necesarios para recorrer el flujo:

```text
Catálogo
↓
Recursos
↓
Packs
↓
Presupuestos
↓
Operaciones
```

---

## Funcionalidades actuales

### Autenticación y multiempresa

- Inicio de sesión.
- Gestión de sesión.
- Soporte multiempresa.
- Selección de empresa activa.
- Separación de información por `companyId`.

---

### Catálogo

Gestión unificada de:

- Productos.
- Servicios.
- Categorías.
- Costos.
- Precios.
- Unidades.
- Estado activo/inactivo.

Los productos pueden configurarse opcionalmente para controlar stock.

---

### Stock

- Registro de movimientos.
- Ingresos.
- Egresos.
- Ajustes.
- Stock inicial.
- Historial de movimientos.

El módulo continuará evolucionando para integrarse con la ejecución de Operaciones.

---

### Importación masiva

Permite cargar información del catálogo mediante archivos estructurados para agilizar la configuración inicial de una empresa.

---

### Clientes

Gestión de clientes con información como:

- Nombre.
- Razón social.
- CUIT / identificación fiscal.
- Email.
- Teléfono.
- Dirección.
- Ciudad.
- Notas.

Los clientes pertenecen siempre a una empresa.

---

### Recursos

Los recursos representan elementos internos necesarios para prestar un servicio o ejecutar una operación.

Ejemplos:

- Personas.
- Equipos.
- Vehículos.
- Espacios.
- Herramientas.
- Activos internos.

Cada recurso puede tener:

- Costo.
- Precio opcional.
- Unidad.
- Capacidad.
- Cantidad disponible.

Un recurso puede representar costo interno sin necesariamente tener un precio comercial propio.

---

### Packs

Los Packs permiten crear combinaciones reutilizables de:

- Productos.
- Servicios.
- Recursos.
- Otros Packs.

Los Packs pueden contener Packs anidados y funcionan como plantillas reutilizables.

El sistema calcula recursivamente:

- Costo.
- Precio base.
- Ganancia.
- Margen.

Se evita la creación de referencias circulares entre Packs.

---

### Presupuestos

Los Presupuestos representan una propuesta comercial concreta para un cliente.

Permiten:

- Seleccionar cliente.
- Agregar productos.
- Agregar servicios.
- Agregar recursos.
- Agregar Packs.
- Utilizar Packs anidados.
- Modificar cantidades.
- Modificar costos y precios dentro del presupuesto.
- Definir un precio final comercial.
- Gestionar estados.
- Visualizar una versión comercial.
- Generar PDF.

Estados disponibles:

```text
DRAFT
SENT
ACCEPTED
REJECTED
CANCELLED
```

Los presupuestos utilizan un modelo de **snapshot**.

Cuando un producto, recurso o Pack se incorpora a un presupuesto, sus datos son copiados.

Por lo tanto:

```text
Cambiar el maestro
≠
Cambiar presupuestos existentes
```

El presupuesto conserva su propia versión de la información.

---

### Operaciones

Las Operaciones representan la ejecución real de algo que la empresa debe realizar.

Una Operación puede:

```text
Crearse manualmente
        o
Nacer desde un presupuesto aceptado
```

Esto permite cubrir distintos escenarios.

Ejemplos:

```text
Catering
→ Evento

Ferretería
→ Venta / Pedido

Alquiler
→ Reserva / Alquiler

Empresa de servicios
→ Servicio / Instalación

Uso interno
→ Mantenimiento / Trabajo interno
```

El cliente es opcional, permitiendo operaciones como ventas rápidas de mostrador o tareas internas.

#### Estados operativos

```text
DRAFT
PLANNED
IN_PREPARATION
IN_PROGRESS
COMPLETED
CANCELLED
```

El flujo principal es:

```text
Borrador
↓
Planificada
↓
En preparación
↓
En curso
↓
Completada
```

Una operación también puede cancelarse.

#### Composición

Una Operación puede contener:

- Productos.
- Servicios.
- Recursos.
- Packs.
- Packs anidados.

Al igual que los Presupuestos, las Operaciones utilizan snapshots independientes.

```text
Pack maestro
↓
Snapshot del Presupuesto
↓
Snapshot de la Operación
```

Cada nivel conserva su propia versión.

Modificar posteriormente el Pack o el Presupuesto original no altera automáticamente una Operación existente.

#### Necesidades operativas

El sistema consolida automáticamente lo necesario para ejecutar la operación:

```text
Productos
Servicios
Recursos
Costo estimado
```

Las cantidades consideran Packs y Subpacks de forma recursiva.

Esto prepara la base para futuras funcionalidades como:

- Reserva de stock.
- Movimientos automáticos.
- Asignación de recursos.
- Detección de conflictos.
- Costos reales.

#### Vista operativa

Cada Operación posee una hoja operativa que puede utilizarse internamente.

Incluye:

- Cliente.
- Tipo de operación.
- Estado.
- Fechas.
- Ubicación.
- Presupuesto de origen.
- Productos necesarios.
- Servicios necesarios.
- Recursos necesarios.
- Costo estimado.
- Notas internas.

También puede:

- Imprimirse.
- Exportarse a PDF.

---

## Conceptos principales

### Producto

Bien vendible o consumible.

Ejemplos:

```text
Bebida
Silla
Tornillo
Caja
Materia prima
```

---

### Servicio

Prestación comercial suficientemente atómica.

Ejemplos:

```text
Instalación
Animación
Transporte
Asesoramiento
```

---

### Recurso

Elemento interno necesario para realizar una actividad.

Ejemplos:

```text
Bartender
Camión
Horno
Taladro
Salón
```

---

### Pack

Combinación reutilizable de productos, servicios, recursos y otros Packs.

Funciona como una plantilla.

---

### Presupuesto

Instancia comercial editable creada para un cliente determinado.

Es un snapshot independiente del maestro.

---

### Operación

Representa la ejecución real.

Puede originarse desde un presupuesto o crearse directamente.

```text
Presupuesto
→ Qué ofrecemos y a qué precio

Operación
→ Qué tenemos que hacer para cumplirlo
```

---

## Arquitectura

El proyecto utiliza inicialmente una arquitectura de **monolito modular**.

```text
src/
├── app/
├── components/
├── modules/
├── lib/
└── generated/
```

La lógica de negocio se mantiene separada de las vistas y de los endpoints.

Ejemplo:

```text
src/modules/
├── catalog/
├── clients/
├── resources/
├── packs/
├── quotes/
└── operations/
```

---

## Stack tecnológico

- Next.js
- React
- TypeScript
- PostgreSQL
- Prisma
- Tailwind CSS
- Better Auth
- React PDF
- Docker

---

## Principio multiempresa

Toda información de negocio pertenece a una empresa.

```text
User
↓
CompanyUser
↓
Company
↓
Datos de negocio
```

Los accesos a información se validan utilizando la empresa activa.

---

## Flujo actual del sistema

```text
Login
↓
Empresa activa
↓
Clientes
↓
Catálogo
↓
Recursos
↓
Packs
↓
Presupuesto
↓
Vista comercial
↓
PDF
↓
Aceptación
↓
Operación
↓
Vista de necesidades
↓
Confirmación
↓
Hoja operativa / PDF
```

---

## Próximos pasos

Las siguientes etapas del proyecto apuntan a conectar Operaciones con la ejecución real.

Entre las funcionalidades previstas se encuentran:

- Reserva y consumo de stock.
- Movimientos de stock desde Operaciones.
- Asignación de recursos.
- Control de disponibilidad.
- Costos reales.
- Configuración de empresa.
- Reportes iniciales.
- Mejoras generales de UX.
- Validaciones y estabilización.

---

## Versionado

El proyecto utiliza versionado semántico.

```text
v0.0.x
```

corresponde a versiones incrementales durante la construcción inicial.

```text
v0.1.0
```

quedará reservado para el primer MVP suficientemente estable y completo para ser utilizado en un piloto real.

---

## Yacaré

**Tu negocio, en equilibrio.**