import React, { useState, useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/shared/Toast';
import { 
  Clock, User, Building, MapPin, 
  Plus, X, Check, XCircle, Trash2, AlertCircle, Search
} from 'lucide-react';
import type { Visit } from '../types';

export const VisitsPage: React.FC = () => {
  const { user, isAdmin, hasWritePermission } = useAuth();
  const toast = useToast();
  
  const { 
    visits, clients, properties, users,
    addVisit, updateVisitStatus, deleteVisit 
  } = useStore();

  // --- ESTADOS ---
  const [statusFilter, setStatusFilter] = useState('');
  const [advisorFilter, setAdvisorFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isObsModalOpen, setIsObsModalOpen] = useState(false);
  const [currentVisitId, setCurrentVisitId] = useState<string | null>(null);
  const [targetStatus, setTargetStatus] = useState<Visit['estado']>('Realizada');
  const [obsText, setObsText] = useState('');

  // Formulario
  const [formData, setFormData] = useState({
    clienteId: '',
    propiedadId: '',
    asesorId: '',
    fecha: '',
    hora: '',
    observaciones: ''
  });

  // --- REGLAS DE FILTRADO ---
  const filteredVisits = useMemo(() => {
    return visits
      .filter(v => {
        const client = clients.find(c => c.id === v.clienteId);
        const prop = properties.find(p => p.id === v.propiedadId);
        
        const clientName = client ? client.nombre.toLowerCase() : '';
        const propTitle = prop ? prop.titulo.toLowerCase() : '';
        
        const matchSearch = 
          clientName.includes(searchTerm.toLowerCase()) || 
          propTitle.includes(searchTerm.toLowerCase());

        const matchStatus = statusFilter === '' || v.estado === statusFilter;
        
        // Si es Asesor, por defecto ve sus visitas o filtramos por asesor
        const matchesAdvisorFilter = advisorFilter === '' || v.asesorId === advisorFilter;

        return matchSearch && matchStatus && matchesAdvisorFilter;
      })
      // Ordenar por fecha y hora ascendente (visitas más cercanas primero)
      .sort((a, b) => {
        const dateA = new Date(`${a.fecha}T${a.hora}`);
        const dateB = new Date(`${b.fecha}T${b.hora}`);
        return dateA.getTime() - dateB.getTime();
      });
  }, [visits, clients, properties, searchTerm, statusFilter, advisorFilter]);

  // --- MANEJADORES ---
  const handleOpenCreateModal = () => {
    const availableClients = clients.filter(c => c.estadoLead !== 'Cerrado Ganado' && c.estadoLead !== 'Cerrado Perdido');
    const availableProps = properties.filter(p => p.estado === 'Disponible');
    
    // Fecha de mañana por defecto
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    setFormData({
      clienteId: availableClients[0]?.id || '',
      propiedadId: availableProps[0]?.id || '',
      asesorId: user.id, // Asigna por defecto al asesor que está logueado
      fecha: tomorrowStr,
      hora: '10:00',
      observaciones: ''
    });
    setIsFormOpen(true);
  };

  const handleCreateVisit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.clienteId || !formData.propiedadId || !formData.asesorId || !formData.fecha || !formData.hora) {
      toast.error('Completa todos los campos obligatorios para agendar la visita.');
      return;
    }

    // Comprobar si la propiedad seleccionada sigue disponible
    const prop = properties.find(p => p.id === formData.propiedadId);
    if (prop && prop.estado !== 'Disponible') {
      toast.error('Solo se pueden agendar visitas en propiedades con estado "Disponible" (RN-02).');
      return;
    }

    // Llamada al store (realiza la validación de colisión en checkVisitCollision y RN-02)
    const res = addVisit({
      clienteId: formData.clienteId,
      propiedadId: formData.propiedadId,
      asesorId: formData.asesorId,
      fecha: formData.fecha,
      hora: formData.hora,
      observaciones: formData.observaciones
    });

    if (res.success) {
      toast.success(res.message, 'Visita Programada');
      setIsFormOpen(false);
    } else {
      toast.error(res.message, 'Conflicto Horario Detectado');
    }
  };

  const handleOpenStatusModal = (visitId: string, status: Visit['estado']) => {
    setCurrentVisitId(visitId);
    setTargetStatus(status);
    
    const visit = visits.find(v => v.id === visitId);
    setObsText(visit?.observaciones || '');
    setIsObsModalOpen(true);
  };

  const handleSaveStatus = () => {
    if (currentVisitId) {
      updateVisitStatus(currentVisitId, targetStatus, obsText);
      toast.success(`La visita ha sido marcada como ${targetStatus}.`);
      
      if (targetStatus === 'Realizada') {
        toast.info('Lead Scoring del cliente actualizado automáticamente tras concretarse la visita.');
      }
    }
    setIsObsModalOpen(false);
    setCurrentVisitId(null);
  };

  const handleDeleteVisit = (visitId: string) => {
    if (!isAdmin) {
      toast.error('Solo administradores pueden eliminar registros del historial de visitas.');
      return;
    }

    if (confirm('¿Deseas eliminar permanentemente esta visita de la agenda?')) {
      deleteVisit(visitId);
      toast.success('Visita eliminada de la base de datos.');
    }
  };

  // --- LOOKUPS ---
  const getClientName = (id: string) => clients.find(c => c.id === id)?.nombre || 'Cliente';
  const getPropTitle = (id: string) => properties.find(p => p.id === id)?.titulo || 'Propiedad';
  const getPropAddress = (id: string) => {
    const p = properties.find(prop => prop.id === id);
    return p ? `${p.direccion}, ${p.ciudad}` : 'Dirección';
  };
  const getAdvisorName = (id: string) => users.find(u => u.id === id)?.nombre || 'Asesor';

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Programada':
        return 'bg-amber-50 text-amber-600 border-amber-200';
      case 'Realizada':
        return 'bg-emerald-50 text-emerald-600 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-500 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Agenda de Visitas</h2>
          <p className="text-brand-muted text-sm mt-1">
            Programa recorridos comerciales físicos a los inmuebles y registra el feedback para calificar a los clientes.
          </p>
        </div>
        {hasWritePermission() && (
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-brand-coral hover:bg-brand-coralDark text-white px-5 py-3 rounded-2xl font-bold text-sm shadow-md shadow-brand-coral/20 transition-smooth self-start sm:self-auto"
          >
            <Plus className="h-5 w-5" />
            <span>Agendar Visita</span>
          </button>
        )}
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm flex flex-col lg:flex-row gap-4 items-center">
        {/* Buscador */}
        <div className="relative w-full lg:flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por cliente o propiedad..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral transition-smooth text-slate-700 font-medium"
          />
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Asesor */}
          <select
            value={advisorFilter}
            onChange={(e) => setAdvisorFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Todos los asesores</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.nombre}</option>
            ))}
          </select>

          {/* Estado */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Todos los estados</option>
            <option value="Programada">Programada</option>
            <option value="Realizada">Realizada</option>
            <option value="Cancelada">Cancelada</option>
          </select>
        </div>
      </div>

      {/* Listado de Agenda */}
      <div className="bg-white rounded-3xl border border-brand-border shadow-sm overflow-hidden">
        {filteredVisits.length === 0 ? (
          <div className="p-16 text-center text-brand-muted text-sm font-semibold space-y-2">
            <AlertCircle className="h-8 w-8 mx-auto text-slate-350" />
            <p>No se encontraron visitas programadas en la agenda.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {filteredVisits.map((visit) => (
              <div 
                key={visit.id}
                className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-slate-50/50 transition-smooth"
              >
                {/* Bloque Izquierdo: Fecha y Hora */}
                <div className="flex items-center gap-4 shrink-0">
                  <div className="bg-brand-coral/5 border border-brand-coral/10 p-3 rounded-2xl text-center w-16 text-brand-coral">
                    <span className="text-[10px] font-black uppercase block tracking-wider leading-none">
                      {new Date(`${visit.fecha}T00:00:00`).toLocaleString('es-ES', { month: 'short' })}
                    </span>
                    <span className="text-xl font-black block mt-1 leading-none">
                      {visit.fecha.split('-')[2]}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800 text-sm">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <span>{visit.hora} HS</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                      VIS-{visit.id.split('-')[1]}
                    </span>
                  </div>
                </div>

                {/* Bloque Central: Cliente, Propiedad, Asesor */}
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4 font-medium text-slate-600">
                  {/* Cliente */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400 font-bold text-[9px] uppercase tracking-wider">
                      <User className="h-3.5 w-3.5" />
                      <span>Cliente</span>
                    </div>
                    <span className="font-extrabold text-slate-850 block">{getClientName(visit.clienteId)}</span>
                  </div>

                  {/* Propiedad */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400 font-bold text-[9px] uppercase tracking-wider">
                      <Building className="h-3.5 w-3.5" />
                      <span>Inmueble</span>
                    </div>
                    <span className="font-bold text-slate-800 block truncate max-w-[200px]" title={getPropTitle(visit.propiedadId)}>
                      {getPropTitle(visit.propiedadId)}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-0.5 max-w-[200px] truncate">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {getPropAddress(visit.propiedadId)}
                    </span>
                  </div>

                  {/* Asesor */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-slate-400 font-bold text-[9px] uppercase tracking-wider">
                      <User className="h-3.5 w-3.5" />
                      <span>Asesor Responsable</span>
                    </div>
                    <span className="font-bold text-slate-700 block">{getAdvisorName(visit.asesorId)}</span>
                  </div>
                </div>

                {/* Bloque Derecho: Estado, Observación y Acciones */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-end shrink-0">
                  {/* Badge de Estado */}
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black border uppercase ${getStatusBadgeClass(visit.estado)}`}>
                    {visit.estado}
                  </span>

                  {/* Observaciones truncadas */}
                  {visit.observaciones && (
                    <div className="text-[10px] text-slate-400 max-w-[150px] truncate italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                      "{visit.observaciones}"
                    </div>
                  )}

                  {/* Acciones de gestión */}
                  <div className="flex items-center gap-2">
                    {visit.estado === 'Programada' && hasWritePermission(visit.asesorId) && (
                      <>
                        <button
                          onClick={() => handleOpenStatusModal(visit.id, 'Realizada')}
                          title="Marcar como Realizada"
                          className="p-2 text-brand-success hover:bg-emerald-50 rounded-xl border border-transparent hover:border-emerald-200 transition-smooth"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenStatusModal(visit.id, 'Cancelada')}
                          title="Marcar como Cancelada"
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-200 transition-smooth"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteVisit(visit.id)}
                        title="Eliminar del historial"
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-200 transition-smooth"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ================= MODAL AGENDAR VISITA ================= */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-brand-border w-full max-w-md shadow-xl overflow-hidden animate-scale-in">
            {/* Cabecera */}
            <div className="p-6 border-b border-brand-border flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-black text-slate-800">Programar Visita Inmobiliaria</h3>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-smooth"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleCreateVisit} className="p-6 space-y-4 text-xs font-semibold text-slate-600">
              {/* Cliente */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Seleccionar Cliente *</label>
                <select
                  value={formData.clienteId}
                  onChange={(e) => setFormData({...formData, clienteId: e.target.value})}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 cursor-pointer"
                >
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.nombre} (Pref. {c.ciudadPref})</option>
                  ))}
                </select>
              </div>

              {/* Propiedad */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Seleccionar Inmueble *</label>
                <select
                  value={formData.propiedadId}
                  onChange={(e) => setFormData({...formData, propiedadId: e.target.value})}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 cursor-pointer"
                >
                  {properties.filter(p => p.estado === 'Disponible').map(p => (
                    <option key={p.id} value={p.id}>{p.titulo} (${p.precio.toLocaleString()})</option>
                  ))}
                </select>
              </div>

              {/* Asesor */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Asesor Comercial *</label>
                <select
                  value={formData.asesorId}
                  onChange={(e) => setFormData({...formData, asesorId: e.target.value})}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 cursor-pointer"
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.nombre} ({u.rol.split(' ')[0]})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Fecha */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Fecha *</label>
                  <input
                    type="date"
                    required
                    value={formData.fecha}
                    onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 font-medium cursor-pointer"
                  />
                </div>

                {/* Hora */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Hora (Bloque de 1 H) *</label>
                  <input
                    type="time"
                    required
                    value={formData.hora}
                    onChange={(e) => setFormData({...formData, hora: e.target.value})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 font-medium cursor-pointer"
                  />
                </div>
              </div>

              {/* Observaciones */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Observaciones y Requerimientos</label>
                <textarea
                  value={formData.observaciones}
                  onChange={(e) => setFormData({...formData, observaciones: e.target.value})}
                  placeholder="Detalles sobre solicitudes especiales, transporte, acompañantes..."
                  rows={2}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium resize-none"
                />
              </div>

              <div className="pt-4 flex justify-end gap-2 border-t border-brand-border">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-brand-border text-slate-600 font-bold hover:bg-slate-50 transition-smooth"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-coral hover:bg-brand-coralDark text-white font-bold shadow-md shadow-brand-coral/10 transition-smooth"
                >
                  Agendar Visita
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL COMPLETAR OBSERVACIONES (ESTADOS) ================= */}
      {isObsModalOpen && currentVisitId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-brand-border w-full max-w-sm shadow-xl overflow-hidden animate-scale-in">
            
            <div className="p-5 border-b border-brand-border bg-slate-50 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-sm">
                Marcar Visita como {targetStatus}
              </h3>
              <button 
                onClick={() => setIsObsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs font-semibold text-slate-600">
              <div className="space-y-1.5">
                <label className="text-[9px] font-bold text-slate-500 uppercase">Observaciones del Recorrido / Feedback *</label>
                <textarea
                  value={obsText}
                  onChange={(e) => setObsText(e.target.value)}
                  placeholder={targetStatus === 'Realizada' ? 'Ingresa el feedback del cliente (le gustó el balcón, no le convence el ruido...)' : 'Causa de cancelación del recorrido...'}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setIsObsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-brand-border text-slate-600 font-bold hover:bg-slate-50 transition-smooth"
                >
                  Descartar
                </button>
                <button
                  onClick={handleSaveStatus}
                  className="px-4 py-2 rounded-lg bg-brand-coral hover:bg-brand-coralDark text-white font-bold transition-smooth"
                >
                  Guardar Estado
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
