import type { User } from '../types';

export const usersMock: User[] = [
  { id: "usr-1", nombre: "Sofía Romero", email: "sofia.admin@inmosmart.com", rol: "Administrador", fechaCreacion: "2026-01-10T08:00:00Z" },
  { id: "usr-2", nombre: "Andrés Mendoza", email: "andres.gerente@inmosmart.com", rol: "Gerente Comercial", fechaCreacion: "2026-01-10T08:30:00Z" },
  { id: "usr-3", nombre: "Carlos Pérez", email: "carlos.asesor@inmosmart.com", rol: "Asesor Inmobiliario", fechaCreacion: "2026-01-15T09:00:00Z" },
  { id: "usr-4", nombre: "María Gómez", email: "maria.asesor@inmosmart.com", rol: "Asesor Inmobiliario", fechaCreacion: "2026-01-15T09:15:00Z" },
  { id: "usr-5", nombre: "Juan Rodríguez", email: "juan.asesor@inmosmart.com", rol: "Asesor Inmobiliario", fechaCreacion: "2026-01-20T10:00:00Z" }
];
