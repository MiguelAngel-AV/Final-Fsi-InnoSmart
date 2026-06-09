import type { Client, Property, Opportunity, Visit } from '../types';

/**
 * IA-01: Recomendador Inteligente de Propiedades (Match de afinidad)
 */
export const recommendProperties = (
  client: Client,
  properties: Property[]
): Array<{ property: Property; affinity: number; explanation: string }> => {
  const availableProps = properties.filter(p => p.estado === 'Disponible');

  const recommendations = availableProps.map(prop => {
    let score = 0;

    // 1. Ciudad (40 puntos)
    if (prop.ciudad.toLowerCase() === client.ciudadPref.toLowerCase()) {
      score += 40;
    }

    // 2. Tipo de operación (Venta/Alquiler) (20 puntos)
    if (prop.operacion === client.tipoOperacion) {
      score += 20;
    }

    // 3. Presupuesto (20 puntos)
    if (prop.precio <= client.presupuesto) {
      score += 20;
    } else {
      const excess = (prop.precio - client.presupuesto) / client.presupuesto;
      if (excess <= 0.1) {
        score += 10; // Excede hasta 10%, recibe mitad del puntaje
      } else if (excess <= 0.2) {
        score += 5;  // Excede hasta 20%, recibe cuarto
      }
    }

    // 4. Tipo de propiedad (10 puntos)
    // Asumimos afinidad por el tipo si cuadra con la operación comercial
    score += 10;

    // 5. Baños y Habitaciones (10 puntos)
    if (prop.habitaciones >= 2) score += 5;
    if (prop.baños >= 1) score += 5;

    // Explicación detallada
    let explanation = `Esta propiedad se encuentra en ${prop.ciudad} (${prop.ciudad.toLowerCase() === client.ciudadPref.toLowerCase() ? 'Coincide' : 'Diferente ciudad'}). `;
    if (prop.precio <= client.presupuesto) {
      explanation += `Está dentro de tu presupuesto máximo de $${client.presupuesto.toLocaleString()}. `;
    } else {
      explanation += `Supera tu presupuesto en un ${Math.round(((prop.precio - client.presupuesto) / client.presupuesto) * 100)}%. `;
    }
    explanation += `Es un/a ${prop.tipo} en ${prop.operacion.toLowerCase()} de ${prop.area}m².`;

    return {
      property: prop,
      affinity: score,
      explanation
    };
  });

  // Ordenamos de mayor afinidad a menor, y filtramos mayores a 40%
  return recommendations
    .filter(r => r.affinity >= 40)
    .sort((a, b) => b.affinity - a.affinity)
    .slice(0, 3);
};

/**
 * IA-02: Lead Scoring
 */
export const calculateLeadScoring = (
  client: Client,
  clientVisits: Visit[],
  clientOpportunities: Opportunity[]
): { score: number; level: 'Frío' | 'Tibio' | 'Caliente'; factors: string[] } => {
  let score = 0;
  const factors: string[] = [];

  // 1. Completitud de datos (20 puntos)
  if (client.email && client.telefono) {
    score += 20;
    factors.push("Datos de contacto completos (+20)");
  } else {
    score += 10;
    factors.push("Datos de contacto incompletos (+10)");
  }

  // 2. Presupuesto definido (15 puntos)
  if (client.presupuesto > 0) {
    score += 15;
    factors.push("Presupuesto de inversión definido (+15)");
  }

  // 3. Historial de visitas (50 puntos max)
  const completedVisits = clientVisits.filter(v => v.estado === 'Realizada').length;
  if (completedVisits > 0) {
    const visitScore = Math.min(completedVisits * 25, 50);
    score += visitScore;
    factors.push(`Ha realizado ${completedVisits} visita(s) a propiedades (+${visitScore})`);
  } else {
    factors.push("No cuenta con visitas de propiedades completadas (+0)");
  }

  // 4. Etapas avanzadas (15 puntos)
  const activeOpps = clientOpportunities.filter(o => o.stageId !== 'Cerrado Perdido');
  const hasNegotiation = activeOpps.some(o => o.stageId === 'Negociación' || o.stageId === 'Contrato');
  if (hasNegotiation) {
    score += 15;
    factors.push("Se encuentra en etapa de negociación/contrato (+15)");
  } else if (activeOpps.length > 0) {
    score += 5;
    factors.push("Cuenta con un proceso de prospección activo (+5)");
  }

  // Ajustar límites
  score = Math.min(Math.max(score, 10), 100);

  let level: 'Frío' | 'Tibio' | 'Caliente' = 'Frío';
  if (score >= 70) {
    level = 'Caliente';
  } else if (score >= 40) {
    level = 'Tibio';
  }

  return { score, level, factors };
};

/**
 * IA-03: Chatbot Inmobiliario (NLP Heurístico)
 */
export const simulateChatbotMessage = (
  message: string,
  properties: Property[]
): { text: string; recommendedProperties: Property[] } => {
  const msgLower = message.toLowerCase();
  let recommendedProperties: Property[] = [];
  let text: string;

  if (msgLower.includes('alquilar') || msgLower.includes('alquiler') || msgLower.includes('arriendo')) {
    recommendedProperties = properties.filter(p => p.operacion === 'Alquiler' && p.estado === 'Disponible').slice(0, 2);
    text = "¡Hola! He filtrado las propiedades en alquiler que tenemos disponibles para ti. Aquí tienes algunas excelentes opciones:";
  } else if (msgLower.includes('comprar') || msgLower.includes('venta') || msgLower.includes('compras')) {
    recommendedProperties = properties.filter(p => p.operacion === 'Venta' && p.estado === 'Disponible').slice(0, 2);
    text = "Hola, claro que sí. Contamos con un catálogo exclusivo de inmuebles en venta. Te recomiendo echar un vistazo a los siguientes:";
  } else if (msgLower.includes('bogota') || msgLower.includes('bogotá')) {
    recommendedProperties = properties.filter(p => p.ciudad.toLowerCase() === 'bogotá' && p.estado === 'Disponible').slice(0, 2);
    text = "Por supuesto, en Bogotá contamos con excelentes apartamentos y casas. Estas son las opciones destacadas del día:";
  } else if (msgLower.includes('medellin') || msgLower.includes('medellín')) {
    recommendedProperties = properties.filter(p => p.ciudad.toLowerCase() === 'medellín' && p.estado === 'Disponible').slice(0, 2);
    text = "¡Medellín es una excelente ciudad! Aquí tienes los inmuebles en oferta que tenemos en el área metropolitana:";
  } else if (msgLower.includes('casa') || msgLower.includes('casas')) {
    recommendedProperties = properties.filter(p => p.tipo === 'Casa' && p.estado === 'Disponible').slice(0, 2);
    text = "Contamos con hermosas casas de amplios espacios. A continuación te presento 2 opciones destacadas:";
  } else {
    text = "Hola, soy InmoBot, tu asistente inmobiliario de InmoSmart. Puedo ayudarte a buscar casas, apartamentos u oficinas en venta o alquiler en Bogotá, Medellín o Cali. ¿Qué tipo de propiedad estás buscando hoy?";
  }

  return { text, recommendedProperties };
};

/**
 * IA-04: Generador de Reportes Narrativos
 */
export const generateNarrativeReport = (kpis: {
  totalRevenue: number;
  activeDeals: number;
  winRate: number;
  avgDealSize: number;
}): string => {
  let narrative = `### 📊 INFORME EJECUTIVO DE RENDIMIENTO COMERCIAL\n\n`;
  narrative += `El CRM InmoSmart reporta un volumen acumulado de ventas (Total Revenue) de **$${kpis.totalRevenue.toLocaleString()} USD/COP** en contratos firmados. `;
  narrative += `La tasa de éxito comercial global (**Win Rate**) se sitúa en un sólido **${kpis.winRate.toFixed(1)}%**, lo cual indica un buen desempeño en el filtrado y negociación de leads. `;
  narrative += `Actualmente contamos con **${kpis.activeDeals} negociaciones activas** en el pipeline comercial.\n\n`;

  narrative += `#### 🔍 Tendencia e Impacto Operativo\n`;
  if (kpis.winRate < 50) {
    narrative += `*   **Alerta de Conversión**: El Win Rate está por debajo del 50%. Se observa que muchos tratos se están perdiendo en las etapas de Visita o Negociación. Se sugiere capacitar a los asesores en técnicas de manejo de objeciones y seguimiento telefónico.\n`;
  } else {
    narrative += `*   **Eficiencia Estable**: La tasa de éxito comercial es óptima. El equipo está logrando concretar la mayoría de las ofertas formales presentadas.\n`;
  }

  if (kpis.activeDeals < 10) {
    narrative += `*   **Riesgo de Inventario/Prospectos**: Contamos con pocas oportunidades activas en el embudo. Es prioritario lanzar campañas de captación o pauta digital para ingresar nuevos leads al CRM.\n`;
  } else {
    narrative += `*   **Flujo Saludable**: El volumen de negocios activos garantiza actividad continua para la fuerza de ventas el próximo mes.\n`;
  }

  narrative += `\n#### 💡 Recomendaciones del Asistente de IA\n`;
  narrative += `1. **Priorización de Agenda**: Enfocar a los asesores en leads calificados como 'Caliente' (Lead Score > 70) para acelerar contratos en borrador.\n`;
  narrative += `2. **Control de Inventario**: Mover las propiedades con más de 3 visitas sin oferta a una revisión de precio de mercado.\n`;

  return narrative;
};

/**
 * IA-05: Predicción de Cierre Comercial
 */
export const predictCloseProbability = (
  opportunity: Opportunity,
  visits: Visit[],
  property?: Property
): { probability: number; justification: string } => {
  let prob = 10; // Base: 10%

  // 1. Peso según la etapa del pipeline
  switch (opportunity.stageId) {
    case 'Prospecto': prob = 15; break;
    case 'Contactado': prob = 30; break;
    case 'Visita Programada': prob = 50; break;
    case 'Negociación': prob = 70; break;
    case 'Contrato': prob = 90; break;
    case 'Cerrado Ganado': prob = 98; break;
    case 'Cerrado Perdido': prob = 2; break;
  }

  const factors: string[] = [];

  // 2. Cantidad de visitas realizadas (Bono de 10%)
  const opVisits = visits.filter(v => v.propiedadId === opportunity.propiedadId && v.clienteId === opportunity.clienteId && v.estado === 'Realizada');
  if (opVisits.length > 0) {
    prob += 8;
    factors.push("Visita de campo concretada con éxito (+8%)");
  }

  // 3. Presupuesto adecuado (Bono/Penalización)
  if (property) {
    if (opportunity.presupuesto >= property.precio) {
      prob += 5;
      factors.push("El presupuesto del lead cubre el costo de la propiedad (+5%)");
    } else {
      prob -= 15;
      factors.push("El precio del inmueble supera el presupuesto del lead (-15%)");
    }
  }

  // Acotar
  prob = Math.min(Math.max(prob, 5), 98);

  const justification = factors.length > 0 
    ? `Probabilidad estimada en ${prob}% debido a: ${factors.join(', ')}.`
    : `Estimación inicial en base a la etapa '${opportunity.stageId}' del embudo comercial.`;

  return { probability: prob, justification };
};

/**
 * IA-06: Próxima Acción Recomendada
 */
export const getNextBestAction = (
  opportunity: Opportunity,
  clientName: string,
  propertyName: string
): { action: string; priority: 'Baja' | 'Media' | 'Alta'; script: string } => {
  let action: string;
  let priority: 'Baja' | 'Media' | 'Alta';
  let script: string;

  switch (opportunity.stageId) {
    case 'Prospecto':
      action = "Primer Contacto";
      priority = "Alta";
      script = `Hola ${clientName}, te habla tu asesor de InmoSmart. Vi tu interés en la propiedad ${propertyName}. ¿Tendrás 5 minutos para conversar sobre tus requerimientos?`;
      break;
    case 'Contactado':
      action = "Agendar Visita Física";
      priority = "Media";
      script = `Hola ${clientName}, encontré una opción espectacular que calza con lo que buscas: ${propertyName}. ¿Te queda bien que agendemos una visita este sábado a las 10:00 AM?`;
      break;
    case 'Visita Programada':
      action = "Llamar para Feedback de Visita";
      priority = "Alta";
      script = `Hola ${clientName}, ¿qué tal te pareció el recorrido por ${propertyName}? ¿Es el espacio ideal para tu familia o te gustaría ver una opción similar en la zona?`;
      break;
    case 'Negociación':
      action = "Presentar Borrador de Contrato";
      priority = "Alta";
      script = `Estimado ${clientName}, hemos acordado las condiciones financieras para ${propertyName}. Procederé a cargar el borrador de contrato al CRM para tu revisión legal.`;
      break;
    case 'Contrato':
      action = "Gestionar Firma Notarial";
      priority = "Alta";
      script = `Hola ${clientName}, el contrato está aprobado por gerencia. ¿Cuándo te queda bien que programemos la firma digital o presencial en la agencia?`;
      break;
    default:
      action = "Nutrición y Boletín de Ofertas";
      priority = "Baja";
      script = `Hola ${clientName}, queremos compartirte nuestro portafolio de oportunidades inmobiliarias del mes en tu zona de interés.`;
      break;
  }

  return { action, priority, script };
};
