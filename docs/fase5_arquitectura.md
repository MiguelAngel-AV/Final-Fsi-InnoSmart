# Fase 5 — Diseño de Arquitectura

> [!NOTE]
> Este documento describe la estructura arquitectónica y el diseño de software de InmoSmart CRM. La solución se basa en **Clean Architecture** y la **Separación de Responsabilidades (Separation of Concerns)** en el lado del cliente, asegurando la escalabilidad técnica y un flujo de datos controlado.

---

## 1. Arquitectura General y Separación de Responsabilidades

El sistema está diseñado bajo el patrón de **Arquitectura Limpia (Clean Architecture)** dividido en 4 capas concéntricas. La dirección de las dependencias va desde el exterior (UI/Presentación) hacia el interior (Reglas e Inteligencia de Negocio):

```mermaid
graph TD
    subgraph CapaPresentacion["1. Capa de Presentación (UI)"]
        Pages["Páginas (Dashboard, Clients, Pipeline, Contracts, etc.)"]
        Components["Componentes Compartidos (Header, Sidebar, Toast)"]
    end

    subgraph CapaAplicacion["2. Capa de Aplicación (Estado)"]
        Store["Zustand Global Store (useStore.ts)"]
        Auth["Servicio de Autenticación y RBAC (useAuth.ts)"]
    end

    subgraph CapaDominio["3. Capa de Dominio (Reglas y Servicios)"]
        Rules["Reglas de Negocio (businessRules.ts)"]
        AIService["Servicio de IA Simulada (aiService.ts)"]
    end

    subgraph CapaDatos["4. Capa de Datos (Mocks e Interfaces)"]
        Mocks["Archivos Mock (clients, properties, opportunities, etc.)"]
        Types["Tipos e Interfaces TypeScript (types/index.ts)"]
    end

    Pages --> Store
    Components --> Store
    Store --> Rules
    Store --> AIService
    Store --> Mocks
    Rules --> Types
    AIService --> Types
    Mocks --> Types
```

### Descripción de las Capas:
1.  **Capa de Presentación (UI/React):** Contiene la lógica visual y de interacción en las vistas ([pages/](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages)) y componentes ([components/shared/](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/components/shared)). Esta capa es pasiva: no muta datos directamente, sino que dispara acciones del store y se suscribe a cambios.
2.  **Capa de Aplicación (Estado/Zustand):** Gestiona la memoria de la aplicación mediante el hook reactivo de Zustand ([useStore.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useStore.ts)). Coordina los flujos cruzados de información y controla la seguridad a través de [useAuth.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/hooks/useAuth.ts).
3.  **Capa de Dominio (Servicios):** Implementa algoritmos puros libres de dependencias de UI: las validaciones de colisión de citas e impuestos ([businessRules.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/businessRules.ts)) y los recomendadores de IA ([aiService.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/services/aiService.ts)).
4.  **Capa de Datos:** Almacena los registros base en crudo en archivos estáticos ([mockData/](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/mockData)) y define la estructura del dominio del negocio ([types/index.ts](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/types/index.ts)).

---

## 2. Estructura de Carpetas (Jerarquía del Código)

La organización física del código fuente refleja la separación arquitectónica anterior:

```text
src/
├── assets/             # Recursos estáticos (imágenes, SVGs)
├── components/
│   └── shared/         # Componentes transversales (Header, Sidebar, MainLayout, Toast)
├── hooks/
│   ├── useAuth.ts      # Contexto simulado de sesión activa y permisos RBAC
│   └── useStore.ts     # Manejador de estado global y orquestación de mutaciones CRUD
├── mockData/           # Semillas estáticas (usuarios, clientes, propiedades, etc.)
├── pages/              # Módulos de vistas inteligentes (Dashboard, Clientes, Pipeline, etc.)
├── services/
│   ├── aiService.ts    # Lógica de simulación para IA-01 hasta IA-06
│   └── businessRules.ts# Funciones puras para validación de colisiones (RN-05) y comisiones (RN-09)
├── types/
│   └── index.ts        # Interfaces y tipos TypeScript
├── App.tsx             # Enrutador principal y layout
├── index.css           # Estilos globales y tokens CSS
└── main.tsx            # Punto de entrada de la aplicación
```

---

## 3. Flujo de Datos Unidireccional Reactivo

InmoSmart CRM utiliza un **flujo de datos unidireccional** para evitar inconsistencias y sincronizar en cascada todos los KPIs y gráficos del dashboard:

```mermaid
sequenceDiagram
    participant UI as Vista UI (ej. ContractsPage)
    participant Store as Zustand Store (useStore)
    participant Rules as Reglas de Dominio (businessRules)
    participant UI_Other as Vistas Reactivas (ej. DashboardPage)

    UI->>Store: Dispara Acción (ej. updateContractStatus: "Firmado")
    Store->>Rules: Consulta validaciones e impuestos (ej. calculateCommission)
    Rules-->>Store: Retorna cálculos y aprobaciones
    Note over Store: Zustand actualiza el estado en memoria de: <br/>1. Contratos (Firmado)<br/>2. Oportunidades (Cerrado Ganado)<br/>3. Propiedades (Vendida)<br/>4. Visitas (Canceladas en cascada)
    Store-->>UI_Other: Notifica cambios de estado reactivos automáticamente
    Note over UI_Other: Recharts re-renderiza gráficas de Revenue y KPIs globales al instante.
```

### Ejemplo Práctico de Flujo de Datos (Firma de Contrato):
1.  **Interacción:** En la página de contratos ([ContractsPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/ContractsPage.tsx)), el asesor hace clic en "Firmar Contrato".
2.  **Lanzamiento:** Se invoca la función `updateContractStatus(contractId, 'Firmado')` del store de Zustand.
3.  **Procesamiento:** El store intercepta la llamada, actualiza la propiedad vinculada a estado "Vendida" o "Alquilada" en cascada, cambia la oportunidad a "Cerrado Ganado" y cancela visitas programadas pendientes.
4.  **Propagación:** Zustand emite los nuevos arreglos de datos.
5.  **Actualización Visual:** [DashboardPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/DashboardPage.tsx) y [ReportsPage.tsx](file:///c:/Users/user/Desktop/Trabajo%20final/Final%20FSI/Final%20FSI/src/pages/ReportsPage.tsx) detectan el cambio en las listas de contratos e inmuebles, recalculando y dibujando las nuevas barras de Revenue y comisiones sin recarga de página.

---
**Firmado y validado metodológicamente:**
*   [x] **Fase 5 Completada**
