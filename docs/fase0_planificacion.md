# Fase 0 — Planificación del Proyecto (InmoSmart CRM)

> [!NOTE]
> Este documento establece el marco general de planificación, el alcance y los objetivos estratégicos de InmoSmart CRM, asegurando una base sólida para el enfoque de desarrollo dirigido por especificaciones (Spec Driven Development - SDD).

---

## 1. Alcance del Proyecto

InmoSmart CRM es un sistema inteligente de gestión de relaciones con los clientes (CRM) orientado al sector inmobiliario para pequeñas y medianas empresas (PYMEs). El sistema unifica la administración de clientes, inventarios de propiedades, embudo comercial, visitas y contratos en una sola plataforma SaaS moderna.

### Qué Incluye el Alcance:
*   **Gestión de Clientes:** CRUD completo, segmentación de leads y precalificación (Lead Scoring).
*   **Gestión de Propiedades:** Catálogo de inmuebles en alquiler o venta, con filtrado avanzado y compatibilidad inteligente (Match de afinidad).
*   **Pipeline Comercial:** Vista Kanban interactiva con estados comerciales desde Prospecto hasta Cierre.
*   **Agenda de Visitas:** Calendario de programación y reprogramación con control estricto de colisiones horarias.
*   **Gestión de Contratos:** Redacción y firma digital simulada de contratos de venta y arrendamiento.
*   **Inteligencia Artificial (Simulada):** Recomendador de propiedades, scoring de prospectos, chatbot heurístico, predicción de probabilidad de cierre y próxima mejor acción sugerida.
*   **Seguridad:** Control de acceso basado en roles (RBAC) para Administradores, Gerentes y Asesores.
*   **Persistencia:** Gestión del estado del lado del cliente mediante Zustand con mock data realista en memoria.

### Qué NO Incluye el Alcance:
*   Integración con pasarelas de pago reales.
*   Conexión a bases de datos relacionales externas (PostgreSQL o Supabase) en esta fase de demostración.
*   Integración con APIs de modelos de lenguaje reales (OpenAI, Gemini API, etc.). Toda la lógica de inteligencia artificial se implementa de manera heurística sobre el frontend.

---

## 2. Objetivos

### Objetivo General:
Desarrollar un prototipo funcional de CRM Inmobiliario Inteligente bajo la metodología Spec Driven Development (SDD), mejorando la conversión y gestión de leads comerciales mediante simulaciones interactivas e inteligencia de negocio.

### Objetivos Específicos:
1.  **Centralización:** Eliminar el uso de hojas de cálculo dispersas unificando la base de datos de propiedades y clientes en un modelo relacional en memoria.
2.  **Productividad:** Reducir en un 90% las colisiones horarias en visitas mediante un motor automático de validación de agenda ([businessRules.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/businessRules.ts#L7)).
3.  **Conversión:** Acelerar el proceso comercial mediante la predicción automática de probabilidad de cierre ([aiService.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L198)) e indicaciones personalizadas de la próxima acción para el asesor.
4.  **Trazabilidad:** Documentar y validar el 100% de las funcionalidades CRM bajo el enfoque SDD con trazabilidad completa negocio-especificación-código.

---

## 3. Stakeholders (Partes Interesadas)

| Rol | Interés Principal | Responsabilidad en el CRM |
| :--- | :--- | :--- |
| **Administrador** | Control global de seguridad, integridad del sistema y configuraciones generales. | Crear, editar y eliminar registros (clientes, propiedades, oportunidades). |
| **Gerente Comercial** | Supervisión del desempeño del equipo, análisis de KPIs de ventas y métricas globales. | Consultar reportes narrativos de IA y supervisar el pipeline comercial global. |
| **Asesor Inmobiliario** | Gestión de su cartera de clientes, agenda de visitas personalizada y firma de contratos rápidos. | Crear oportunidades, agendar visitas, actualizar el pipeline y redactar borradores. |
| **Cliente Inmobiliario** | Encontrar propiedades idóneas con rapidez y recibir un seguimiento no intrusivo. | Actor pasivo representado en los módulos de Clientes, Propiedades y Chatbot. |

---

## 4. Restricciones del Proyecto

> [!IMPORTANT]
> Las restricciones tecnológicas y de entorno son críticas para entender el diseño del sistema.

*   **Persistencia Volátil:** El estado se mantiene en memoria. Al recargar la página del navegador web, los datos modificados se restablecerán a los valores iniciales provistos por los mocks.
*   **Sin Backend Real:** La arquitectura está diseñada para permitir una migración sencilla a Supabase/PostgreSQL en el futuro, pero el desarrollo actual se ejecuta 100% en el cliente.
*   **Validación Local:** Todas las validaciones de colisiones de visitas y permisos se realizan en el cliente de manera síncrona.

---

## 5. Supuestos

*   Los datos ficticios provistos (5 usuarios, 30 clientes, 25 propiedades, 40 oportunidades, 20 visitas, 15 contratos) son suficientes para ilustrar escenarios de prueba complejos (conflictos horarias, reportes acumulados, etc.).
*   El usuario interactuará con el sistema asumiendo la sesión de uno de los 5 usuarios configurados para probar las restricciones de roles (RBAC).

---

## 6. Riesgos Iniciales y Estrategias de Mitigación

| Riesgo | Probabilidad | Impacto | Estrategia de Mitigación |
| :--- | :---: | :---: | :--- |
| **Pérdida de cambios por recarga accidental** | Alta | Medio | Implementar un botón de reinicio de datos globales en la aplicación para restablecer la consistencia controlada del sistema en cualquier momento. |
| **Sesgo heurístico en el Lead Scoring** | Media | Bajo | Documentar con total transparencia en la especificación de IA los factores exactos del puntaje (completitud de datos, visitas concretadas y etapa del pipeline). |
| **Complejidad en drag and drop en móviles** | Media | Medio | Diseñar el Kanban Pipeline con controles táctiles estándar y asegurar que se guarden los cambios de etapa mediante click/tap si el arrastre falla. |

---
**Firmado y validado metodológicamente:**
*   [x] **Fase 0 Completada**
