# Fase 2 — Modelado de Procesos (BPMN Ready)

> [!NOTE]
> Este documento detalla la lógica operativa de los tres procesos de negocio inmobiliarios fundamentales soportados por InmoSmart CRM. La información está estructurada para ser fácilmente trasladable a diagramas BPMN 2.0 y se vincula con los componentes del código fuente.

---

## 1. Proceso 1: Captación de Cliente Potencial (Lead Capturing)

### Ficha del Proceso:
*   **Actor Principal:** Cliente / Chatbot (InmoBot) / Asesor Inmobiliario.
*   **Evento de Inicio:** El cliente potencial inicia una conversación en el chatbot o un asesor lo registra manualmente en el sistema.
*   **Entradas:** Nombre, correo, teléfono, presupuesto, ciudad de interés, tipo de operación (Venta o Alquiler).
*   **Salidas:** Lead registrado con estado inicial, asignación a un asesor inmobiliario responsable y cálculo de Lead Scoring (`IA-02`).
*   **Reglas de Negocio Aplicadas:**
    *   **Completitud de Datos:** Si el lead tiene correo y teléfono, recibe mayor puntuación de scoring.
    *   **Calificación Inicial (IA):** Clasificación automática en *Frío*, *Tibio* o *Caliente* según los parámetros evaluados por [aiService.ts:L71](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L71).

### Secuencia de Tareas y Gateways:
1.  **Captura de Datos:** El sistema recibe la información de contacto y preferencias.
2.  **Gateway "¿Vía Chatbot?":**
    *   *Sí:* El Chatbot ([ChatbotPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/ChatbotPage.tsx)) procesa el mensaje de texto, recomienda propiedades por afinidad ([aiService.ts:L6](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L6)) e inserta el cliente en el CRM.
    *   *No:* El Asesor lo registra manualmente en [ClientsPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/ClientsPage.tsx).
3.  **Ejecutar Scoring:** El sistema calcula el puntaje mediante `calculateLeadScoring` para determinar la prioridad del cliente.
4.  **Asignación de Asesor:** Se asigna un asesor inmobiliario responsable (por defecto, el usuario autenticado que realiza la captación o un asesor activo).
5.  **Crear Oportunidad Inicial:** Se abre un trato comercial en la etapa de "Prospecto" dentro del pipeline comercial.

### Diagrama del Proceso (Captación):
```mermaid
graph TD
    Start([Inicio: Cliente Potencial Detectado]) --> DecisionCanal{"¿Canal de Entrada?"}
    DecisionCanal -- "Chatbot (InmoBot)" --> ChatbotTask["Procesar texto y buscar coincidencias (IA-03)"]
    ChatbotTask --> RecommendationTask["Recomendar propiedades por afinidad (IA-01)"]
    RecommendationTask --> RegisterClient["Insertar cliente en el CRM"]
    
    DecisionCanal -- "Registro Manual" --> ManualTask["Asesor ingresa datos del cliente"]
    ManualTask --> RegisterClient
    
    RegisterClient --> ScoringTask["Calcular Lead Scoring (IA-02)"]
    ScoringTask --> AssignAdvisor["Asignar Asesor Responsable"]
    AssignAdvisor --> CreateDeal["Crear Oportunidad en Pipeline (Prospecto)"]
    CreateDeal --> End([Fin: Lead Asignado y Calificado])
```

---

## 2. Proceso 2: Gestión de Visita Inmobiliaria (Property Visit Management)

### Ficha del Proceso:
*   **Actor Principal:** Asesor Inmobiliario y Cliente.
*   **Evento de Inicio:** El cliente calificado solicita conocer físicamente una propiedad en el catálogo.
*   **Entradas:** ID de Cliente, ID de Propiedad, Fecha de la visita, Hora del bloque (formato HH:MM).
*   **Salidas:** Registro de visita en estado "Programada", notificación visual y actualización de la etapa del lead en el pipeline.
*   **Reglas de Negocio Aplicadas:**
    *   **RN-02 (Estado del Inmueble):** Solo se pueden agendar visitas en propiedades con estado "Disponible" ([useStore.ts:L251](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L251)).
    *   **RN-05 (Colisión Horaria):** Bloquear el registro si la propiedad ya tiene otra visita en la misma hora (margen de 60 min) o si el asesor responsable tiene otra visita asignada a esa misma hora ([businessRules.ts:L7](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/businessRules.ts#L7)).
    *   **Avanzar Pipeline:** Si la oportunidad del cliente está en etapas "Prospecto" o "Contactado", avanza automáticamente a "Visita Programada" ([useStore.ts:L269](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L269)).

### Secuencia de Tareas y Gateways:
1.  **Solicitar Cita:** El asesor selecciona el cliente, inmueble, fecha y hora en [VisitsPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/VisitsPage.tsx).
2.  **Gateway "¿Propiedad Disponible? (RN-02)":**
    *   *No:* Se rechaza el agendamiento.
3.  **Gateway "¿Hay Colisión en Agenda? (RN-05)":**
    *   *Sí:* Se muestra mensaje de alerta con la justificación del conflicto y se cancela la creación.
4.  **Confirmar Cita:** Se crea la visita con estado "Programada" en el store.
5.  **Ejecutar Visita:** Ocurre el encuentro físico.
6.  **Actualizar Estado:** El asesor marca la visita como "Realizada" (aumentando el Lead Scoring) o "Cancelada".

### Diagrama del Proceso (Visitas):
```mermaid
graph TD
    Start([Inicio: Solicitud de Visita]) --> CheckAvailability{"¿Inmueble Disponible? (RN-02)"}
    CheckAvailability -- "No" --> RejectVisit["Mostrar alerta y abortar"]
    CheckAvailability -- "Sí" --> CheckCollision{"¿Conflicto de Horario? (RN-05)"}
    
    CheckCollision -- "Sí" --> RejectVisit
    CheckCollision -- "No" --> ScheduleVisit["Registrar Visita como 'Programada'"]
    
    ScheduleVisit --> UpdatePipeline["Avanzar etapa del pipeline a 'Visita Programada'"]
    UpdatePipeline --> ConductVisit["Realizar Visita física"]
    ConductVisit --> UpdateStatus{"¿Se concretó la visita?"}
    
    UpdateStatus -- "Sí (Realizada)" --> MarkRealizada["Marcar como 'Realizada' y aumentar Lead Score"]
    UpdateStatus -- "No (Cancelada)" --> MarkCancelada["Marcar como 'Cancelada'"]
    
    MarkRealizada --> End([Fin: Historial de Visita Registrado])
    MarkCancelada --> End
    RejectVisit --> End
```

---

## 3. Proceso 3: Cierre de Venta o Arrendamiento (Deal Closure)

### Ficha del Proceso:
*   **Actor Principal:** Asesor Inmobiliario, Gerente Comercial y Cliente.
*   **Evento de Inicio:** El cliente decide proceder con la compra o el arriendo de la propiedad visitada.
*   **Entradas:** ID de Oportunidad, precio acordado, tipo de operación, fecha de inicio.
*   **Salidas:** Contrato firmado, oportunidad marcada como "Cerrado Ganado", inmueble marcado como "Vendida" o "Alquilada", comisiones calculadas y registradas.
*   **Reglas de Negocio Aplicadas:**
    *   **RN-03 (Contrato Requerido para Cierre):** Para avanzar la oportunidad a la etapa final de "Cerrado Ganado", es obligatorio contar con un contrato asociado en estado "Firmado" ([useStore.ts:L206](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L206)).
    *   **RN-09 (Cálculo de Comisiones):** En ventas, calcular 3% del precio final. En arrendamiento, 100% de la primera mensualidad ([businessRules.ts:L47](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/businessRules.ts#L47)).
    *   **Cascada de Cierre:** Al firmar el contrato, la propiedad cambia de estado a "Vendida" o "Alquilada" y todas sus otras visitas programadas activas se cancelan automáticamente en cascada ([useStore.ts:L370](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L370)).

### Secuencia de Tareas y Gateways:
1.  **Redactar Borrador:** El asesor inicia la redacción del contrato en [ContractsPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/ContractsPage.tsx) (estado inicial: "Borrador").
2.  **Calcular Comisión (RN-09):** El sistema calcula dinámicamente la comisión a cobrar.
3.  **Firma de Contrato:** Las partes revisan y firman legalmente el documento en el CRM, cambiando el estado del contrato a "Firmado".
4.  **Gateway "¿Firma Completada?":**
    *   *Sí (Firmado):* Se ejecuta la cascada de cierre:
        *   Cambiar la oportunidad a "Cerrado Ganado" (cumpliendo `RN-03`).
        *   Cambiar el inmueble a "Vendida" o "Alquilada" (imposibilitando nuevos tratos).
        *   Cancelar otras visitas pendientes sobre ese inmueble.
    *   *No (Cancelado):* Se devuelve la oportunidad y el cliente a la etapa de "Negociación" y el inmueble vuelve a quedar disponible.

### Diagrama del Proceso (Cierre):
```mermaid
graph TD
    Start([Inicio: Oferta Comercial Aceptada]) --> DraftContract["Redactar Borrador de Contrato (Borrador)"]
    DraftContract --> CalcComision["Calcular comisión de negocio (RN-09)"]
    CalcComision --> SendForSignature["Poner contrato 'Pendiente de Firma'"]
    
    SendForSignature --> SignDecision{"¿Se concreta la firma?"}
    
    SignDecision -- "No (Cancelado)" --> RevertStatus["Revertir inmueble a 'Disponible' y trato a 'Negociación'"]
    RevertStatus --> End([Fin: Trato no Exitoso])
    
    SignDecision -- "Sí (Firmado)" --> MarkContractSigned["Actualizar contrato a estado 'Firmado'"]
    MarkContractSigned --> CascadeOpps["Avanzar Oportunidad a 'Cerrado Ganado' (RN-03)"]
    CascadeOpps --> CascadeProps["Cambiar estado del inmueble a Vendida/Alquilada"]
    CascadeProps --> CancelOtherVisits["Cancelar visitas pendientes en el inmueble automáticamente"]
    CancelOtherVisits --> UpdateKPIs["Actualizar KPIs ejecutivos (Revenue, Win Rate, etc.)"]
    UpdateKPIs --> EndSuccess([Fin: Cierre Exitoso Completado])
```

---
**Firmado y validado metodológicamente:**
*   [x] **Fase 2 Completada**
