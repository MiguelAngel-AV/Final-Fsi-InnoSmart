export interface User {
  id: string;
  nombre: string;
  email: string;
  rol: 'Administrador' | 'Gerente Comercial' | 'Asesor Inmobiliario';
  fechaCreacion: string;
}

export interface Client {
  id: string;
  nombre: string;
  email: string;
  telefono: string;
  presupuesto: number;
  ciudadPref: string;
  tipoOperacion: 'Venta' | 'Alquiler';
  estadoLead: 'Prospecto' | 'Contactado' | 'Visita Programada' | 'Negociación' | 'Contrato' | 'Cerrado Ganado' | 'Cerrado Perdido';
  score: number;
  fechaCreacion: string;
  fechaUltimoContacto: string;
}

export interface Property {
  id: string;
  titulo: string;
  descripcion: string;
  tipo: 'Apartamento' | 'Casa' | 'Oficina' | 'Local Comercial';
  operacion: 'Venta' | 'Alquiler';
  precio: number;
  direccion: string;
  ciudad: string;
  area: number;
  habitaciones: number;
  baños: number;
  estado: 'Disponible' | 'Reservada' | 'Vendida' | 'Alquilada';
  asesorResponsableId: string;
  imagenUrl: string;
}

export interface Opportunity {
  id: string;
  clienteId: string;
  propiedadId: string;
  stageId: 'Prospecto' | 'Contactado' | 'Visita Programada' | 'Negociación' | 'Contrato' | 'Cerrado Ganado' | 'Cerrado Perdido';
  presupuesto: number;
  asesorId: string;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface Visit {
  id: string;
  clienteId: string;
  propiedadId: string;
  asesorId: string;
  fecha: string;
  hora: string;
  estado: 'Programada' | 'Realizada' | 'Cancelada';
  observaciones: string;
}

export interface Contract {
  id: string;
  oportunidadId: string;
  tipo: 'Venta' | 'Arrendamiento';
  precioFinal: number;
  comisionCalculada: number;
  estadoFirma: 'Borrador' | 'Pendiente de Firma' | 'Firmado' | 'Cancelado';
  fechaCreacion: string;
  fechaInicio: string;
  clausulas: string;
}
