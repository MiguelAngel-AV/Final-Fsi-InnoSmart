# Fase 4 — Construcción de SPECs (Especificaciones SDD)

> [!NOTE]
> Este documento representa la base del enfoque Spec Driven Development (SDD). Contiene las fichas técnicas formales de especificación (Business, Functional, Technical e AI SPECs) y la Matriz de Trazabilidad consolidada que conecta el negocio, las especificaciones y el código fuente.

---

## 1. Business SPEC (BS-01)

*   **SPEC ID:** `BS-01`
*   **Nombre:** pipeline_comercial_comisiones
*   **Objetivo:** Centralizar el embudo de ventas en 7 etapas visuales y automatizar el cálculo de comisiones comerciales para maximizar el retorno de inversión (ROI) de la agencia.
*   **Actor Principal:** Asesor Inmobiliario / Gerente Comercial.
*   **Entradas:** Oportunidad comercial (Cliente, Propiedad de interés, Presupuesto del trato, Etapa inicial).
*   **Flujo Principal:**
    1.  El Asesor crea una oportunidad comercial asociada a un cliente y una propiedad disponible en el pipeline.
    2.  El Asesor progresa el trato de forma visual en la vista Kanban arrastrando las tarjetas.
    3.  Al llegar a la etapa "Negociación", el Asesor redacta el borrador del contrato. El sistema calcula automáticamente la comisión esperada (`RN-09`).
    4.  Al registrar la firma digital del contrato (estado "Firmado"), el trato comercial pasa a "Cerrado Ganado" (`RN-03`), el inmueble se inhabilita, y se actualiza el Revenue global en el Dashboard.
*   **Reglas de Negocio Aplicadas:** `RN-03` (contrato firmado obligatorio), `RN-07` (reversión si se cancela), `RN-09` (cálculo 3% o 100% de renta), `RN-10` (autoría del asesor).
*   **Salidas Esperadas:** KPIs de ventas actualizados dinámicamente, comisión calculada registrada en el contrato y visualización en tiempo real.
*   **Casos Alternos:** Si la venta no se concreta y el contrato pasa a "Cancelado", la oportunidad se revierte automáticamente a "Negociación" y la propiedad a "Disponible".
*   **Validaciones:**
    *   No se puede mover un trato a "Cerrado Ganado" si no tiene un contrato firmado asociado.
    *   No se puede crear una oportunidad sobre una propiedad que no esté disponible.
*   **Riesgos:** Redondeos inconsistentes en comisiones de propiedades de alto valor (mitigado usando redondeo matemático `Math.round`).
*   **Criterios de Aceptación:**
    *   La columna "Cerrado Ganado" solo acepta tratos con contratos firmados.
    *   El total financiero por columna Kanban debe actualizarse instantáneamente al arrastrar tarjetas.

---

## 2. Functional SPEC (FS-01)

*   **SPEC ID:** `FS-01`
*   **Nombre:** agenda_visitas_integridad
*   **Objetivo:** Controlar el registro y la programación de visitas físicas evitando conflictos horarias entre asesores y manteniendo la integridad referencial de los datos.
*   **Actor Principal:** Asesor Inmobiliario.
*   **Entradas:** ID de Cliente, ID de Propiedad, Fecha de cita, Hora del bloque, Observaciones.
*   **Flujo Principal:**
    1.  El Asesor selecciona un cliente interesado y un inmueble del catálogo de propiedades disponibles en el módulo de Visitas.
    2.  Ingresa la fecha y hora deseada.
    3.  El sistema ejecuta la comprobación de colisiones de horarios para el asesor y para la propiedad en el día especificado.
    4.  Si no hay conflictos, registra la visita con estado "Programada" y, si aplica, avanza el trato en el pipeline a la etapa "Visita Programada".
*   **Reglas de Negocio Aplicadas:** `RN-02` (inmueble disponible), `RN-04` (restricciones de borrado por rol), `RN-05` (colisión horaria de 60 min), `RN-06` (firma en cascada).
*   **Salidas Esperadas:** Registro de visita guardado en la agenda local del asesor, y registro de historial en la ficha del cliente.
*   **Casos Alternos:** El asesor puede cambiar el estado de la visita a "Realizada" (gatilla aumento en el score de lead) o "Cancelada" (libera el bloque horario).
*   **Validaciones:**
    *   El sistema calcula la diferencia absoluta de minutos entre la nueva cita y las existentes para la misma propiedad o el mismo asesor en esa fecha; si es menor a 60, bloquea el registro.
    *   Bloquear la eliminación de clientes que posean visitas pendientes o tratos activos en el pipeline (`RN-04`).
*   **Riesgos:** Diferencias horarias o fechas mal formateadas (mitigado usando cadenas de texto locales `YYYY-MM-DD` y validando minutos absolutos en un formateador central).
*   **Criterios de Aceptación:**
    *   Al agendar una visita que colisiona, se muestra un Toast flotante de tipo "Error" con el motivo exacto del conflicto (asesor ocupado o propiedad ocupada).

---

## 3. Technical SPEC (TS-01)

*   **SPEC ID:** `TS-01`
*   **Nombre:** estado_global_typescript
*   **Objetivo:** Estructurar la arquitectura del estado de la aplicación mediante la separación de responsabilidades y tipos fuertemente tipados para garantizar la escalabilidad a bases de datos relacionales en el futuro.
*   **Actor Principal:** Sistema / Desarrollador.
*   **Entradas:** Mutaciones de estado en el cliente (acciones del store Zustand).
*   **Flujo Principal:**
    1.  El store Zustand ([useStore.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts)) centraliza la Mock Data cargando en memoria las entidades de Clientes, Propiedades, Visitas, Contratos y Usuarios.
    2.  Las vistas de React importan los selectores reactivos del store para pintar la información.
    3.  Las operaciones CRUD se realizan invocando funciones del store (ej. `addClient`, `addVisit`, `updateContractStatus`).
    4.  Las funciones de negocio internas validan las reglas (`RN-`) antes de retornar éxito o error e impactar el estado en memoria.
*   **Reglas de Negocio Aplicadas:** Consistencia relacional y reactividad de estados.
*   **Salidas Esperadas:** Interfaz reactiva al instante sin recarga de página y sincronización en cascada de los módulos.
*   **Casos Alternos:** Opción de reseteo completo (`resetAllData`) para reestablecer la base de datos ficticia a su estado original de mocks.
*   **Validaciones:**
    *   TypeScript compila sin errores de tipo usando interfaces declaradas en [types/index.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/types/index.ts).
*   **Riesgos:** Pérdida de estado al presionar F5 (Mitigado mediante el modo demostración y la base de mocks completa que permite reproducir cualquier escenario al instante).
*   **Criterios de Aceptación:**
    *   Cero mutaciones directas de estado fuera del store Zustand.
    *   Control centralizado de respuestas booleanas (`{ success: boolean, message: string }`) para operaciones que requieran validación comercial previa.

---

## 4. AI SPEC (AS-01)

*   **SPEC ID:** `AS-01`
*   **Nombre:** inteligencia_proptech
*   **Objetivo:** Soportar la toma de decisiones comerciales mediante algoritmos heurísticos locales que simulan razonamientos de Inteligencia Artificial para calificar leads y sugerir propiedades.
*   **Actor Principal:** Asesor Inmobiliario.
*   **Entradas:** Perfil de preferencias del cliente (presupuesto, ubicación, operación), historial de interacciones, catálogo de inmuebles disponibles.
*   **Flujo Principal:**
    1.  **AI recomendador:** Al ingresar a la ficha de propiedades de un cliente, el recomendador calcula un puntaje de afinidad en base a la coincidencia de ciudad, operación, presupuesto e infraestructura.
    2.  **Lead Scoring:** El sistema evalúa al cliente dinámicamente, asignando un nivel (Frío, Tibio, Caliente) en base a su nivel de completitud de datos y visitas reales completadas.
    3.  **Predicción de cierre:** El pipeline calcula la probabilidad porcentual del trato en base a su etapa actual y bonificaciones de visitas realizadas.
*   **Reglas de Negocio Aplicadas:** `RN-08` (recálculo dinámico de scoring).
*   **Salidas Esperadas:** Coincidencia de afinidad (%), explicación narrativa del recomendador, nivel de scoring del lead y probabilidad de cierre comercial del trato.
*   **Casos Alternos:** Clientes recién creados sin historial se precalifican automáticamente con score base e indicador de prioridad "Frío".
*   **Validaciones:**
    *   Los scores deben acotarse estrictamente entre 10% y 100% para evitar inconsistencias visuales en barras de progreso.
*   **Riesgos:** Sesgos heurísticos por presupuesto (Mitigado permitiendo un margen de tolerancia del 10% y 20% en el recomendador de propiedades con asignación de puntajes proporcionales).
*   **Criterios de Aceptación:**
    *   Las propiedades sugeridas para el cliente en [PropertiesPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/PropertiesPage.tsx) deben aparecer ordenadas de mayor a menor afinidad de forma estricta.

---

## 5. Matriz de Trazabilidad Consolidada

Esta matriz garantiza la conexión directa entre los requerimientos funcionales (`RF`), las especificaciones del diseño (`SPEC`), las reglas comerciales del negocio (`RN`) y los archivos e interfaces del código de InmoSmart CRM.

| Código RF | SPEC ID | Regla de Negocio (RN) | Archivo / Componente en el Código | Resultado Esperado en el Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **RF-01** (Dashboard) | `BS-01` | - | [DashboardPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/DashboardPage.tsx) | KPIs y sumatorias en pantalla actualizadas en tiempo real desde Zustand. |
| **RF-05** (Pipeline) | `BS-01` | `RN-03` | [PipelinePage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/PipelinePage.tsx) | Tablero Kanban interactivo que bloquea el cierre ganado si no hay firma de contrato. |
| **RF-06** (Visitas) | `FS-01` | `RN-02`, `RN-05` | [VisitsPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/VisitsPage.tsx) | Alerta e impide la reserva de citas superpuestas (colisiones) en propiedades o asesores. |
| **RF-07** (Contratos) | `BS-01` | `RN-06`, `RN-07`, `RN-09` | [ContractsPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/ContractsPage.tsx) | Redacta borradores, calcula comisiones al 3% o 100%, y cancela visitas en cascada al firmar. |
| **RF-08** (Sesión) | `TS-01` | - | [Header.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/components/shared/Header.tsx) | Select selector de usuario activo que cambia el rol (Admin, Gerente, Asesor) de inmediato. |
| **RF-IA-01** (Match) | `AS-01` | - | [aiService.ts:L6](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L6) | Lista ordenada de inmuebles de interés para el cliente con su porcentaje y detalle. |
| **RF-IA-02** (Scoring)| `AS-01` | `RN-08` | [aiService.ts:L71](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L71) | Temperatura de cliente (Frío, Tibio, Caliente) en la ficha del lead con factores explicativos. |
| **RF-IA-05** (Cierre) | `AS-01` | - | [aiService.ts:L198](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L198) | Probabilidad porcentual estimada e indicación de motivos al abrir detalles del trato. |
| **RF-IA-06** (Acción) | `AS-01` | - | [aiService.ts:L247](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L247) | Texto de sugerencia y guion de contacto comercial pre-redactado para copiar al portapapeles. |

---
**Firmado y validado metodológicamente:**
*   [x] **Fase 4 Completada**
