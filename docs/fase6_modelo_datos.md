# Fase 6 — Diseño del Modelo de Datos

> [!NOTE]
> Este documento detalla el diseño del modelo lógico-relacional de datos gestionado en memoria por Zustand. Provee el diccionario de datos detallado, el Diagrama Entidad-Relación (ERD) en notación Chen/Crow's Foot y las políticas de integridad referencial del sistema.

---

## 1. Diccionario de Datos

Las interfaces del modelo de datos de InmoSmart CRM están declaradas de forma estricta en [index.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/types/index.ts). A continuación se describe el esquema lógico de cada tabla:

### 1.1 Entidad `User` (Usuarios / Asesores)
Representa al personal interno de la agencia inmobiliaria que opera el sistema.

| Nombre Campo | Tipo Dato | Restricción | Descripción |
| :--- | :--- | :---: | :--- |
| `id` | String | PK, Not Null | Identificador único del usuario (ej: `usr-1`). |
| `nombre` | String | Not Null | Nombre completo del usuario. |
| `email` | String | Not Null, Unique | Dirección de correo electrónico de acceso. |
| `rol` | String | Not Null | Rol de seguridad. Valores: `'Administrador'`, `'Gerente Comercial'`, `'Asesor Inmobiliario'`. |
| `fechaCreacion` | String (ISO) | Not Null | Fecha de alta del usuario en el sistema. |

### 1.2 Entidad `Client` (Clientes / Leads)
Representa a los clientes potenciales interesados en comprar o alquilar inmuebles.

| Nombre Campo | Tipo Dato | Restricción | Descripción |
| :--- | :--- | :---: | :--- |
| `id` | String | PK, Not Null | Identificador único del cliente (ej: `cli-1`). |
| `nombre` | String | Not Null | Nombre completo del cliente. |
| `email` | String | Not Null | Correo electrónico de contacto. |
| `telefono` | String | Not Null | Teléfono celular de contacto. |
| `presupuesto` | Number | Not Null | Presupuesto máximo disponible (USD/COP). |
| `ciudadPref` | String | Not Null | Ciudad de preferencia para el inmueble (ej: `'Bogotá'`). |
| `tipoOperacion`| String | Not Null | Tipo de negocio buscado. Valores: `'Venta'`, `'Alquiler'`. |
| `estadoLead` | String | Not Null | Etapa actual. Valores: `'Prospecto'`, `'Contactado'`, `'Visita Programada'`, `'Negociación'`, `'Contrato'`, `'Cerrado Ganado'`, `'Cerrado Perdido'`. |
| `score` | Number | Not Null | Puntuación de calificación (10 a 100) calculada por `IA-02`. |
| `fechaCreacion` | String (ISO) | Not Null | Fecha de registro inicial. |
| `fechaUltimoContacto` | String (ISO) | Not Null | Fecha de la última interacción o actualización. |

### 1.3 Entidad `Property` (Propiedades / Inmuebles)
Representa los inmuebles disponibles en el catálogo de la agencia.

| Nombre Campo | Tipo Dato | Restricción | Descripción |
| :--- | :--- | :---: | :--- |
| `id` | String | PK, Not Null | Identificador único del inmueble (ej: `prop-1`). |
| `titulo` | String | Not Null | Título comercial del aviso. |
| `descripcion` | String | Not Null | Descripción física del inmueble. |
| `tipo` | String | Not Null | Categoría. Valores: `'Apartamento'`, `'Casa'`, `'Oficina'`, `'Local Comercial'`. |
| `operacion` | String | Not Null | Tipo de negocio. Valores: `'Venta'`, `'Alquiler'`. |
| `precio` | Number | Not Null | Valor comercial del inmueble. |
| `direccion` | String | Not Null | Dirección física. |
| `ciudad` | String | Not Null | Ciudad de ubicación (ej: `'Medellín'`). |
| `area` | Number | Not Null | Área construida en metros cuadrados ($m^2$). |
| `habitaciones` | Number | Not Null | Cantidad de dormitorios. |
| `baños` | Number | Not Null | Cantidad de baños. |
| `estado` | String | Not Null | Estado físico. Valores: `'Disponible'`, `'Reservada'`, `'Vendida'`, `'Alquilada'`. |
| `asesorResponsableId` | String | FK, Not Null | Relaciona con `User.id`. Asesor a cargo de mostrarla. |
| `imagenUrl` | String | Not Null | URL simulada de la fotografía de portada. |

### 1.4 Entidad `Opportunity` (Oportunidades / Pipeline)
Representa las negociaciones comerciales en curso (fusión entre un cliente y una propiedad).

| Nombre Campo | Tipo Dato | Restricción | Descripción |
| :--- | :--- | :---: | :--- |
| `id` | String | PK, Not Null | Identificador único de la oportunidad (ej: `opp-1`). |
| `clienteId` | String | FK, Not Null | Relaciona con `Client.id`. Cliente que oferta. |
| `propiedadId` | String | FK, Not Null | Relaciona con `Property.id`. Inmueble ofertado. |
| `stageId` | String | Not Null | Columna Kanban. Valores: `'Prospecto'`, `'Contactado'`, `'Visita Programada'`, `'Negociación'`, `'Contrato'`, `'Cerrado Ganado'`, `'Cerrado Perdido'`. |
| `presupuesto` | Number | Not Null | Monto de la oferta comercial. |
| `asesorId` | String | FK, Not Null | Relaciona con `User.id`. Asesor a cargo del trato. |
| `fechaCreacion` | String (ISO) | Not Null | Fecha de apertura de la negociación. |
| `fechaActualizacion` | String (ISO) | Not Null | Fecha de último movimiento en el Kanban. |

### 1.5 Entidad `Visit` (Visitas de Agenda)
Representa las citas agendadas para mostrar un inmueble.

| Nombre Campo | Tipo Dato | Restricción | Descripción |
| :--- | :--- | :---: | :--- |
| `id` | String | PK, Not Null | Identificador único de la visita (ej: `vis-1`). |
| `clienteId` | String | FK, Not Null | Relaciona con `Client.id`. Cliente que asiste. |
| `propiedadId` | String | FK, Not Null | Relaciona con `Property.id`. Inmueble que se visita. |
| `asesorId` | String | FK, Not Null | Relaciona con `User.id`. Asesor que acompaña. |
| `fecha` | String (Date) | Not Null | Fecha de la cita (`YYYY-MM-DD`). |
| `hora` | String (Time) | Not Null | Hora de la cita en formato (`HH:MM`). |
| `estado` | String | Not Null | Estado de la cita. Valores: `'Programada'`, `'Realizada'`, `'Cancelada'`. |
| `observaciones` | String | Nullable | Comentarios del asesor tras la visita. |

### 1.6 Entidad `Contract` (Contratos comerciales)
Representa los pre-acuerdos y contratos de venta o arriendo generados.

| Nombre Campo | Tipo Dato | Restricción | Descripción |
| :--- | :--- | :---: | :--- |
| `id` | String | PK, Not Null | Identificador único del contrato (ej: `con-1`). |
| `oportunidadId` | String | FK, Not Null, Unique | Relaciona con `Opportunity.id` (Relación 1:1). |
| `tipo` | String | Not Null | Tipo de contrato. Valores: `'Venta'`, `'Arrendamiento'`. |
| `precioFinal` | Number | Not Null | Monto final de cierre de la transacción. |
| `comisionCalculada` | Number | Not Null | Valor monetario de la comisión cobrada (`RN-09`). |
| `estadoFirma` | String | Not Null | Flujo legal. Valores: `'Borrador'`, `'Pendiente de Firma'`, `'Firmado'`, `'Cancelado'`. |
| `fechaCreacion` | String (ISO) | Not Null | Fecha de redacción del borrador. |
| `fechaInicio` | String (Date) | Not Null | Fecha estipulada de vigencia o entrega. |
| `clausulas` | String | Not Null | Cláusulas contractuales y de comisión. |

---

## 2. Diagrama Entidad-Relación (ERD)

La estructura lógica de relaciones se visualiza en el siguiente diagrama de Crow's Foot:

```mermaid
erDiagram
    USER {
        string id PK
        string nombre
        string email
        string rol
        string fechaCreacion
    }
    CLIENT {
        string id PK
        string nombre
        string email
        string telefono
        number presupuesto
        string ciudadPref
        string tipoOperacion
        string estadoLead
        number score
        string fechaCreacion
        string fechaUltimoContacto
    }
    PROPERTY {
        string id PK
        string titulo
        string descripcion
        string tipo
        string operacion
        number precio
        string direccion
        string ciudad
        number area
        number habitaciones
        number baños
        string estado
        string asesorResponsableId FK
        string imagenUrl
    }
    OPPORTUNITY {
        string id PK
        string clienteId FK
        string propiedadId FK
        string stageId
        number presupuesto
        string asesorId FK
        string fechaCreacion
        string fechaActualizacion
    }
    VISIT {
        string id PK
        string clienteId FK
        string propiedadId FK
        string asesorId FK
        string fecha
        string hora
        string estado
        string observaciones
    }
    CONTRACT {
        string id PK
        string oportunidadId FK
        string tipo
        number precioFinal
        number comisionCalculada
        string estadoFirma
        string fechaCreacion
        string fechaInicio
        string clausulas
    }

    USER ||--o{ PROPERTY : "gestiona"
    USER ||--o{ OPPORTUNITY : "lidera"
    USER ||--o{ VISIT : "asiste_a"
    CLIENT ||--o{ OPPORTUNITY : "participa_en"
    CLIENT ||--o{ VISIT : "realiza"
    PROPERTY ||--o{ OPPORTUNITY : "es_negociado_en"
    PROPERTY ||--o{ VISIT : "recibe"
    OPPORTUNITY ||--o| CONTRACT : "genera"
```

---

## 3. Integridad Referencial y Restricciones Lógicas

Dado que el estado corre en memoria en Zustand, el sistema simula las restricciones típicas de una base de datos relacional (Foreign Key Constraints y Triggers en Cascada) en el archivo [useStore.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts):

1.  **Restricciones de Eliminación (Delete Constraints - `RN-04`):**
    *   *Clientes:* No se puede eliminar un cliente que tenga oportunidades activas (no cerradas) en el pipeline, o que tenga visitas con estado "Programada" pendientes.
    *   *Propiedades:* No se puede eliminar una propiedad que esté asociada a tratos comerciales activos en el pipeline, o que tenga visitas programadas registradas en el historial.
2.  **Cascada en Cierre Exitoso (Trigger de Firma - `RN-06`):**
    *   Al cambiar el estado de un contrato a "Firmado", se dispara un flujo en cascada:
        *   `Opportunity` vinculada cambia a `Cerrado Ganado`.
        *   `Client` cambia su `estadoLead` a `Cerrado Ganado`.
        *   `Property` cambia su estado a `Vendida` o `Alquilada` (impidiendo que otros asesores agenden visitas o tratos sobre ella en base a `RN-02`).
        *   `Visits` pendientes de la misma propiedad cambian automáticamente a estado `Cancelada` con la observación: *"Cancelada automáticamente debido al cierre del inmueble."*
3.  **Cascada en Cancelación (Reversión - `RN-07`):**
    *   Al cambiar el estado de un contrato a "Cancelado", se revierten los cambios: la propiedad vuelve a "Disponible", y la oportunidad y el cliente retornan a "Negociación" para reabrir el trato.

---
**Firmado y validado metodológicamente:**
*   [x] **Fase 6 Completada**
