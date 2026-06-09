import React, { useState, useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/shared/Toast';
import { calculateCommission } from '../services/businessRules';
import { 
  FileText, ShieldCheck, Plus, X, Search,
  Calculator, Calendar, DollarSign
} from 'lucide-react';
import type { Contract } from '../types';

export const ContractsPage: React.FC = () => {
  const { isAdmin, hasWritePermission } = useAuth();
  const toast = useToast();
  
  const { 
    contracts, opportunities, clients, properties, users,
    addContract, updateContractStatus 
  } = useStore();

  // --- ESTADOS ---
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);

  // Formulario
  const [formData, setFormData] = useState({
    oportunidadId: '',
    tipo: 'Venta' as Contract['tipo'],
    precioFinal: 0,
    fechaInicio: '',
    clausulas: ''
  });

  // --- OPORTUNIDADES ELEGIBLES PARA CONTRATO ---
  // Tratos en Negociación o Contrato que no tienen contrato firmado o borrador activo
  const eligibleOpps = useMemo(() => {
    return opportunities.filter(opp => {
      // Debe estar en etapa avanzada
      const isAdvanced = opp.stageId === 'Negociación' || opp.stageId === 'Contrato';
      // No debe tener contrato ya firmado
      const hasSigned = contracts.some(c => c.oportunidadId === opp.id && c.estadoFirma === 'Firmado');
      return isAdvanced && !hasSigned;
    });
  }, [opportunities, contracts]);

  // --- FILTRADO DE CONTRATOS ---
  const filteredContracts = useMemo(() => {
    return contracts.filter(c => {
      const opp = opportunities.find(o => o.id === c.oportunidadId);
      const client = opp ? clients.find(cl => cl.id === opp.clienteId) : null;
      const prop = opp ? properties.find(p => p.id === opp.propiedadId) : null;
      
      const clientName = client ? client.nombre.toLowerCase() : '';
      const propTitle = prop ? prop.titulo.toLowerCase() : '';
      
      const matchSearch = 
        clientName.includes(searchTerm.toLowerCase()) || 
        propTitle.includes(searchTerm.toLowerCase()) || 
        c.id.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === '' || c.estadoFirma === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [contracts, opportunities, clients, properties, searchTerm, statusFilter]);

  // --- MANEJADORES ---
  const handleOpenCreateModal = () => {
    if (eligibleOpps.length === 0) {
      toast.warning('No hay negociaciones activas en etapa de Negociación o Contrato aptas para redactar contrato.');
      return;
    }

    const firstOpp = eligibleOpps[0];
    const prop = properties.find(p => p.id === firstOpp.propiedadId);
    
    // Configurar mañana como fecha de inicio
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const dateStr = nextWeek.toISOString().split('T')[0];

    setFormData({
      oportunidadId: firstOpp.id,
      tipo: prop?.operacion === 'Venta' ? 'Venta' : 'Arrendamiento',
      precioFinal: prop?.precio || 0,
      fechaInicio: dateStr,
      clausulas: `Contrato formal de compra/arriendo para el inmueble "${prop?.titulo || 'Propiedad'}" localizado en ${prop?.direccion || 'Dirección'}. Se acuerdan las firmas y validez a partir de la fecha de inicio descrita.`
    });
    
    setIsCreateOpen(true);
  };

  const handleCreateContract = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.oportunidadId || formData.precioFinal <= 0 || !formData.fechaInicio) {
      toast.error('Completa los campos obligatorios y define un precio de cierre.');
      return;
    }

    addContract({
      oportunidadId: formData.oportunidadId,
      tipo: formData.tipo,
      precioFinal: Number(formData.precioFinal),
      fechaInicio: formData.fechaInicio,
      clausulas: formData.clausulas
    });

    toast.success('Contrato comercial redactado y registrado en estado Borrador.');
    setIsCreateOpen(false);
  };

  const handleStatusChange = (contractId: string, status: Contract['estadoFirma']) => {
    const res = updateContractStatus(contractId, status);
    if (res.success) {
      toast.success(res.message);
      // Actualizar detalle si está abierto
      if (selectedContract && selectedContract.id === contractId) {
        const updated = contracts.find(c => c.id === contractId);
        if (updated) setSelectedContract(updated);
      }
    } else {
      toast.error(res.message, 'Operación Cancelada');
    }
  };

  // --- PREVIEW DINÁMICO DE COMISIONES (RN-09) ---
  const comisionPreview = useMemo(() => {
    return calculateCommission(formData.precioFinal, formData.tipo);
  }, [formData.precioFinal, formData.tipo]);

  // --- UTILS ---
  const getContractDetails = (c: Contract) => {
    const opp = opportunities.find(o => o.id === c.oportunidadId);
    const client = opp ? clients.find(cl => cl.id === opp.clienteId) : null;
    const prop = opp ? properties.find(p => p.id === opp.propiedadId) : null;
    const advisor = opp ? users.find(u => u.id === opp.asesorId) : null;

    return {
      clientName: client ? client.nombre : 'Cliente',
      propTitle: prop ? prop.titulo : 'Inmueble',
      advisorName: advisor ? advisor.nombre : 'Asesor',
      propPrice: prop ? prop.precio : 0
    };
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Firmado':
        return 'bg-emerald-50 text-emerald-600 border-emerald-200';
      case 'Pendiente de Firma':
        return 'bg-amber-50 text-amber-600 border-amber-200';
      case 'Cancelado':
        return 'bg-rose-50 text-rose-600 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-500 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Gestión de Contratos</h2>
          <p className="text-brand-muted text-sm mt-1">
            Redacta, administra y firma contratos de venta o arriendo. La firma del contrato cierra el trato en el pipeline comercial en cascada.
          </p>
        </div>
        {hasWritePermission() && (
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-brand-coral hover:bg-brand-coralDark text-white px-5 py-3 rounded-2xl font-bold text-sm shadow-md shadow-brand-coral/20 transition-smooth self-start sm:self-auto"
          >
            <Plus className="h-5 w-5" />
            <span>Redactar Contrato</span>
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="bg-white p-5 rounded-3xl border border-brand-border shadow-sm flex flex-col sm:flex-row gap-4 items-center">
        {/* Buscador */}
        <div className="relative w-full sm:flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por cliente, propiedad o código de contrato..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral transition-smooth text-slate-700 font-medium"
          />
        </div>

        {/* Estado */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-auto px-4 py-3 bg-brand-light border border-brand-border rounded-2xl text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
        >
          <option value="">Todos los estados</option>
          <option value="Borrador">Borrador</option>
          <option value="Pendiente de Firma">Pendiente de Firma</option>
          <option value="Firmado">Firmado</option>
          <option value="Cancelado">Cancelado</option>
        </select>
      </div>

      {/* Listado de Contratos */}
      <div className="bg-white rounded-3xl border border-brand-border shadow-sm overflow-hidden">
        {filteredContracts.length === 0 ? (
          <div className="p-16 text-center text-brand-muted text-sm font-semibold space-y-2">
            <FileText className="h-8 w-8 mx-auto text-slate-300" />
            <p>No se encontraron registros de contratos.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-bold border-b border-brand-border uppercase tracking-wider">
                  <th className="px-6 py-4 font-semibold">Código</th>
                  <th className="px-6 py-4 font-semibold">Tipo</th>
                  <th className="px-6 py-4 font-semibold">Cliente</th>
                  <th className="px-6 py-4 font-semibold">Inmueble</th>
                  <th className="px-6 py-4 font-semibold">Valor Cierre</th>
                  <th className="px-6 py-4 font-semibold">Comisión</th>
                  <th className="px-6 py-4 font-semibold">Estado</th>
                  <th className="px-6 py-4 font-semibold text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-600">
                {filteredContracts.map((c) => {
                  const details = getContractDetails(c);
                  return (
                    <tr 
                      key={c.id} 
                      onClick={() => { setSelectedContract(c); setIsDetailOpen(true); }}
                      className="hover:bg-slate-50/50 transition-smooth cursor-pointer"
                    >
                      <td className="px-6 py-4 font-bold text-slate-800">
                        CON-{c.id.split('-')[1]}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          c.tipo === 'Venta' ? 'bg-orange-50 text-orange-600 border border-orange-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        }`}>
                          {c.tipo}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-extrabold text-slate-800">{details.clientName}</td>
                      <td className="px-6 py-4 max-w-[150px] truncate">{details.propTitle}</td>
                      <td className="px-6 py-4 font-bold text-slate-700">${c.precioFinal.toLocaleString()}</td>
                      <td className="px-6 py-4 font-semibold text-slate-500">${c.comisionCalculada.toLocaleString()}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-0.5 rounded-full border text-[9px] font-bold uppercase ${getStatusStyle(c.estadoFirma)}`}>
                          {c.estadoFirma}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1.5">
                          {c.estadoFirma !== 'Firmado' && c.estadoFirma !== 'Cancelado' && (
                            <>
                              <button
                                onClick={() => handleStatusChange(c.id, 'Firmado')}
                                className="px-2 py-1 rounded bg-emerald-50 text-brand-success border border-emerald-200 hover:bg-emerald-100 font-bold transition-smooth"
                              >
                                Firmar
                              </button>
                              {c.estadoFirma === 'Borrador' && (
                                <button
                                  onClick={() => handleStatusChange(c.id, 'Pendiente de Firma')}
                                  className="px-2 py-1 rounded bg-amber-50 text-brand-warning border border-amber-200 hover:bg-amber-100 font-bold transition-smooth"
                                >
                                  Publicar
                                </button>
                              )}
                            </>
                          )}
                          {c.estadoFirma !== 'Cancelado' && isAdmin && (
                            <button
                              onClick={() => handleStatusChange(c.id, 'Cancelado')}
                              className="px-2 py-1 rounded bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 font-bold transition-smooth"
                            >
                              Anular
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= MODAL REDACTAR CONTRATO ================= */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-brand-border w-full max-w-lg shadow-xl overflow-hidden animate-scale-in">
            {/* Cabecera */}
            <div className="p-6 border-b border-brand-border flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-black text-slate-800">Redactar Borrador de Contrato</h3>
              <button 
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Formulario */}
            <form onSubmit={handleCreateContract} className="p-6 space-y-4 text-xs font-semibold text-slate-600">
              {/* Oportunidad */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Vincular a Negociación Activa *</label>
                <select
                  value={formData.oportunidadId}
                  onChange={(e) => {
                    const opp = opportunities.find(o => o.id === e.target.value);
                    const prop = properties.find(p => p.id === opp?.propiedadId);
                    setFormData({
                      ...formData,
                      oportunidadId: e.target.value,
                      tipo: prop?.operacion === 'Venta' ? 'Venta' : 'Arrendamiento',
                      precioFinal: prop?.precio || 0
                    });
                  }}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 cursor-pointer"
                >
                  {eligibleOpps.map(opp => {
                    const client = clients.find(c => c.id === opp.clienteId);
                    const prop = properties.find(p => p.id === opp.propiedadId);
                    return (
                      <option key={opp.id} value={opp.id}>
                        {client?.nombre} · {prop?.titulo.substring(0, 25)}... (${prop?.precio.toLocaleString()})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Tipo de contrato */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Tipo de Contrato</label>
                  <input
                    type="text"
                    disabled
                    value={formData.tipo}
                    className="w-full px-4 py-2.5 bg-slate-100 border border-brand-border rounded-xl text-xs text-slate-500 font-bold"
                  />
                </div>

                {/* Fecha inicio */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Fecha de Inicio *</label>
                  <input
                    type="date"
                    required
                    value={formData.fechaInicio}
                    onChange={(e) => setFormData({...formData, fechaInicio: e.target.value})}
                    className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 font-medium cursor-pointer"
                  />
                </div>
              </div>

              {/* Valor de Cierre */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Valor de Cierre ($) *</label>
                <input
                  type="number"
                  required
                  value={formData.precioFinal}
                  onChange={(e) => setFormData({...formData, precioFinal: Number(e.target.value)})}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 font-medium"
                />
              </div>

              {/* Preview de comisiones */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                  <Calculator className="h-4 w-4 text-brand-coral" />
                  <span>Cálculo de Comisión IA/Negocio (RN-09):</span>
                </div>
                <span className="text-sm font-black text-brand-success">${comisionPreview.toLocaleString()}</span>
              </div>

              {/* Clausulas */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Cláusulas del Contrato</label>
                <textarea
                  value={formData.clausulas}
                  onChange={(e) => setFormData({...formData, clausulas: e.target.value})}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral text-slate-700 font-medium resize-none"
                />
              </div>

              <div className="pt-4 flex justify-end gap-2 border-t border-brand-border">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-brand-border text-slate-600 font-bold hover:bg-slate-50 transition-smooth"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-brand-coral hover:bg-brand-coralDark text-white font-bold shadow-md shadow-brand-coral/10 transition-smooth"
                >
                  Cargar Contrato
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL DETALLE DE CONTRATO ================= */}
      {isDetailOpen && selectedContract && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-brand-border w-full max-w-lg shadow-xl overflow-hidden animate-scale-in">
            
            {/* Cabecera */}
            <div className="p-6 border-b border-brand-border flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-black text-slate-800">
                  Ficha de Contrato (CON-{selectedContract.id.split('-')[1]})
                </h3>
                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Historial y cláusulas</span>
              </div>
              <button 
                onClick={() => setIsDetailOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Contenido */}
            <div className="p-6 space-y-5 text-xs max-h-[60vh] overflow-y-auto custom-scrollbar">
              
              {/* Información General */}
              {(() => {
                const details = getContractDetails(selectedContract);
                return (
                  <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Adquiriente / Inquilino</span>
                      <span className="font-extrabold text-slate-800 mt-0.5 block">{details.clientName}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Inmueble</span>
                      <span className="font-extrabold text-slate-850 mt-0.5 block truncate">{details.propTitle}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Asesor a Cargo</span>
                      <span className="font-semibold text-slate-700 mt-0.5 block">{details.advisorName}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Estado Firma</span>
                      <span className={`px-2 py-0.5 mt-1 rounded-full border text-[9px] font-bold uppercase inline-block ${
                        getStatusStyle(selectedContract.estadoFirma)
                      }`}>
                        {selectedContract.estadoFirma}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Valores Financieros */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4.5 rounded-2xl border border-slate-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-1 text-slate-600 font-bold">
                    <DollarSign className="h-4 w-4 text-brand-coral" />
                    <span>Precio Cierre:</span>
                  </div>
                  <span className="text-lg font-black text-slate-800">${selectedContract.precioFinal.toLocaleString()}</span>
                </div>
                <div className="space-y-1 border-l border-slate-200 pl-4">
                  <div className="flex items-center gap-1 text-slate-600 font-bold">
                    <Calculator className="h-4 w-4 text-brand-success" />
                    <span>Comisión Corretaje:</span>
                  </div>
                  <span className="text-lg font-black text-brand-success">${selectedContract.comisionCalculada.toLocaleString()}</span>
                </div>
              </div>

              {/* Fechas */}
              <div className="flex items-center gap-4 text-slate-500 font-semibold py-1">
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>Creado: {selectedContract.fechaCreacion}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>Inicio Vigencia: {selectedContract.fechaInicio}</span>
                </div>
              </div>

              {/* Cláusulas */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Términos y Cláusulas contractuales</span>
                <p className="text-slate-600 bg-brand-light p-3.5 rounded-2xl border border-brand-border leading-relaxed">
                  {selectedContract.clausulas}
                </p>
              </div>

              {/* Alerta de Implicaciones (RN-03) */}
              {selectedContract.estadoFirma === 'Firmado' && (
                <div className="bg-emerald-50 text-emerald-800 border border-emerald-200 p-4.5 rounded-2xl flex items-start gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h5 className="font-extrabold">Cierre en Cascada Completado:</h5>
                    <p className="text-[10.5px] leading-relaxed text-emerald-700">
                      Este contrato se encuentra firmado y cerrado legalmente. La propiedad ha sido marcada como no disponible (vendida/alquilada), las oportunidades se encuentran en Cerrado Ganado, y el lead score ha sido actualizado.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-brand-border bg-slate-50 flex items-center justify-between">
              {selectedContract.estadoFirma !== 'Cancelado' && isAdmin ? (
                <button
                  onClick={() => { handleStatusChange(selectedContract.id, 'Cancelado'); }}
                  className="flex items-center gap-1 text-slate-400 hover:text-rose-600 font-bold transition-smooth"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Anular Contrato</span>
                </button>
              ) : (
                <div></div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => setIsDetailOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-brand-border text-slate-600 font-bold hover:bg-slate-100 transition-smooth"
                >
                  Cerrar
                </button>
                {selectedContract.estadoFirma !== 'Firmado' && selectedContract.estadoFirma !== 'Cancelado' && hasWritePermission() && (
                  <button
                    onClick={() => { handleStatusChange(selectedContract.id, 'Firmado'); }}
                    className="px-5 py-2.5 rounded-xl bg-brand-coral hover:bg-brand-coralDark text-white font-bold transition-smooth"
                  >
                    Confirmar Firmas
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

// Componente para anulación rápida
const XCircle: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
  </svg>
);
