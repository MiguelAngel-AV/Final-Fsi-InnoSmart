# Fase 13 — Casos de Prueba y Validación

> [!NOTE]
> Este documento detalla la suite de pruebas funcionales diseñada para verificar el correcto comportamiento de InmoSmart CRM. Contiene casos de prueba positivos, negativos y límites estructurados con ID, módulo, escenario, entrada, resultado y estado esperado.

---

## 1. Módulo: Pipeline Comercial y Cierre (Vista Kanban)

### TC-PL-01: Progresión Regular de Etapa Comercial (Caso Positivo)
*   **TEST ID:** `TC-PL-01`
*   **Módulo:** Pipeline Comercial
*   **Escenario:** Arrastrar una oportunidad de la columna "Prospecto" a la columna "Contactado".
*   **Entrada:** Trato `opp-1` (actualmente en "Prospecto"), Asesor autenticado: Carlos Pérez (propietario del trato). Acción: Drag & Drop.
*   **Resultado Esperado:** La tarjeta visual se mueve a la columna "Contactado", se emite un Toast verde indicando éxito y se registra la fecha de actualización.
*   **Estado Esperado:** `opportunitiesMock` contiene `stageId: 'Contactado'` para el elemento `opp-1`.

### TC-PL-02: Bloqueo de Cierre Ganado sin Contrato Firmado (Caso Negativo)
*   **TEST ID:** `TC-PL-02`
*   **Módulo:** Pipeline Comercial
*   **Escenario:** Intentar arrastrar una oportunidad a la etapa "Cerrado Ganado" cuando no hay ningún contrato firmado asociado en el store (`RN-03`).
*   **Entrada:** Trato `opp-2` (en etapa "Negociación") sin ningún contrato firmado. Acción: Drag & Drop a la columna "Ganado 🎉".
*   **Resultado Esperado:** La interfaz bloquea la inserción en la columna final, devuelve la tarjeta a la columna "Negociación" y muestra una alerta Toast roja: *"Para cerrar una venta exitosamente (Cerrado Ganado), debe existir un contrato firmado asociado."*
*   **Estado Esperado:** La oportunidad `opp-2` mantiene su `stageId` original como `'Negociación'`.

### TC-PL-03: Redacción de Contrato y Cálculo de Comisión (Caso Límite)
*   **TEST ID:** `TC-PL-03`
*   **Módulo:** Gestión de Contratos
*   **Escenario:** Generar un borrador de contrato para una venta y calcular la comisión al 3% exacto del precio final (`RN-09`).
*   **Entrada:** Precio de venta de la propiedad: $400,000,000 COP. Tipo de contrato: Venta. Acción: Guardar borrador.
*   **Resultado Esperado:** Se calcula un cobro de comisión de $12,000,000 COP de forma automática y se pre-completan las cláusulas comerciales.
*   **Estado Esperado:** `contracts` contiene un nuevo registro con `comisionCalculada: 12000000` y `estadoFirma: 'Borrador'`.

### TC-PL-04: Firma de Contrato y Actualización en Cascada (Caso Positivo / Límite)
*   **TEST ID:** `TC-PL-04`
*   **Módulo:** Gestión de Contratos
*   **Escenario:** Cambiar el estado de un contrato a "Firmado" desencadenando el flujo de cierre automático en cascada (`RN-06`).
*   **Entrada:** Contrato `con-1` (asociado a `opp-1` sobre la propiedad `prop-1`). Acción: Clic en "Marcar como Firmado".
*   **Resultado Esperado:** 
    1.  El contrato cambia a "Firmado".
    2.  La oportunidad `opp-1` y el cliente asociado pasan automáticamente a "Cerrado Ganado".
    3.  El inmueble `prop-1` cambia a estado "Vendida".
    4.  Cualquier visita agendada pendiente a `prop-1` se cancela en cascada.
*   **Estado Esperado:** `contracts` (`estadoFirma: 'Firmado'`), `opportunities` (`stageId: 'Cerrado Ganado'`), `properties` (`estado: 'Vendida'`).

---

## 2. Módulo: Agenda de Visitas

### TC-VI-01: Colisión Horaria por Inmueble Ocupado (Caso Negativo)
*   **TEST ID:** `TC-VI-01`
*   **Módulo:** Agenda de Visitas
*   **Escenario:** Registrar una nueva visita en un bloque horario que ya está reservado para el mismo inmueble (`RN-05`).
*   **Entrada:** Visita existente: Propiedad `prop-3`, Fecha: `2026-06-10`, Hora: `10:00`. Nueva visita propuesta: Propiedad `prop-3`, Fecha: `2026-06-10`, Hora: `10:30` (diferencia de 30 min, menor al margen de 60 min).
*   **Resultado Esperado:** El sistema bloquea el guardado en el store y muestra un mensaje en pantalla: *"La propiedad ya tiene una visita programada a las 10:00 por otro asesor."*
*   **Estado Esperado:** El arreglo de `visits` no añade ningún registro nuevo y conserva su cantidad previa.

### TC-VI-02: Colisión Horaria por Asesor Ocupado (Caso Negativo / Límite)
*   **TEST ID:** `TC-VI-02`
*   **Módulo:** Agenda de Visitas
*   **Escenario:** Registrar una visita para un asesor en una hora donde ya está asignado a otra propiedad (`RN-05`).
*   **Entrada:** Visita existente: Asesor `usr-3` (Carlos Pérez) a las `15:00` en `prop-1`. Nueva visita propuesta: Asesor `usr-3` a las `15:45` en `prop-2` (diferencia de 45 min).
*   **Resultado Esperado:** El sistema bloquea la transacción y muestra el Toast de error: *"El asesor ya tiene la visita programada a las 15:00."*
*   **Estado Esperado:** No se crea la visita en la agenda del asesor.

---

## 3. Módulo: Seguridad y Control de Acceso (RBAC)

### TC-SEC-01: Bloqueo de Eliminación por Rol No Administrador (Caso Negativo)
*   **TEST ID:** `TC-SEC-01`
*   **Módulo:** Seguridad y RBAC
*   **Escenario:** Cambiar de usuario activo al rol de "Asesor Inmobiliario" e intentar eliminar una propiedad o cliente (`RN-04`).
*   **Entrada:** Usuario activo: Carlos Pérez (Asesor). Acción: Clic en el icono "Eliminar" en la ficha de un inmueble.
*   **Resultado Esperado:** El sistema no despliega el botón de eliminar o, si se ejecuta la llamada, el store intercepta el rol y rechaza la eliminación con una alerta: *"Solo administradores pueden eliminar registros."*
*   **Estado Esperado:** El registro del inmueble permanece intacto en `propertiesMock`.

### TC-SEC-02: Acceso Autorizado a Informes Ejecutivos (Caso Positivo)
*   **TEST ID:** `TC-SEC-02`
*   **Módulo:** Seguridad y RBAC
*   **Escenario:** Entrar con rol de Gerente Comercial y acceder a la sección de reportes agregados.
*   **Entrada:** Usuario activo: Andrés Mendoza (Gerente). Acción: Clic en la pestaña "Reportes" en el sidebar.
*   **Resultado Esperado:** El sidebar muestra la pestaña "Reportes", permitiendo ingresar a la página y generar el reporte narrativo de IA.
*   **Estado Esperado:** Se renderizan correctamente los gráficos de ventas y el texto generado por la IA en la vista.

---

## 4. Módulo: Inteligencia Artificial (Simulada)

### TC-AI-01: Recomendación de Propiedades por Afinidad (Caso Positivo / Límite)
*   **TEST ID:** `TC-AI-01`
*   **Módulo:** Inteligencia Artificial (IA-01)
*   **Escenario:** Solicitar recomendaciones para un cliente con preferencias y presupuesto definidos, evaluando los pesos.
*   **Entrada:** Cliente: Juan López (Preferencia: Medellín, Presupuesto: $300,000,000, Operación: Venta).
*   **Resultado Esperado:** Retorna un listado ordenado de propiedades ubicadas en Medellín en alquiler o venta, con un score de afinidad >= 40% y una explicación personalizada sobre el presupuesto.
*   **Estado Esperado:** El recomendador filtra correctamente los inmuebles que exceden hasta el 20% del presupuesto asignándoles puntajes parciales.

### TC-AI-02: Lead Scoring Dinámico (Caso Positivo)
*   **TEST ID:** `TC-AI-02`
*   **Módulo:** Inteligencia Artificial (IA-02)
*   **Escenario:** Recalcular el scoring de un cliente de "Frío" a "Caliente" tras concretarse una visita y un avance de etapa comercial.
*   **Entrada:** Cliente `cli-2` (inicialmente con score 35 - Frío). Citas completadas: 2 visitas "Realizadas". Etapa del trato: "Contrato".
*   **Resultado Esperado:** El sistema calcula los factores (+20 por datos, +50 por dos visitas, +15 por etapa), resultando en un score de 85, y actualiza el indicador a "Caliente".
*   **Estado Esperado:** El cliente en el store Zustand se actualiza con `score: 85`.

---
**Firmado y validado metodológicamente:**
*   [x] **Fase 13 Completada**
