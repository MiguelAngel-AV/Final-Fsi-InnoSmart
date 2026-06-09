import React, { useState, useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/shared/Toast';
import { recommendProperties } from '../services/aiService';
import { 
  Search, Plus, MapPin, BedDouble, Bath, Square, User, 
  X, BrainCircuit, Trash2, Edit2
} from 'lucide-react';
import type { Property } from '../types';

export const PropertiesPage: React.FC = () => {
  const { isAdmin, hasWritePermission } = useAuth();
  const toast = useToast();
  
  const { 
    properties, clients, users,
    addProperty, updateProperty, deleteProperty 
  } = useStore();

  // --- ESTADOS ---
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [operationFilter, setOperationFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Modales
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedProp, setSelectedProp] = useState<Property | null>(null);

  // Formulario
  const [formData, setFormData] = useState({
    titulo: '',
    descripcion: '',
    tipo: 'Apartamento' as Property['tipo'],
    operacion: 'Venta' as Property['operacion'],
    precio: 0,
    direccion: '',
    ciudad: '',
    area: 0,
    habitaciones: 0,
    baños: 0,
    asesorResponsableId: '',
    imagenUrl: ''
  });

  // --- FILTRADO DE PROPIEDADES ---
  const filteredProperties = useMemo(() => {
    return properties.filter(p => {
      const matchSearch = 
        p.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.direccion.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchType = typeFilter === '' || p.tipo === typeFilter;
      const matchOperation = operationFilter === '' || p.operacion === operationFilter;
      const matchCity = cityFilter === '' || p.ciudad.toLowerCase() === cityFilter.toLowerCase();
      const matchStatus = statusFilter === '' || p.estado === statusFilter;

      return matchSearch && matchType && matchOperation && matchCity && matchStatus;
    });
  }, [properties, searchTerm, typeFilter, operationFilter, cityFilter, statusFilter]);

  const uniqueCities = useMemo(() => {
    return Array.from(new Set(properties.map(p => p.ciudad)));
  }, [properties]);

  // --- SUGERENCIA INVERSA IA: Clientes potenciales para la propiedad ---
  const potentialClients = useMemo(() => {
    if (!selectedProp) return [];
    
    // Filtramos clientes y calculamos si esta propiedad está en sus recomendaciones
    const matches: Array<{ clientName: string; clientEmail: string; affinity: number; explanation: string }> = [];
    
    clients.forEach(client => {
      // recommendProperties retorna las top 3 recomendaciones con affinity >= 40
      const recs = recommendProperties(client, [selectedProp]);
      const foundMatch = recs.find(r => r.property.id === selectedProp.id);
      
      if (foundMatch) {
        matches.push({
          clientName: client.nombre,
          clientEmail: client.email,
          affinity: foundMatch.affinity,
          explanation: foundMatch.explanation
        });
      }
    });

    // Ordenar de mayor afinidad a menor
    return matches.sort((a, b) => b.affinity - a.affinity);
  }, [selectedProp, clients]);

  // --- MANEJADORES ---
  const handleOpenCreateModal = () => {
    setFormData({
      titulo: '',
      descripcion: '',
      tipo: 'Apartamento',
      operacion: 'Venta',
      precio: 250000000,
      direccion: '',
      ciudad: 'Bogotá',
      area: 80,
      habitaciones: 3,
      baños: 2,
      asesorResponsableId: users[0]?.id || '',
      imagenUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=600&q=80'
    });
    setSelectedProp(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (prop: Property, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasWritePermission(prop.asesorResponsableId)) {
      toast.warning('No tienes permisos de edición sobre esta propiedad (RBAC).');
      return;
    }
    setSelectedProp(prop);
    setFormData({
      titulo: prop.titulo,
      descripcion: prop.descripcion,
      tipo: prop.tipo,
      operacion: prop.operacion,
      precio: prop.precio,
      direccion: prop.direccion,
      ciudad: prop.ciudad,
      area: prop.area,
      habitaciones: prop.habitaciones,
      baños: prop.baños,
      asesorResponsableId: prop.asesorResponsableId,
      imagenUrl: prop.imagenUrl
    });
    setIsFormOpen(true);
  };

  const handleSaveProperty = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.titulo.trim() || !formData.direccion.trim() || formData.precio <= 0) {
      toast.error('Completa los campos obligatorios y define un precio válido.');
      return;
    }

    if (selectedProp) {
      const updated: Property = {
        ...selectedProp,
        titulo: formData.titulo,
        descripcion: formData.descripcion,
        tipo: formData.tipo,
        operacion: formData.operacion,
        precio: Number(formData.precio),
        direccion: formData.direccion,
        ciudad: formData.ciudad,
        area: Number(formData.area),
        habitaciones: Number(formData.habitaciones),
        baños: Number(formData.baños),
        asesorResponsableId: formData.asesorResponsableId,
        imagenUrl: formData.imagenUrl
      };
      updateProperty(updated);
      toast.success(`Propiedad "${formData.titulo}" actualizada.`);
    } else {
      addProperty({
        titulo: formData.titulo,
        descripcion: formData.descripcion,
        tipo: formData.tipo,
        operacion: formData.operacion,
        precio: Number(formData.precio),
        direccion: formData.direccion,
        ciudad: formData.ciudad,
        area: Number(formData.area),
        habitaciones: Number(formData.habitaciones),
        baños: Number(formData.baños),
        asesorResponsableId: formData.asesorResponsableId,
        imagenUrl: formData.imagenUrl
      });
      toast.success(`Propiedad "${formData.titulo}" añadida al inventario.`);
    }

    setIsFormOpen(false);
  };

  const handleDeleteProperty = (propId: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAdmin) {
      toast.error('Solo administradores pueden eliminar inmuebles (RN-04).');
      return;
    }

    if (confirm(`¿Estás seguro de que deseas eliminar la propiedad "${title}"?`)) {
      const res = deleteProperty(propId);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message, 'Operación Bloqueada');
      }
    }
  };

  const handleOpenDetail = (prop: Property) => {
    setSelectedProp(prop);
    setIsDetailOpen(true);
  };

  // Asesor lookup
  const getAdvisorName = (id: string) => {
    const advisor = users.find(u => u.id === id);
    return advisor ? advisor.nombre : 'Asesor Comercial';
  };

  const getStatusBadge = (estado: string) => {
    switch (estado) {
      case 'Disponible':
        return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'Reservada':
        return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'Vendida':
        return 'bg-rose-50 text-rose-600 border-rose-100';
      default:
        return 'bg-slate-100 text-slate-500 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Catálogo de Propiedades</h2>
          <p className="text-brand-muted text-sm mt-1">
            Administra el inventario de inmuebles de venta y alquiler. Realiza cruces automáticos con clientes interesados.
          </p>
        </div>
        {hasWritePermission() && (
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-brand-coral hover:bg-brand-coralDark text-white px-5 py-3 rounded-2xl font-bold text-sm shadow-md shadow-brand-coral/20 transition-smooth self-start sm:self-auto"
          >
            <Plus className="h-5 w-5" />
            <span>Añadir Propiedad</span>
          </button>
        )}
      </div>

      {/* Barra de Filtros */}
      <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm flex flex-col lg:flex-row gap-4 items-center">
        {/* Buscador */}
        <div className="relative w-full lg:flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por título, descripción, dirección..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral transition-smooth text-slate-700 font-medium"
          />
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Cualquier tipo</option>
            <option value="Apartamento">Apartamento</option>
            <option value="Casa">Casa</option>
            <option value="Oficina">Oficina</option>
            <option value="Local Comercial">Local Comercial</option>
          </select>

          <select
            value={operationFilter}
            onChange={(e) => setOperationFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Cualquier operación</option>
            <option value="Venta">Venta</option>
            <option value="Alquiler">Alquiler</option>
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Todas las ciudades</option>
            {uniqueCities.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Todos los estados</option>
            <option value="Disponible">Disponible</option>
            <option value="Reservada">Reservada</option>
            <option value="Vendida">Vendida</option>
            <option value="Alquilada">Alquilada</option>
          </select>
        </div>
      </div>

      {/* Grid de Propiedades */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredProperties.map((prop) => (
          <div
            key={prop.id}
            onClick={() => handleOpenDetail(prop)}
            className="bg-white rounded-3xl border border-brand-border shadow-sm overflow-hidden hover:shadow-md transition-smooth cursor-pointer flex flex-col group"
          >
            {/* Foto simulada y tipo de operación */}
            <div className="relative h-48 w-full overflow-hidden bg-slate-100">
              <img 
                src={prop.imagenUrl} 
                alt={prop.titulo}
                className="h-full w-full object-cover transition-smooth group-hover:scale-105"
              />
              <span className={`absolute top-4 left-4 px-3 py-1 rounded-full text-[10px] font-black uppercase shadow-sm ${
                prop.operacion === 'Venta' ? 'bg-orange-500 text-white' : 'bg-emerald-600 text-white'
              }`}>
                {prop.operacion}
              </span>

              {/* Status Badge */}
              <span className={`absolute top-4 right-4 px-3 py-1 rounded-full text-[9px] font-bold border ${getStatusBadge(prop.estado)}`}>
                {prop.estado}
              </span>
            </div>

            {/* Detalles principales */}
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-1">
                  <h3 className="font-extrabold text-slate-800 text-base leading-tight group-hover:text-brand-coral transition-smooth">
                    {prop.titulo}
                  </h3>
                </div>
                <div className="flex items-center gap-1 text-xs text-brand-muted font-medium">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="truncate">{prop.direccion}, {prop.ciudad}</span>
                </div>
              </div>

              {/* Atributos del inmueble */}
              <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-50 text-[11px] text-brand-muted font-semibold text-center">
                <div className="flex flex-col items-center gap-0.5">
                  <BedDouble className="h-4 w-4 text-slate-400" />
                  <span>{prop.habitaciones} Hab</span>
                </div>
                <div className="flex flex-col items-center gap-0.5 border-x border-slate-100">
                  <Bath className="h-4 w-4 text-slate-400" />
                  <span>{prop.baños} Baños</span>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <Square className="h-4 w-4 text-slate-400" />
                  <span>{prop.area} m²</span>
                </div>
              </div>

              {/* Footer de la tarjeta */}
              <div className="flex items-center justify-between pt-1">
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase leading-none">Precio final</span>
                  <span className="text-lg font-black text-slate-800">${prop.precio.toLocaleString()}</span>
                </div>

                <div className="flex items-center gap-1 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl text-[10px] text-slate-600 font-bold max-w-[140px] truncate">
                  <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{getAdvisorName(prop.asesorResponsableId)}</span>
                </div>
              </div>

              {/* Botones administrativos visibles si se hace hover */}
              <div className="pt-2 flex items-center justify-end gap-2 text-xs border-t border-slate-50">
                {hasWritePermission(prop.asesorResponsableId) && (
                  <button
                    onClick={(e) => handleOpenEditModal(prop, e)}
                    title="Editar Propiedad"
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-200 transition-smooth"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                )}
                {isAdmin && (
                  <button
                    onClick={(e) => handleDeleteProperty(prop.id, prop.titulo, e)}
                    title="Eliminar Propiedad"
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200 transition-smooth"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {filteredProperties.length === 0 && (
          <div className="col-span-full bg-white p-12 text-center rounded-3xl border border-brand-border text-brand-muted text-sm font-semibold">
            No se encontraron propiedades en el inventario actual.
          </div>
        )}
      </div>

      {/* ================= MODAL DE FORMULARIO (CREAR/EDITAR) ================= */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-brand-border w-full max-w-lg shadow-xl overflow-hidden animate-scale-in">
            {/* Cabecera */}
            <div className="p-6 border-b border-brand-border flex items-center justify-between bg-slate-50">
              <h3 className="text-lg font-black text-slate-800">
                {selectedProp ? 'Modificar Datos de Propiedad' : 'Cargar Nueva Propiedad'}
              </h3>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-smooth"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSaveProperty} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Titulo */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Título de la Propiedad *</label>
                  <input
                    type="text"
                    required
                    value={formData.titulo}
                    onChange={(e) => setFormData({...formData, titulo: e.target.value})}
                    placeholder="Ej. Hermoso Penthouse Duplex en Rosales"
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Descripcion */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Descripción</label>
                  <textarea
                    value={formData.descripcion}
                    onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                    placeholder="Detalles sobre acabados, vista, iluminación..."
                    rows={2}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium resize-none"
                  />
                </div>

                {/* Tipo de Propiedad */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Tipo de Inmueble</label>
                  <select
                    value={formData.tipo}
                    onChange={(e) => setFormData({...formData, tipo: e.target.value as Property['tipo']})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 font-medium cursor-pointer"
                  >
                    <option value="Apartamento">Apartamento</option>
                    <option value="Casa">Casa</option>
                    <option value="Oficina">Oficina</option>
                    <option value="Local Comercial">Local Comercial</option>
                  </select>
                </div>

                {/* Operacion */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Operación Comercial</label>
                  <select
                    value={formData.operacion}
                    onChange={(e) => setFormData({...formData, operacion: e.target.value as Property['operacion']})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 font-medium cursor-pointer"
                  >
                    <option value="Venta">Venta</option>
                    <option value="Alquiler">Alquiler</option>
                  </select>
                </div>

                {/* Precio */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Precio final *</label>
                  <input
                    type="number"
                    required
                    value={formData.precio}
                    onChange={(e) => setFormData({...formData, precio: Number(e.target.value)})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Area */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Área Total (m²)</label>
                  <input
                    type="number"
                    value={formData.area}
                    onChange={(e) => setFormData({...formData, area: Number(e.target.value)})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Habitaciones */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Habitaciones</label>
                  <input
                    type="number"
                    value={formData.habitaciones}
                    onChange={(e) => setFormData({...formData, habitaciones: Number(e.target.value)})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Baños */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Baños</label>
                  <input
                    type="number"
                    value={formData.baños}
                    onChange={(e) => setFormData({...formData, baños: Number(e.target.value)})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Direccion */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Dirección Física *</label>
                  <input
                    type="text"
                    required
                    value={formData.direccion}
                    onChange={(e) => setFormData({...formData, direccion: e.target.value})}
                    placeholder="Ej. Calle 72 # 5 - 23"
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Ciudad */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Ciudad</label>
                  <input
                    type="text"
                    value={formData.ciudad}
                    onChange={(e) => setFormData({...formData, ciudad: e.target.value})}
                    placeholder="Bogotá"
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Asesor Responsable */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Asesor a Cargo</label>
                  <select
                    value={formData.asesorResponsableId}
                    onChange={(e) => setFormData({...formData, asesorResponsableId: e.target.value})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 font-medium cursor-pointer"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.nombre} ({u.rol.split(' ')[0]})</option>
                    ))}
                  </select>
                </div>

                {/* Imagen Url */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">URL de Imagen</label>
                  <input
                    type="text"
                    value={formData.imagenUrl}
                    onChange={(e) => setFormData({...formData, imagenUrl: e.target.value})}
                    placeholder="https://..."
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>
              </div>

              {/* Botones de acción */}
              <div className="pt-4 flex justify-end gap-2 border-t border-brand-border">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-brand-border text-slate-600 font-bold text-xs hover:bg-slate-50 transition-smooth"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-coral hover:bg-brand-coralDark text-white font-bold text-xs shadow-md shadow-brand-coral/10 transition-smooth"
                >
                  Guardar Propiedad
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL DE DETALLE (FICHA MÁS SUGERENCIA IA INVERSA) ================= */}
      {isDetailOpen && selectedProp && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-end p-0">
          <div className="bg-white h-full w-full max-w-2xl border-l border-brand-border shadow-xl flex flex-col justify-between animate-slide-in-right">
            
            {/* Cabecera del detalle */}
            <div className="p-6 border-b border-brand-border flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-extrabold text-slate-800 text-lg leading-tight">{selectedProp.titulo}</h3>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Detalles de Ficha e Inventario Inmobiliario</span>
              </div>
              <button 
                onClick={() => setIsDetailOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-smooth"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Contenido */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-xs">
              {/* Imagen Grande */}
              <div className="relative h-64 rounded-3xl overflow-hidden border border-brand-border">
                <img 
                  src={selectedProp.imagenUrl} 
                  alt={selectedProp.titulo}
                  className="h-full w-full object-cover"
                />
                <span className={`absolute bottom-4 left-4 px-3 py-1 rounded-full text-[10px] font-black uppercase text-white shadow-md ${
                  selectedProp.operacion === 'Venta' ? 'bg-orange-500' : 'bg-emerald-600'
                }`}>
                  {selectedProp.operacion}
                </span>
                <span className={`absolute bottom-4 right-4 px-3 py-1 rounded-full text-[10px] font-black uppercase shadow-md border bg-white ${
                  getStatusBadge(selectedProp.estado)
                }`}>
                  {selectedProp.estado}
                </span>
              </div>

              {/* Información General */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-black">Precio de Inventario</span>
                    <h4 className="text-2xl font-black text-slate-800">${selectedProp.precio.toLocaleString()}</h4>
                  </div>
                  <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 p-2.5 rounded-2xl">
                    <div className="h-8 w-8 bg-brand-coral text-white rounded-full flex items-center justify-center font-bold">
                      {getAdvisorName(selectedProp.asesorResponsableId).split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold block leading-none">Asesor Responsable</span>
                      <span className="font-bold text-slate-800">{getAdvisorName(selectedProp.asesorResponsableId)}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Tipo</span>
                    <span className="font-bold text-slate-800 mt-1 block">{selectedProp.tipo}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Área</span>
                    <span className="font-bold text-slate-800 mt-1 block">{selectedProp.area} m²</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Habitaciones</span>
                    <span className="font-bold text-slate-800 mt-1 block">{selectedProp.habitaciones}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Baños</span>
                    <span className="font-bold text-slate-800 mt-1 block">{selectedProp.baños}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase font-black">Dirección</span>
                  <p className="text-slate-800 font-bold">{selectedProp.direccion}, {selectedProp.ciudad}</p>
                </div>

                {selectedProp.descripcion && (
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase font-black">Descripción del Inmueble</span>
                    <p className="text-slate-600 leading-relaxed bg-brand-light p-3 rounded-2xl border border-brand-border">
                      {selectedProp.descripcion}
                    </p>
                  </div>
                )}
              </div>

              {/* Sugerencias de clientes - Cruce Inteligente IA Inverso */}
              <div className="bg-slate-900 text-white p-6 rounded-3xl space-y-4 shadow-lg border border-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="h-5 w-5 text-brand-coral" />
                    <h4 className="text-sm font-black tracking-tight">Cruces de Clientes Inteligentes (IA)</h4>
                  </div>
                  <span className="text-[9px] font-extrabold uppercase bg-brand-coral text-white px-2 py-0.5 rounded-full">
                    Match Inverso
                  </span>
                </div>

                <p className="text-slate-400 text-[10px] leading-relaxed">
                  Basado en los presupuestos, ubicaciones preferidas y tipos de operación de nuestros clientes activos, se han identificado las siguientes personas afines para compra/alquiler:
                </p>

                {potentialClients.length === 0 ? (
                  <div className="text-center text-slate-500 font-semibold py-4">
                    No hay clientes activos en la base de datos cuyo perfil calce con esta propiedad.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {potentialClients.map((client, idx) => (
                      <div key={idx} className="bg-slate-800/60 p-4.5 rounded-2xl border border-slate-700/50 flex flex-col justify-between gap-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-extrabold text-slate-100 block">{client.clientName}</span>
                            <span className="text-[9px] text-slate-400 block">{client.clientEmail}</span>
                          </div>
                          <span className="text-[10px] font-black text-brand-coral bg-brand-coral/10 border border-brand-coral/20 px-2.5 py-0.5 rounded-lg shrink-0">
                            {client.affinity}% Afin
                          </span>
                        </div>
                        <p className="text-[9px] text-slate-350 italic bg-slate-900/40 p-2.5 rounded-xl leading-relaxed">
                          {client.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-brand-border bg-slate-50 flex justify-end">
              <button
                onClick={() => setIsDetailOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-md transition-smooth"
              >
                Cerrar Detalle
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
