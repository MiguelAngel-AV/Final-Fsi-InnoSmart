import React, { useState, useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/shared/Toast';
import { calculateLeadScoring, recommendProperties } from '../services/aiService';
import { 
  Search, Plus, Edit2, Trash2, Mail, Phone, MapPin, 
  ArrowRight, BrainCircuit, X, Check, Building
} from 'lucide-react';
import type { Client } from '../types';

export const ClientsPage: React.FC = () => {
  const { isAdmin, hasWritePermission } = useAuth();
  const toast = useToast();
  
  const { 
    clients, visits, opportunities, properties, 
    addClient, updateClient, deleteClient 
  } = useStore();

  // --- ESTADOS ---
  const [searchTerm, setSearchTerm] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [operationFilter, setOperationFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  
  // Modales
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  
  // Datos del formulario
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    presupuesto: 0,
    ciudadPref: '',
    tipoOperacion: 'Venta' as 'Venta' | 'Alquiler',
    estadoLead: 'Prospecto' as Client['estadoLead']
  });

  // --- FILTRADO DE CLIENTES ---
  const filteredClients = useMemo(() => {
    return clients.filter(c => {
      const matchSearch = 
        c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.telefono.includes(searchTerm);
      
      const matchCity = cityFilter === '' || c.ciudadPref.toLowerCase() === cityFilter.toLowerCase();
      const matchOperation = operationFilter === '' || c.tipoOperacion === operationFilter;
      const matchStage = stageFilter === '' || c.estadoLead === stageFilter;

      return matchSearch && matchCity && matchOperation && matchStage;
    });
  }, [clients, searchTerm, cityFilter, operationFilter, stageFilter]);

  // Lista de ciudades disponibles para filtros
  const uniqueCities = useMemo(() => {
    return Array.from(new Set(clients.map(c => c.ciudadPref)));
  }, [clients]);

  // --- MANEJADORES ---
  const handleOpenCreateModal = () => {
    setFormData({
      nombre: '',
      email: '',
      telefono: '',
      presupuesto: 150000000, // Presupuesto inicial por defecto en COP/USD
      ciudadPref: 'Bogotá',
      tipoOperacion: 'Venta',
      estadoLead: 'Prospecto'
    });
    setSelectedClient(null);
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (client: Client) => {
    if (!hasWritePermission()) {
      toast.warning('No tienes permisos de edición. Contacta al administrador.');
      return;
    }
    setSelectedClient(client);
    setFormData({
      nombre: client.nombre,
      email: client.email,
      telefono: client.telefono,
      presupuesto: client.presupuesto,
      ciudadPref: client.ciudadPref,
      tipoOperacion: client.tipoOperacion,
      estadoLead: client.estadoLead
    });
    setIsFormOpen(true);
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();

    // Validaciones básicas
    if (!formData.nombre.trim() || !formData.email.trim() || !formData.telefono.trim()) {
      toast.error('Por favor, completa los campos requeridos (Nombre, Correo y Teléfono).');
      return;
    }

    if (selectedClient) {
      // Editar
      const updated: Client = {
        ...selectedClient,
        nombre: formData.nombre,
        email: formData.email,
        telefono: formData.telefono,
        presupuesto: Number(formData.presupuesto),
        ciudadPref: formData.ciudadPref,
        tipoOperacion: formData.tipoOperacion,
        estadoLead: formData.estadoLead,
        fechaUltimoContacto: new Date().toISOString().split('T')[0]
      };
      updateClient(updated);
      toast.success(`Cliente ${formData.nombre} actualizado correctamente.`);
    } else {
      // Crear
      addClient({
        nombre: formData.nombre,
        email: formData.email,
        telefono: formData.telefono,
        presupuesto: Number(formData.presupuesto),
        ciudadPref: formData.ciudadPref,
        tipoOperacion: formData.tipoOperacion,
        estadoLead: formData.estadoLead
      });
      toast.success(`Cliente ${formData.nombre} creado e ingresado al pipeline.`);
    }
    
    setIsFormOpen(false);
  };

  const handleDeleteClient = (clientId: string, name: string) => {
    if (!isAdmin) {
      toast.error('Solo administradores pueden eliminar registros (RN-04).');
      return;
    }
    
    if (confirm(`¿Estás seguro de que deseas eliminar al cliente ${name}?`)) {
      const res = deleteClient(clientId);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message, 'Operación Bloqueada');
      }
    }
  };

  const handleOpenDetail = (client: Client) => {
    setSelectedClient(client);
    setIsDetailOpen(true);
  };

  // --- CÁLCULO DE DATOS IA PARA EL DETALLE ---
  const clientDetails = useMemo(() => {
    if (!selectedClient) return null;
    
    const clientVisits = visits.filter(v => v.clienteId === selectedClient.id);
    const clientOpps = opportunities.filter(o => o.clienteId === selectedClient.id);
    const scoreInfo = calculateLeadScoring(selectedClient, clientVisits, clientOpps);
    const matchedProps = recommendProperties(selectedClient, properties);

    return {
      scoreInfo,
      matchedProps,
      clientVisits,
      clientOpps
    };
  }, [selectedClient, visits, opportunities, properties]);

  // Estilos de Scoring
  const getTemperatureStyles = (level: string) => {
    switch (level) {
      case 'Caliente':
        return { bg: 'bg-rose-50', border: 'border-rose-100', text: 'text-rose-600', fill: 'bg-rose-500' };
      case 'Tibio':
        return { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-600', fill: 'bg-amber-500' };
      default:
        return { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-600', fill: 'bg-blue-500' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Gestión de Clientes</h2>
          <p className="text-brand-muted text-sm mt-1">
            Administra los datos de prospectos, evalúa su interés con IA y encuentra inmuebles afines.
          </p>
        </div>
        {hasWritePermission() && (
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-brand-coral hover:bg-brand-coralDark text-white px-5 py-3 rounded-2xl font-bold text-sm shadow-md shadow-brand-coral/20 transition-smooth self-start sm:self-auto"
          >
            <Plus className="h-5 w-5" />
            <span>Nuevo Cliente</span>
          </button>
        )}
      </div>

      {/* Barra de Búsqueda y Filtros */}
      <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm flex flex-col lg:flex-row gap-4 items-center">
        {/* Buscador */}
        <div className="relative w-full lg:flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, correo o teléfono..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral transition-smooth text-slate-700 font-medium"
          />
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Ciudad */}
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Todas las ciudades</option>
            {uniqueCities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>

          {/* Operación */}
          <select
            value={operationFilter}
            onChange={(e) => setOperationFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Cualquier operación</option>
            <option value="Venta">Venta</option>
            <option value="Alquiler">Alquiler</option>
          </select>

          {/* Etapa */}
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
          >
            <option value="">Todas las etapas</option>
            <option value="Prospecto">Prospecto</option>
            <option value="Contactado">Contactado</option>
            <option value="Visita Programada">Visita Programada</option>
            <option value="Negociación">Negociación</option>
            <option value="Contrato">Contrato</option>
            <option value="Cerrado Ganado">Cerrado Ganado</option>
            <option value="Cerrado Perdido">Cerrado Perdido</option>
          </select>
        </div>
      </div>

      {/* Grid de Tarjetas de Clientes */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredClients.map((client) => {
          // Obtener color de score de forma simplificada
          const { score, level } = calculateLeadScoring(client, visits.filter(v => v.clienteId === client.id), opportunities.filter(o => o.clienteId === client.id));
          const temp = getTemperatureStyles(level);

          return (
            <div 
              key={client.id}
              className="bg-white rounded-3xl border border-brand-border p-6 shadow-sm space-y-4 hover:shadow-md transition-smooth flex flex-col justify-between"
            >
              {/* Encabezado de la Tarjeta */}
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-extrabold text-slate-800 text-lg leading-tight hover:text-brand-coral cursor-pointer" onClick={() => handleOpenDetail(client)}>
                    {client.nombre}
                  </h3>
                  
                  {/* Lead Score Badge */}
                  <div 
                    onClick={() => handleOpenDetail(client)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-black cursor-pointer ${temp.bg} ${temp.border} ${temp.text}`}
                    title={`Lead Score: ${score}% (${level})`}
                  >
                    <span className={`h-2 w-2 rounded-full ${temp.fill}`}></span>
                    <span>{score}% · {level}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold uppercase border ${
                    client.tipoOperacion === 'Venta' 
                      ? 'bg-orange-50 text-orange-600 border-orange-100' 
                      : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                  }`}>
                    {client.tipoOperacion}
                  </span>
                  
                  <span className="px-2 py-0.5 rounded-lg text-[9px] font-extrabold uppercase bg-slate-100 text-slate-500 border border-slate-200">
                    {client.estadoLead}
                  </span>
                </div>
              </div>

              {/* Información de contacto */}
              <div className="text-xs text-brand-muted space-y-2.5 py-2 border-y border-slate-50">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                  <span className="truncate">{client.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>{client.telefono}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>Prefiere {client.ciudadPref}</span>
                  </div>
                  <span className="font-bold text-slate-700">${client.presupuesto.toLocaleString()} max</span>
                </div>
              </div>

              {/* Acciones */}
              <div className="flex items-center justify-between gap-2 pt-2 text-xs">
                <button
                  onClick={() => handleOpenDetail(client)}
                  className="flex items-center gap-1.5 font-bold text-brand-coral hover:text-brand-coralDark transition-smooth"
                >
                  <BrainCircuit className="h-4 w-4" />
                  <span>Ficha Inteligente</span>
                  <ArrowRight className="h-3 w-3" />
                </button>

                <div className="flex items-center gap-2">
                  {hasWritePermission() && (
                    <button
                      onClick={() => handleOpenEditModal(client)}
                      title="Editar Cliente"
                      className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-200 transition-smooth"
                    >
                      <Edit2 className="h-4.5 w-4.5" />
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      onClick={() => handleDeleteClient(client.id, client.nombre)}
                      title="Eliminar Cliente"
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-200 transition-smooth"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredClients.length === 0 && (
          <div className="col-span-full bg-white p-12 text-center rounded-3xl border border-brand-border text-brand-muted text-sm font-semibold">
            No se encontraron clientes que coincidan con la búsqueda.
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
                {selectedClient ? 'Modificar Registro de Cliente' : 'Cargar Nuevo Cliente'}
              </h3>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-smooth"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleSaveClient} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Nombre */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    value={formData.nombre}
                    onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                    placeholder="Ej. Juan Pérez"
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Correo */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="juan@correo.com"
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Teléfono */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Teléfono *</label>
                  <input
                    type="text"
                    required
                    value={formData.telefono}
                    onChange={(e) => setFormData({...formData, telefono: e.target.value})}
                    placeholder="+57 300 123 4567"
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Presupuesto */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Presupuesto ($)</label>
                  <input
                    type="number"
                    value={formData.presupuesto}
                    onChange={(e) => setFormData({...formData, presupuesto: Number(e.target.value)})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Ciudad Preferida */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Ciudad Preferida</label>
                  <input
                    type="text"
                    value={formData.ciudadPref}
                    onChange={(e) => setFormData({...formData, ciudadPref: e.target.value})}
                    placeholder="Ej. Bogotá"
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium"
                  />
                </div>

                {/* Tipo de Operación */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Operación Interesada</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({...formData, tipoOperacion: 'Venta'})}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-smooth ${
                        formData.tipoOperacion === 'Venta'
                          ? 'bg-brand-coral border-brand-coral text-white'
                          : 'bg-brand-light border-brand-border text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Compra / Venta
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({...formData, tipoOperacion: 'Alquiler'})}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-smooth ${
                        formData.tipoOperacion === 'Alquiler'
                          ? 'bg-brand-coral border-brand-coral text-white'
                          : 'bg-brand-light border-brand-border text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Alquiler
                    </button>
                  </div>
                </div>

                {/* Estado del Lead */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Etapa del Lead</label>
                  <select
                    value={formData.estadoLead}
                    onChange={(e) => setFormData({...formData, estadoLead: e.target.value as Client['estadoLead']})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-sm focus:outline-none text-slate-700 font-medium cursor-pointer"
                  >
                    <option value="Prospecto">Prospecto</option>
                    <option value="Contactado">Contactado</option>
                    <option value="Visita Programada">Visita Programada</option>
                    <option value="Negociación">Negociación</option>
                    <option value="Contrato">Contrato</option>
                    <option value="Cerrado Ganado">Cerrado Ganado</option>
                    <option value="Cerrado Perdido">Cerrado Perdido</option>
                  </select>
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
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DETALLE EXTENDIDO (FICHA INTELIGENTE) ================= */}
      {isDetailOpen && selectedClient && clientDetails && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-end p-0">
          <div className="bg-white h-full w-full max-w-2xl border-l border-brand-border shadow-xl flex flex-col justify-between animate-slide-in-right">
            
            {/* Header del detalle */}
            <div className="p-6 border-b border-brand-border flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-brand-coral text-white font-black rounded-full flex items-center justify-center">
                  {selectedClient.nombre.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-lg leading-tight">{selectedClient.nombre}</h3>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ficha Técnica de Inteligencia</span>
                </div>
              </div>
              <button 
                onClick={() => setIsDetailOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-smooth"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Contenido Scrollable */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-xs">
              
              {/* Sección 1: Inteligencia de Calificación (Lead Scoring) */}
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="h-5 w-5 text-brand-coral" />
                    <h4 className="text-sm font-black text-slate-800">Calificación de Lead IA</h4>
                  </div>
                  <span className={`px-3 py-0.5 rounded-full border text-[10px] font-black uppercase ${
                    getTemperatureStyles(clientDetails.scoreInfo.level).bg
                  } ${getTemperatureStyles(clientDetails.scoreInfo.level).border} ${getTemperatureStyles(clientDetails.scoreInfo.level).text}`}>
                    Lead {clientDetails.scoreInfo.level}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  {/* Gauge de Score */}
                  <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
                    <svg className="h-20 w-20 transform -rotate-90">
                      <circle cx="40" cy="40" r="34" className="stroke-slate-200 fill-none" strokeWidth="6" />
                      <circle cx="40" cy="40" r="34" 
                        className={`fill-none transition-all duration-500 ${
                          clientDetails.scoreInfo.level === 'Caliente' ? 'stroke-rose-500' : clientDetails.scoreInfo.level === 'Tibio' ? 'stroke-amber-500' : 'stroke-blue-500'
                        }`}
                        strokeWidth="6"
                        strokeDasharray={213.6}
                        strokeDashoffset={213.6 - (213.6 * clientDetails.scoreInfo.score) / 100}
                      />
                    </svg>
                    <span className="absolute text-lg font-black text-slate-800">{clientDetails.scoreInfo.score}%</span>
                  </div>

                  {/* Factores de Scoring */}
                  <div className="space-y-1">
                    <h5 className="font-bold text-slate-700">Factores Determinantes del Score:</h5>
                    <ul className="space-y-1">
                      {clientDetails.scoreInfo.factors.map((factor, i) => (
                        <li key={i} className="flex items-center gap-1.5 text-slate-500">
                          <Check className="h-3.5 w-3.5 text-brand-success shrink-0" />
                          <span>{factor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Sección 2: Recomendador de Inmuebles (Matches de Propiedades) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Building className="h-5 w-5 text-slate-500" />
                  <h4 className="text-sm font-black text-slate-800">Inmuebles Sugeridos por Afinidad IA</h4>
                </div>

                {clientDetails.matchedProps.length === 0 ? (
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center text-slate-400 font-semibold">
                    No hay inmuebles con más de 40% de afinidad con el presupuesto y perfil del cliente.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {clientDetails.matchedProps.map((match, i) => (
                      <div key={i} className="bg-white border border-brand-border p-4 rounded-2xl shadow-xs space-y-2 flex flex-col justify-between hover:border-slate-300 transition-smooth">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-extrabold text-slate-800 truncate block max-w-[150px]">{match.property.titulo}</span>
                            <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg shrink-0">
                              {match.affinity}% Match
                            </span>
                          </div>
                          <span className="text-[10px] text-brand-muted block font-medium">
                            {match.property.tipo} · {match.property.ciudad} · ${match.property.precio.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 bg-slate-50 p-2 rounded-xl italic">
                          {match.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sección 3: Historial Comercial del Cliente */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* Oportunidades asociadas */}
                <div className="space-y-2 border border-brand-border p-4 rounded-2xl">
                  <h4 className="font-bold text-slate-800">Negociaciones en Curso ({clientDetails.clientOpps.length})</h4>
                  {clientDetails.clientOpps.length === 0 ? (
                    <p className="text-slate-400">Sin tratos registrados.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {clientDetails.clientOpps.map((opp, idx) => (
                        <li key={idx} className="py-2 flex justify-between items-center">
                          <span className="font-semibold text-slate-700">Etapa: {opp.stageId}</span>
                          <span className="text-[10px] bg-slate-50 px-2 py-0.5 rounded border border-slate-200">${opp.presupuesto.toLocaleString()}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Visitas registradas */}
                <div className="space-y-2 border border-brand-border p-4 rounded-2xl">
                  <h4 className="font-bold text-slate-800">Historial de Visitas ({clientDetails.clientVisits.length})</h4>
                  {clientDetails.clientVisits.length === 0 ? (
                    <p className="text-slate-400">Sin visitas agendadas.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {clientDetails.clientVisits.map((visit, idx) => (
                        <li key={idx} className="py-2 flex justify-between items-center">
                          <div>
                            <span className="font-semibold text-slate-700 block">{visit.fecha} a las {visit.hora}</span>
                            {visit.observaciones && <span className="text-[10px] text-slate-400 italic block truncate max-w-[120px]">{visit.observaciones}</span>}
                          </div>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                            visit.estado === 'Realizada' ? 'bg-emerald-50 text-brand-success border border-emerald-100' : visit.estado === 'Cancelada' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-amber-50 text-brand-warning border border-amber-100'
                          }`}>
                            {visit.estado}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-6 border-t border-brand-border bg-slate-50 flex justify-end">
              <button
                onClick={() => setIsDetailOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-md transition-smooth"
              >
                Cerrar Ficha
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
