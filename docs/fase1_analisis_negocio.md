# Fase 1 — Análisis del Negocio (InmoSmart CRM)

> [!NOTE]
> Este documento detalla el análisis del negocio inmobiliario, identificando las ineficiencias de la operación tradicional y proponiendo el modelo conceptual de valor mediante el Business Model Canvas y el Value Proposition Canvas de InmoSmart CRM.

---

## 1. Descripción Organizacional

*   **Nombre de la Empresa:** InmoSmart CRM.
*   **Sector Económico:** Servicios inmobiliarios y tecnología aplicados al Real Estate (PropTech).
*   **Tamaño:** PYME.
*   **Misión:** Facilitar la gestión comercial de las agencias inmobiliarias mediante herramientas de automatización y analítica inteligente, permitiendo a los asesores concentrarse en cerrar tratos y no en tareas administrativas.

---

## 2. Análisis del Problema y Oportunidades de Mejora

### Situación Actual:
La agencia gestiona un catálogo de aproximadamente 25 propiedades y una cartera de 30 clientes concurrentes. La asignación de visitas, el seguimiento de las negociaciones y la redacción de contratos se realizan a través de hojas de cálculo de Excel y aplicaciones de mensajería instantánea individuales. 

### Problemas Encontrados:
1.  **Pérdida de Prospectos:** Al no existir un embudo visualizado, muchos leads iniciales son olvidados después del primer contacto.
2.  **Colisión de Agendas:** Los asesores programan visitas al mismo inmueble en el mismo bloque de tiempo o se asignan visitas superpuestas a sí mismos, generando fricción con los clientes.
3.  **Lentitud en Cierres:** La redacción de contratos desde plantillas de Word genéricas retrasa la firma y permite que el cliente desista del trato en el último momento.
4.  **Falta de Inteligencia de Negocio:** No se cuenta con un cálculo dinámico de comisiones ni reportes agregados para la toma de decisiones directivas.

### Impacto Organizacional:
*   Reducción en la tasa de éxito de cierre de ventas (Win Rate estimado por debajo del 40%).
*   Fricción e insatisfacción del cliente debido a visitas reprogramadas.
*   Hasta 5 horas semanales por asesor perdidas en reportes y tareas administrativas de redacción.

### Oportunidades de Mejora:
*   **Embudo Visual (Pipeline):** Una vista Kanban que sincronice automáticamente el estado del lead con la etapa del trato.
*   **Algoritmos de Match y Calificación:** Filtrar automáticamente las propiedades más afines al cliente e identificar de inmediato a los prospectos calificados ("Calientes").
*   **Motor de Reglas de Agenda:** Validar la disponibilidad del inmueble y el asesor en tiempo real antes de programar una visita.

---

## 3. Business Model Canvas (Lienzo del Modelo de Negocio)

El modelo de negocio de InmoSmart CRM se estructura para ofrecer una solución SaaS robusta al sector inmobiliario:

| Socios Clave | Actividades Clave | Propuestas de Valor | Relaciones con Clientes | Segmentos de Clientes |
| :--- | :--- | :--- | :--- | :--- |
| • Portales inmobiliarios (para sincronización de feeds).<br>• Pasarelas de pago SaaS.<br>• Asociaciones y gremios inmobiliarios locales. | • Desarrollo y mantenimiento de la plataforma web.<br>• Optimización de los algoritmos de afinidad de IA.<br>• Soporte técnico y capacitación. | • Centralización de la gestión inmobiliaria.<br>• Precalificación inteligente de leads (Lead Scoring).<br>• Recomendador automático de inmuebles.<br>• Prevención automática de colisiones en visitas. | • Soporte técnico 24/7 asistido.<br>• Portal de ayuda y documentación automatizada.<br>• Sesiones de onboarding para agencias. | • Pequeñas y medianas agencias inmobiliarias (PYMEs).<br>• Asesores inmobiliarios independientes.<br>• Gerentes y directores comerciales de Real Estate. |
| | **Recursos Clave** | | **Canales** | |
| | • Código fuente y algoritmos propietarios de IA.<br>• Base de datos unificada de inmuebles.<br>• Fuerza de ventas comercial. | | • Plataforma web SaaS (responsive).<br>• Redes profesionales (LinkedIn).<br>• Eventos del gremio inmobiliario. | |
| **Estructura de Costos** | | | **Fuentes de Ingresos** | |
| • Costos de infraestructura en la nube (servidores, hosting).<br>• Salarios de desarrollo y mantenimiento de software.<br>• Presupuesto de marketing digital y ventas. | | | • Suscripción mensual / anual por asesor activo.<br>• Licenciamiento corporativo para agencias grandes.<br>• Módulos opcionales premium de informes ejecutivos e IA avanzada. | |

---

## 4. Value Proposition Canvas (Lienzo de la Propuesta de Valor)

Para alinear el desarrollo del CRM con las necesidades reales de los usuarios finales (Gerentes y Asesores), se define el siguiente lienzo:

### El Perfil del Cliente Inmobiliario
*   **Trabajos del Cliente (Customer Jobs):**
    1.  Calificar la intención de compra/alquiler de los nuevos prospectos.
    2.  Buscar propiedades en el inventario que coincidan con el presupuesto y zona del cliente.
    3.  Programar visitas de campo con los clientes potenciales.
    4.  Negociar las comisiones y redactar los borradores de los contratos.
    5.  Generar reportes ejecutivos semanales de ventas para los directivos.
*   **Dolores (Pains):**
    *   *Colisiones:* Llegar con un cliente a una propiedad y que otro asesor esté en una visita simultánea.
    *   *Pérdida de Tiempo:* Invertir horas mostrando propiedades a clientes que no tienen el presupuesto real.
    *   *Procesos Lentos:* Redactar contratos de forma manual, cometiendo errores en las cláusulas de comisión.
    *   *Falta de Visibilidad:* No saber qué asesor está rindiendo mejor ni qué propiedades generan más visitas.
*   **Alegrías (Gains):**
    *   Cerrar ventas en menor tiempo con contratos en borrador listos al instante.
    *   Recibir alertas de la "próxima mejor acción" para no olvidar el seguimiento.
    *   Tener acceso al portafolio de inmuebles completo desde el celular en tiempo real.

### El Mapa de Valor de InmoSmart CRM
*   **Productos y Servicios:**
    *   CRM integral responsivo con roles definidos (Admin, Gerente, Asesor).
    *   Pipeline Kanban de 7 etapas configuradas.
    *   Módulo de agenda de visitas y pre-contratos automatizados.
*   **Aliviadores de Dolores (Pain Relievers):**
    *   **Control Horario Inteligente ([businessRules.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/businessRules.ts#L7)):** Evita colisiones de visitas bloqueando horarios ocupados para una propiedad o asesor.
    *   **Lead Scoring Automático ([aiService.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L71)):** Clasifica a los prospectos en Frío, Tibio o Caliente en base a su nivel de interacción.
    *   **Borrador de Contrato Instantáneo ([useStore.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts#L315)):** Genera el pre-contrato con comisiones y cláusulas autocompletadas en un clic.
*   **Creadores de Alegrías (Gain Creators):**
    *   **Recomendador de Afinidad ([aiService.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L6)):** Calcula el porcentaje de coincidencia entre cliente y propiedad basándose en ubicación, presupuesto y tipo de operación.
    *   **Narrador Comercial por IA ([aiService.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L164)):** Redacta resúmenes ejecutivos en lenguaje natural para la gerencia.
    *   **Sugerencia de Próxima Acción ([aiService.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L247)):** Genera guiones comerciales de venta automatizados listos para usar según el estado del trato.

---
**Firmado y validado metodológicamente:**
*   [x] **Fase 1 Completada**
