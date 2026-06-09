import type { Visit } from '../types';

/**
 * RN-05: Verifica si hay colisión de visitas en el mismo bloque horario (1 hora).
 * Retorna true si hay colisión, false en caso contrario.
 */
export const checkVisitCollision = (
  visits: Visit[],
  newVisit: { propiedadId: string; asesorId: string; fecha: string; hora: string; id?: string }
): { collision: boolean; reason?: string } => {
  const newTime = parseTimeToMinutes(newVisit.hora);

  for (const visit of visits) {
    // Si la visita está cancelada, no colisiona
    if (visit.estado === 'Cancelada') continue;
    // Si es la misma visita (edición), no colisiona con sí misma
    if (newVisit.id && visit.id === newVisit.id) continue;

    if (visit.fecha === newVisit.fecha) {
      const existTime = parseTimeToMinutes(visit.hora);
      // Validamos intersección de 60 minutos
      const timeDiff = Math.abs(newTime - existTime);

      if (timeDiff < 60) {
        if (visit.propiedadId === newVisit.propiedadId) {
          return {
            collision: true,
            reason: `La propiedad ya tiene una visita programada a las ${visit.hora} por otro asesor.`
          };
        }
        if (visit.asesorId === newVisit.asesorId) {
          return {
            collision: true,
            reason: `El asesor ya tiene la visita '${visit.id}' programada a las ${visit.hora}.`
          };
        }
      }
    }
  }

  return { collision: false };
};

/**
 * RN-09: Calcula la comisión correspondiente
 */
export const calculateCommission = (price: number, type: 'Venta' | 'Arrendamiento'): number => {
  if (type === 'Venta') {
    return Math.round(price * 0.03); // 3%
  } else {
    return price; // 100% de la primera mensualidad
  }
};

/**
 * Convierte un formato HH:MM a minutos desde el inicio del día
 */
const parseTimeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};
