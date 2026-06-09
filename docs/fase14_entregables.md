# Fase 14 — Preparación de Entregables

> [!NOTE]
> Este documento contiene los artefactos académicos finales requeridos para la entrega de InmoSmart CRM: el Manual de Usuario para los asesores comerciales, el Manual Técnico para los desarrolladores e ingenieros de sistemas, y el Guion de Video detallado para la demostración del prototipo.

---

## 1. Manual de Usuario (Guía de Operación)

InmoSmart CRM es una herramienta diseñada para facilitar la administración diaria de tu cartera de inmuebles y clientes. A continuación se detallan las operaciones comerciales principales:

### 1.1 Simulación de Roles (RBAC)
*   En la barra superior de navegación (Header), encontrarás un selector de usuario. Puedes alternar entre:
    *   **Sofía Romero (Administrador):** Permite realizar todas las operaciones, incluyendo la eliminación física de registros (`RN-04`).
    *   **Andrés Mendoza (Gerente Comercial):** Permite ver gráficos globales y descargar reportes narrativos por IA. No tiene permisos de eliminación.
    *   **Carlos Pérez / María Gómez / Juan Rodríguez (Asesores):** Permiten operar el pipeline y agendar visitas. Tienen bloqueado el acceso a reportes ejecutivos.

### 1.2 Registro de Clientes y Recomendador Inteligente (IA-01)
1.  Ingresa a la sección **Clientes** en el Sidebar.
2.  Para registrar un nuevo cliente, haz clic en "Agregar Cliente" y completa sus preferencias (presupuesto, ciudad y tipo de operación).
3.  En la lista, haz clic sobre cualquier cliente. Se desplegará su **Ficha Técnica**.
4.  Bajo la pestaña **"Propiedades Recomendadas por IA"**, verás automáticamente los 3 inmuebles del inventario con mayor porcentaje de afinidad y una justificación redactada por el algoritmo de match ([aiService.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts#L6)).

### 1.3 Operar el Pipeline Comercial Kanban
1.  Ingresa al módulo **Pipeline**.
2.  Visualizarás las oportunidades en columnas horizontales. Puedes arrastrar una tarjeta a otra columna para avanzar la negociación.
3.  **Restricción de Cierre (`RN-03`):** Si intentas arrastrar un trato a la columna "Ganado 🎉", el sistema validará si existe un contrato firmado. Si no existe, la tarjeta regresará automáticamente a su columna y verás un Toast rojo de error.
4.  Para cerrar el trato, primero haz clic en la tarjeta, presiona **"Redactar Contrato"** para generar un borrador en el módulo de contratos, y una vez que esté firmado, el sistema te permitirá completar el drag-and-drop.

### 1.4 Agendar Visitas sin Colisiones (`RN-05`)
1.  Ingresa al módulo **Visitas** y presiona "Agendar Visita".
2.  Selecciona un cliente y una propiedad (solo aparecerán propiedades "Disponibles" en base a `RN-02`).
3.  Selecciona fecha y hora.
4.  Si seleccionas un horario que colisiona con otra cita para ese mismo inmueble o ese mismo asesor (con un margen menor a 60 minutos), el sistema rechazará la creación e indicará el motivo.

### 1.5 Conversar con InmoBot (IA-03)
1.  Ingresa a la sección **InmoBot AI**.
2.  Escribe consultas como *"Quiero alquilar una oficina"* o *"Busco una casa en Medellín"*.
3.  El chatbot procesará tu texto mediante NLP heurístico y te recomendará las mejores opciones disponibles al instante.

---

## 2. Manual Técnico (Guía del Desarrollador)

### 2.1 Requisitos de Entorno
*   **Node.js:** Versión 18.0 o superior instalada.
*   **Gestor de paquetes:** npm (incluido con Node).

### 2.2 Pila Tecnológica (Stack)
*   **Frontend:** React 19 (con TypeScript).
*   **Compilador:** Vite 8.
*   **Estilos:** Tailwind CSS 4 y Lucide Icons para iconografía.
*   **Estado Global:** Zustand 5 (manejo de store centralizado en memoria).
*   **Gráficos:** Recharts 3 para visualización de KPIs comerciales.

### 2.3 Instrucciones de Ejecución Local
Sigue estos comandos en tu consola PowerShell/Terminal dentro del directorio del proyecto ([package.json](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/package.json)):

```bash
# 1. Instalar las dependencias de Node
npm install

# 2. Correr el servidor de desarrollo local
npm run dev

# 3. Compilar el proyecto para producción
npm run build

# 4. Probar la compilación final localmente
npm run preview
```

---

## 3. Guion de Video Demostrativo (Pitch y Prototipo)

*   **Duración Estimada:** 5 a 6 minutos.
*   **Objetivo:** Demostrar visualmente las capacidades funcionales, las reglas de negocio y los algoritmos de IA de InmoSmart CRM.

| Escena | Tiempo | Visualización en Pantalla | Diálogo sugerido y Acción del Presentador |
| :---: | :---: | :--- | :--- |
| **1** | 0:00 - 0:45 | Pantalla de **Dashboard ejecutivo** con KPIs de ventas. | *"Hola, les presento InmoSmart CRM, una solución PropTech inteligente para agencias inmobiliarias desarrollada bajo el enfoque de Spec Driven Development..."* |
| **2** | 0:45 - 1:45 | Pestaña **Clientes** y apertura de la ficha de detalles. | *"Aquí vemos la gestión de leads. Al abrir el detalle del cliente, observamos el Lead Scoring de IA que lo califica de Frío a Caliente. Adicionalmente, el Recomendador de IA sugiere propiedades afines según presupuesto y ubicación..."* (Hacer clic en un cliente y mostrar las recomendaciones). |
| **3** | 1:45 - 3:00 | Pestaña **Pipeline** (Tablero Kanban). | *"El pipeline permite ver el embudo en tiempo real. Si intento arrastrar un trato a Cerrado Ganado sin contrato, el sistema lo bloquea protegiendo la regla comercial. Procedemos a redactar un contrato, donde el sistema calcula automáticamente la comisión..."* (Intentar drag-and-drop a Ganado, mostrar el Toast de error, y luego abrir el creador de contratos). |
| **4** | 3:00 - 4:15 | Pestaña **Visitas** y formulario de creación. | *"El agendador de visitas cuenta con validación de colisiones horarias. Si intento cruzar agendas en un bloque de 60 minutos para un asesor o inmueble, el sistema arroja una alerta..."* (Forzar una colisión a las 10:00 AM y 10:30 AM). |
| **5** | 4:15 - 5:00 | Pestaña **InmoBot AI** (Chatbot). | *"Finalmente, InmoBot es nuestro asistente NLP integrado que ayuda a filtrar inmuebles mediante comandos de conversación natural..."* (Escribir en el chat: *"quiero alquilar una casa"* y recibir la respuesta del bot). |
| **6** | 5:00 - 5:30 | Conclusiones y cierre de cámara. | *"De esta forma, InmoSmart unifica la gestión inmobiliaria y la inteligencia analítica asegurando integridad y eficiencia comercial. Muchas gracias."* |

---
**Firmado y validado metodológicamente:**
*   [x] **Fase 14 Completada**
