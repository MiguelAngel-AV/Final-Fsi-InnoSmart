# Fase 3 — Definición de Requisitos e Historias de Usuario (US)

> [!NOTE]
> Este documento unifica la definición de requerimientos funcionales y no funcionales, consolida las reglas de negocio (RN) del sistema vinculándolas con la implementación en código y detalla las Historias de Usuario con sus respectivos criterios de aceptación formal.

---

## 1. Requisitos Funcionales (RF)

### Gestión de Operaciones CRM:
*   **RF-01 (Dashboard Ejecutivo):** El sistema debe mostrar un panel de control con indicadores de negocio (Revenue, Win Rate, Active Deals, Average Deal Size) calculados de forma dinámica desde los datos.
*   **RF-02 (Gráficos Interactivos):** El sistema debe renderizar visualizaciones del embudo de ventas, ventas mensuales y distribución de comisiones utilizando gráficos de Recharts.
*   **RF-03 (CRUD de Clientes):** El sistema debe permitir la creación, lectura, actualización y eliminación lógica de clientes interesados.
*   **RF-04 (CRUD de Propiedades):** El sistema debe permitir administrar el inventario de inmuebles (apartamentos, casas, oficinas y locales comerciales) detallando características físicas y estado.
*   **RF-05 (Pipeline Kanban):** El sistema debe proveer una vista Kanban de oportunidades comerciales dividida en 7 etapas de ventas, permitiendo arrastrar y soltar (drag & drop) para actualizar estados.
*   **RF-06 (Agenda de Visitas):** El sistema debe registrar visitas programadas a inmuebles, permitiendo marcar su estado como Programada, Realizada o Cancelada.
*   **RF-07 (Gestión de Contratos):** El sistema debe permitir redactar borradores de contratos (Venta o Arrendamiento) y controlar su flujo de firmas (Borrador, Pendiente de Firma, Firmado, Cancelado).
*   **RF-08 (Simulador de Sesión):** El sistema debe permitir cambiar el usuario activo para probar las políticas de seguridad y visualización basadas en roles.

### Requisitos de Inteligencia Artificial (RF-IA):
*   **RF-IA-01 (Recomendador de Propiedades):** El sistema debe sugerir hasta 3 propiedades que coincidan con las preferencias del cliente, detallando el porcentaje de afinidad y una explicación narrativa.
*   **RF-IA-02 (Lead Scoring):** El sistema debe clasificar dinámicamente a los clientes en Frío, Tibio o Caliente calculando un puntaje (0-100) según la completitud de sus datos y visitas concretadas.
*   **RF-IA-03 (Chatbot Inmobiliario):** El sistema debe incorporar un asistente conversacional (InmoBot) que simule respuestas de NLP para consultas de alquiler, compra o ciudades.
*   **RF-IA-04 (Reportes Narrativos):** El sistema debe generar un informe ejecutivo redactado por IA que comente los resultados comerciales y entregue sugerencias operativas.
*   **RF-IA-05 (Predicción de Cierre):** El sistema debe predecir la probabilidad porcentual (5% - 98%) de que un trato se cierre con éxito basándose en la etapa y las visitas físicas.
*   **RF-IA-06 (Próxima Mejor Acción):** El sistema debe recomendar la siguiente acción y proveer un guion de llamada pre-redactado para el asesor según la etapa actual del trato.

---

## 2. Requisitos No Funcionales (RNF)

*   **RNF-01 (Tiempo de Respuesta):** Todas las consultas e inserciones de datos en el cliente deben completarse en menos de 100ms debido a la arquitectura en memoria.
*   **RNF-02 (Responsividad):** La interfaz debe ser completamente adaptativa (Mobile-First) usando rejillas y layouts flexibles de Tailwind CSS.
*   **RNF-03 (Seguridad y Privacidad):** Los datos personales ficticios de los clientes deben estar protegidos en el cliente, limitando operaciones de borrado según rol.
*   **RNF-04 (Usabilidad y Estética):** El diseño debe respetar los estándares SaaS modernos (esquinas redondeadas, contrastes limpios, tipografía Inter y micro-animaciones en botones e interactivos).

---

## 3. Roles del Sistema y Matriz de Permisos (RBAC)

El CRM define capacidades específicas para los 3 roles de usuario:

| Módulo / Acción | Administrador | Gerente Comercial | Asesor Inmobiliario |
| :--- | :---: | :---: | :---: |
| **CRUD de Clientes** | Completo (Crear/Modificar/Eliminar) | Lectura y Edición parcial | Lectura y Edición de asignados |
| **CRUD de Propiedades** | Completo (Crear/Modificar/Eliminar) | Lectura y Edición | Lectura únicamente |
| **Eliminación de Registros (RN-04)** | **Sí** | No (Bloqueado) | No (Bloqueado) |
| **Actualizar Pipeline** | Sí | Sí | Sí (Solo tratos propios) |
| **Módulo de Reportes** | Sí (Acceso total) | **Sí (Acceso total)** | No (Oculto en Sidebar) |
| **Redactar y Firmar Contratos** | Sí | Sí | Sí (Solo tratos propios) |

---

## 4. Consolidado de Reglas de Negocio (RN)

> [!IMPORTANT]
> A continuación se listan las reglas comerciales obligatorias que gobiernan el comportamiento del CRM y su ubicación en el código.

*   **RN-02 (Inmueble para Tratos/Visitas):** Solo se permiten agendar visitas u oportunidades sobre propiedades cuyo estado actual sea "Disponible".
    *   *Ubicación en Código:* [PipelinePage.tsx:L98](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/PipelinePage.tsx#L98) y [useStore.ts:L251](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L251).
*   **RN-03 (Contrato para Ganar Trato):** Una oportunidad comercial solo puede cambiar a la etapa "Cerrado Ganado" si existe previamente un contrato en estado "Firmado" asociado a esa negociación.
    *   *Ubicación en Código:* [useStore.ts:L206](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L206).
*   **RN-04 (Restricción de Borrado):** Solo el rol "Administrador" tiene permisos físicos para eliminar registros de Clientes, Propiedades u Oportunidades.
    *   *Ubicación en Código:* Validaciones en [ClientsPage.tsx:L140](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/ClientsPage.tsx#L140) y [useStore.ts:L121](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L121).
*   **RN-05 (Validación de Colisión de Agenda):** No se permite programar visitas si la propiedad ya tiene otra visita agendada en un intervalo de 60 minutos, o si el asesor responsable tiene otra visita en ese mismo bloque horario.
    *   *Ubicación en Código:* [businessRules.ts:L7](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/businessRules.ts#L7).
*   **RN-06 (Firma en Cascada):** Al actualizar un contrato a estado "Firmado", el sistema debe automáticamente: (a) Pasar la oportunidad y cliente a "Cerrado Ganado", (b) Cambiar el estado de la propiedad a "Vendida" o "Alquilada", (c) Cancelar todas las visitas "Programadas" pendientes sobre esa propiedad.
    *   *Ubicación en Código:* [useStore.ts:L353](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L353).
*   **RN-07 (Reversión de Cierre):** Si un contrato firmado es "Cancelado", la propiedad asociada vuelve a estado "Disponible", y la oportunidad y cliente retornan a la etapa de "Negociación".
    *   *Ubicación en Código:* [useStore.ts:L378](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L378).
*   **RN-08 (Recálculo de Lead Scoring):** El puntaje de Lead Scoring del cliente debe recalcularse automáticamente cuando: (a) Se actualicen sus datos básicos, (b) Se complete una nueva visita, (c) Progrese de etapa en el pipeline.
    *   *Ubicación en Código:* Trigger en [useStore.ts:L105](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L105).
*   **RN-09 (Cálculo de Comisión):** El sistema calcula la comisión comercial correspondiente: 3% sobre el precio de venta en contratos de Venta, o el 100% de la primera mensualidad en contratos de Arrendamiento.
    *   *Ubicación en Código:* [businessRules.ts:L47](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/businessRules.ts#L47).
*   **RN-10 (Asignación Automática de Tratos):** Al crear una nueva oportunidad, esta se asigna automáticamente al asesor inmobiliario que se encuentra autenticado en el sistema.
    *   *Ubicación en Código:* [PipelinePage.tsx:L107](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/PipelinePage.tsx#L107).

---

## 5. Historias de Usuario (US)

### US-01: Control del Pipeline Kanban
*   **Como** Asesor Inmobiliario
*   **Quiero** visualizar mis tratos en un tablero Kanban con vista de columnas y arrastrar oportunidades entre etapas
*   **Para** tener un control visual rápido del progreso de mis ventas y priorizar el esfuerzo diario.
*   **Criterios de Aceptación:**
    *   *Dado* que tengo oportunidades activas y me encuentro en la vista de Pipeline.
    *   *Cuando* arrastro una oportunidad de la etapa "Contactado" a la etapa "Visita Programada".
    *   *Entonces* el sistema debe guardar el cambio en el store y actualizar el KPI del total estimado por columna.
    *   *Dado* que arrastro una oportunidad a la etapa "Cerrado Ganado" pero no tiene contrato firmado asociado.
    *   *Cuando* intento soltar la tarjeta en dicha columna.
    *   *Entonces* el sistema debe impedir la transición (`RN-03`), retornar la tarjeta a la columna original y disparar una alerta Toast de error indicando la restricción comercial.

### US-02: Control de Agenda de Visitas
*   **Como** Asesor Inmobiliario
*   **Quiero** registrar una visita de un cliente a una propiedad validando que no haya colisiones de agenda
*   **Para** evitar superposiciones de citas y brindar una experiencia profesional.
*   **Criterios de Aceptación:**
    *   *Dado* que existe una visita agendada a la propiedad "Casa en Cedritos" el sábado a las 10:00 AM.
    *   *Cuando* intento programar una nueva visita a esa misma propiedad para el mismo sábado a las 10:30 AM (diferencia de 30 minutos).
    *   *Entonces* el sistema debe rechazar el registro indicando la colisión por el bloque de 60 minutos de seguridad (`RN-05`).

### US-03: Informes Inteligentes Ejecutivos
*   **Como** Gerente Comercial
*   **Quiero** que el sistema genere un informe descriptivo redactado por IA sobre los KPIs del mes
*   **Para** analizar tendencias comerciales rápidamente y tomar decisiones sin procesar datos crudos manualmente.
*   **Criterios de Aceptación:**
    *   *Dado* que accedo al panel de Reportes con rol de Gerente Comercial.
    *   *Cuando* hago clic en el botón "Generar Reporte IA Narrativo".
    *   *Entonces* el sistema debe evaluar los KPIs de Revenue, Win Rate y Tratados Activos e imprimir en pantalla un informe analítico estructurado con recomendaciones de negocio en base a los umbrales definidos en `aiService.ts`.

---
**Firmado y validado de manera cruzada con el código:**
*   [x] **Fase 3 Completada**
