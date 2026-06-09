import React, { useState } from 'react';
import { useStore } from '../hooks/useStore';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/shared/Toast';
import { predictCloseProbability, getNextBestAction } from '../services/aiService';
import { 
  Plus, FileText, BrainCircuit, Trash2, X, AlertCircle, Sparkles
} from 'lucide-react';
import type { Opportunity } from '../types';

const STAGES: Array<{ id: Opportunity['stageId']; name: string; color: string; border: string; bg: string }> = [
  { id: 'Prospecto', name: 'Prospecto', color: 'text-slate-500', border: 'border-slate-200', bg: 'bg-slate-50' },
  { id: 'Contactado', name: 'Contactado', color: 'text-blue-600', border: 'border-blue-100', bg: 'bg-blue-50/30' },
  { id: 'Visita Programada', name: 'Visita Prog.', color: 'text-amber-600', border: 'border-amber-100', bg: 'bg-amber-50/20' },
  { id: 'Negociación', name: 'Negociación', color: 'text-orange-600', border: 'border-orange-100', bg: 'bg-orange-50/20' },
  { id: 'Contrato', name: 'Contrato', color: 'text-purple-600', border: 'border-purple-100', bg: 'bg-purple-50/20' },
  { id: 'Cerrado Ganado', name: 'Ganado 🎉', color: 'text-emerald-600', border: 'border-emerald-100', bg: 'bg-emerald-50/20' },
  { id: 'Cerrado Perdido', name: 'Perdido ❌', color: 'text-rose-600', border: 'border-rose-100', bg: 'bg-rose-50/10' }
];

export const PipelinePage: React.FC = () => {
  const { user, isAdmin, hasWritePermission } = useAuth();
  const toast = useToast();
  
  const { 
    opportunities, clients, properties, visits, contracts, users,
    addOpportunity, updateOpportunityStage, deleteOpportunity, addContract
  } = useStore();

  // --- ESTADOS ---
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Formulario Crear Oportunidad
  const [newOppData, setNewOppData] = useState({
    clienteId: '',
    propiedadId: '',
    stageId: 'Prospecto' as Opportunity['stageId'],
    presupuesto: 0
  });

  // --- MANEJADORES DRAG & DROP ---
  const handleDragStart = (e: React.DragEvent, oppId: string) => {
    e.dataTransfer.setData('text/plain', oppId);
  };

  const handleDrop = (e: React.DragEvent, targetStage: Opportunity['stageId']) => {
    e.preventDefault();
    const oppId = e.dataTransfer.getData('text/plain');
    if (!oppId) return;

    const opp = opportunities.find(o => o.id === oppId);
    if (!opp) return;

    // RBAC: Verificar permiso de escritura para este trato
    if (!hasWritePermission(opp.asesorId)) {
      toast.warning('No tienes permisos de edición sobre esta oportunidad.');
      return;
    }

    if (opp.stageId === targetStage) return;

    // Intentar actualización en store (el cual valida RN-03)
    const result = updateOpportunityStage(oppId, targetStage);
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message, 'Validación Comercial Bloqueada');
    }
  };

  // --- MANEJADORES CRUD ---
  const handleOpenCreateModal = () => {
    const availableClients = clients.filter(c => c.estadoLead !== 'Cerrado Ganado');
    const availableProps = properties.filter(p => p.estado === 'Disponible');

    setNewOppData({
      clienteId: availableClients[0]?.id || '',
      propiedadId: availableProps[0]?.id || '',
      stageId: 'Prospecto',
      presupuesto: availableProps[0]?.precio || 120000000
    });
    setIsCreateOpen(true);
  };

  const handleCreateOpportunity = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newOppData.clienteId || !newOppData.propiedadId || newOppData.presupuesto <= 0) {
      toast.error('Completa los campos obligatorios.');
      return;
    }

    // Validar si el inmueble está disponible
    const prop = properties.find(p => p.id === newOppData.propiedadId);
    if (prop && prop.estado !== 'Disponible') {
      toast.error('La propiedad seleccionada no se encuentra disponible (RN-02).');
      return;
    }

    addOpportunity({
      clienteId: newOppData.clienteId,
      propiedadId: newOppData.propiedadId,
      stageId: newOppData.stageId,
      presupuesto: Number(newOppData.presupuesto),
      asesorId: user.id // Oportunidad asignada al usuario activo que la crea
    });

    toast.success('Oportunidad comercial agregada al embudo.');
    setIsCreateOpen(false);
  };

  const handleDeleteOpp = (oppId: string) => {
    if (!isAdmin) {
      toast.error('Solo administradores pueden eliminar tratos (RN-04).');
      return;
    }

    if (confirm('¿Estás seguro de que deseas eliminar este trato comercial? Esto removerá el historial asociado en el pipeline.')) {
      const res = deleteOpportunity(oppId);
      if (res.success) {
        toast.success(res.message);
        setIsDetailOpen(false);
      } else {
        toast.error(res.message);
      }
    }
  };

  // --- CREAR CONTRATO RÁPIDO DESDE EL DETALLE ---
  const handleDraftContract = (opp: Opportunity) => {
    const oppContracts = contracts.filter(c => c.oportunidadId === opp.id);
    if (oppContracts.length > 0) {
      toast.warning('Esta oportunidad ya cuenta con un contrato registrado.');
      return;
    }

    const prop = properties.find(p => p.id === opp.propiedadId);
    if (!prop) return;

    // Crear contrato borrador
    addContract({
      oportunidadId: opp.id,
      tipo: prop.operacion === 'Venta' ? 'Venta' : 'Arrendamiento',
      precioFinal: prop.precio,
      fechaInicio: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0], // 7 días después
      clausulas: `Contrato de ${prop.operacion.toLowerCase()} de la propiedad ${prop.titulo}. Sujeto a firmas legales de las partes.`
    });

    // Cambiar etapa comercial a "Contrato"
    updateOpportunityStage(opp.id, 'Contrato');
    
    toast.success('Contrato en borrador redactado exitosamente. Ir al módulo de contratos para firmar.');
    setIsDetailOpen(false);
  };

  // --- UTILS LOOKUP ---
  const getClientName = (id: string) => clients.find(c => c.id === id)?.nombre || 'Cliente';
  const getPropertyDetail = (id: string) => properties.find(p => p.id === id);
  const getAdvisorName = (id: string) => users.find(u => u.id === id)?.nombre || 'Asesor';

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Pipeline Comercial</h2>
          <p className="text-brand-muted text-sm mt-1">
            Visualiza y administra tus negociaciones en vista Kanban. Utiliza Drag & Drop para avanzar y verifica la predicción IA de cierres.
          </p>
        </div>
        {hasWritePermission() && (
          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-brand-coral hover:bg-brand-coralDark text-white px-5 py-3 rounded-2xl font-bold text-sm shadow-md shadow-brand-coral/20 transition-smooth self-start sm:self-auto"
          >
            <Plus className="h-5 w-5" />
            <span>Crear Oportunidad</span>
          </button>
        )}
      </div>

      {/* Tablero Kanban Scrollable Horizontalmente */}
      <div className="overflow-x-auto pb-4 custom-scrollbar">
        <div className="flex gap-4 min-w-[1200px] h-[70vh]">
          {STAGES.map((stage) => {
            const stageOpps = opportunities.filter(o => o.stageId === stage.id);
            const stageTotalValue = stageOpps.reduce((sum, o) => {
              const prop = getPropertyDetail(o.propiedadId);
              return sum + (prop ? prop.precio : o.presupuesto);
            }, 0);

            return (
              <div
                key={stage.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`w-80 shrink-0 rounded-3xl border border-brand-border flex flex-col p-4 ${stage.bg} transition-smooth`}
              >
                {/* Cabecera de Columna */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-brand-border/60">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-black ${stage.color}`}>{stage.name}</span>
                    <span className="bg-slate-200/80 text-slate-600 px-2 py-0.5 rounded-lg text-[10px] font-black">
                      {stageOpps.length}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">
                    ${(stageTotalValue/1000000).toFixed(1)}M
                  </span>
                </div>

                {/* Zona de Tarjetas (Scrollable Interno) */}
                <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 custom-scrollbar">
                  {stageOpps.map((opp) => {
                    const client = clients.find(c => c.id === opp.clienteId);
                    const prop = getPropertyDetail(opp.propiedadId);
                    
                    // IA Predicción de Cierre
                    const closeProb = predictCloseProbability(opp, visits, prop);

                    return (
                      <div
                        key={opp.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, opp.id)}
                        onClick={() => {
                          setSelectedOpp(opp);
                          setIsDetailOpen(true);
                        }}
                        className="bg-white p-4.5 rounded-2xl border border-brand-border shadow-xs hover:shadow-md transition-smooth cursor-grab active:cursor-grabbing space-y-3"
                      >
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-slate-400 block uppercase">
                            OPP-{opp.id.split('-')[1]}
                          </span>
                          <h4 className="font-extrabold text-slate-800 text-xs truncate leading-tight">
                            {client ? client.nombre : 'Cliente'}
                          </h4>
                          <span className="text-[10px] text-brand-muted truncate block">
                            {prop ? prop.titulo : 'Inmueble'}
                          </span>
                        </div>

                        {/* Indicadores */}
                        <div className="flex items-center justify-between py-1 border-t border-slate-50 text-[10px]">
                          <div>
                            <span className="text-slate-400 block font-bold uppercase text-[8px] leading-none">Monto</span>
                            <span className="font-black text-slate-700">
                              ${(prop ? prop.precio : opp.presupuesto).toLocaleString()}
                            </span>
                          </div>

                          {/* IA Probabilidad Badge */}
                          <div className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 font-bold ${
                            closeProb.probability >= 70 
                              ? 'bg-emerald-50 text-brand-success border-emerald-100'
                              : closeProb.probability >= 40
                              ? 'bg-amber-50 text-brand-warning border-amber-100'
                              : 'bg-blue-50 text-brand-info border-blue-100'
                          }`}>
                            <Sparkles className="h-3 w-3 shrink-0" />
                            <span>{closeProb.probability}%</span>
                          </div>
                        </div>

                        {/* Footer Tarjeta */}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-50 text-[9px] text-slate-400">
                          <span>{opp.fechaActualizacion}</span>
                          <span className="font-semibold">{getAdvisorName(opp.asesorId).split(' ')[0]}</span>
                        </div>
                      </div>
                    );
                  })}

                  {stageOpps.length === 0 && (
                    <div className="text-center text-[10px] text-slate-400 py-8 border-2 border-dashed border-brand-border/40 rounded-2xl">
                      Arrastra tratos aquí
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= MODAL DETALLE DE OPORTUNIDAD (FICHA CON IA) ================= */}
      {isDetailOpen && selectedOpp && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-brand-border w-full max-w-lg shadow-xl overflow-hidden animate-scale-in">
            
            {/* Cabecera */}
            <div className="p-6 border-b border-brand-border flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-black text-slate-800">
                  Oportunidad Comercial (OPP-{selectedOpp.id.split('-')[1]})
                </h3>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Detalle del Pipeline e Inteligencia Predictiva</span>
              </div>
              <button 
                onClick={() => setIsDetailOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-smooth"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Contenido */}
            <div className="p-6 space-y-6 text-xs max-h-[70vh] overflow-y-auto custom-scrollbar">
              
              {/* Información Ficha */}
              <div className="grid grid-cols-2 gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Cliente Interesado</span>
                  <span className="font-extrabold text-slate-850 text-sm mt-0.5 block">
                    {getClientName(selectedOpp.clienteId)}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Inmueble de Interés</span>
                  <span className="font-extrabold text-slate-850 text-sm mt-0.5 block truncate">
                    {getPropertyDetail(selectedOpp.propiedadId)?.titulo || 'Inmueble'}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Etapa Comercial</span>
                  <span className="px-2.5 py-0.5 rounded-lg border font-bold bg-slate-100 text-slate-600 border-slate-200 uppercase text-[9px] mt-1 inline-block">
                    {selectedOpp.stageId}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Asesor Responsable</span>
                  <span className="font-semibold text-slate-700 mt-1 block">
                    {getAdvisorName(selectedOpp.asesorId)}
                  </span>
                </div>
              </div>

              {/* IA 1: Predicción de Cierre Comercial */}
              {(() => {
                const prop = getPropertyDetail(selectedOpp.propiedadId);
                const closeProb = predictCloseProbability(selectedOpp, visits, prop);
                return (
                  <div className="bg-slate-50 p-5 rounded-3xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <BrainCircuit className="h-4.5 w-4.5 text-brand-coral" />
                        <h4 className="font-extrabold text-slate-800">Probabilidad de Cierre Estimada IA</h4>
                      </div>
                      <span className="font-black text-sm text-brand-coral">{closeProb.probability}%</span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-brand-coral rounded-full transition-all duration-500" 
                        style={{ width: `${closeProb.probability}%` }}
                      ></div>
                    </div>

                    <p className="text-[10px] text-slate-500 leading-relaxed font-mono italic">
                      {closeProb.justification}
                    </p>
                  </div>
                );
              })()}

              {/* IA 2: Próxima Mejor Acción Recomendada */}
              {(() => {
                const clientName = getClientName(selectedOpp.clienteId);
                const propName = getPropertyDetail(selectedOpp.propiedadId)?.titulo || 'Propiedad';
                const nextAction = getNextBestAction(selectedOpp, clientName, propName);
                return (
                  <div className="bg-slate-900 text-white p-5 rounded-3xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="h-4.5 w-4.5 text-brand-coral" />
                        <h4 className="font-bold">Próxima Acción (Sugerencia IA)</h4>
                      </div>
                      <span className={`text-[8px] font-black px-2 py-0.5 rounded ${
                        nextAction.priority === 'Alta' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                      }`}>
                        Prioridad {nextAction.priority}
                      </span>
                    </div>

                    <div>
                      <h5 className="font-extrabold text-slate-100">{nextAction.action}</h5>
                      <div className="bg-slate-800 p-3 rounded-xl border border-slate-700/60 mt-1.5 italic text-[10px] text-slate-300 leading-relaxed font-mono">
                        "{nextAction.script}"
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Mensaje Informativo de Contrato */}
              {(() => {
                const oppContracts = contracts.filter(c => c.oportunidadId === selectedOpp.id);
                const signed = oppContracts.find(c => c.estadoFirma === 'Firmado');
                const hasBorrador = oppContracts.some(c => c.estadoFirma !== 'Firmado' && c.estadoFirma !== 'Cancelado');

                return (
                  <div className="p-4 rounded-2xl border border-brand-border bg-slate-50 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-700">Contrato Asociado:</h5>
                      {signed ? (
                        <p className="text-slate-500">
                          Hay un contrato <strong className="text-emerald-600">FIRMADO</strong> asociado. El trato está ganado.
                        </p>
                      ) : hasBorrador ? (
                        <p className="text-slate-500">
                          Hay un contrato en <strong className="text-brand-warning">BORRADOR/PENDIENTE</strong>. Ve al módulo de contratos para firmarlo y concretar la venta.
                        </p>
                      ) : (
                        <p className="text-slate-500">
                          No se han redactado borradores para este trato comercial. Requieres uno firmado para cerrar.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

            </div>

            {/* Acciones del Footer */}
            <div className="p-6 border-t border-brand-border bg-slate-50 flex items-center justify-between">
              {isAdmin ? (
                <button
                  onClick={() => handleDeleteOpp(selectedOpp.id)}
                  className="flex items-center gap-1.5 text-slate-400 hover:text-rose-600 transition-smooth font-bold"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Eliminar Trato</span>
                </button>
              ) : (
                <div></div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => setIsDetailOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-brand-border text-slate-600 font-bold hover:bg-slate-100 transition-smooth"
                >
                  Cerrar
                </button>
                
                {/* Botón de redactar contrato */}
                {['Negociación', 'Contrato'].includes(selectedOpp.stageId) && contracts.filter(c => c.oportunidadId === selectedOpp.id).length === 0 && (
                  <button
                    onClick={() => handleDraftContract(selectedOpp)}
                    className="flex items-center gap-1 bg-brand-coral hover:bg-brand-coralDark text-white px-4 py-2.5 rounded-xl font-bold shadow-sm shadow-brand-coral/10 transition-smooth"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Redactar Contrato</span>
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ================= MODAL CREAR OPORTUNIDAD ================= */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-brand-border w-full max-w-md shadow-xl overflow-hidden animate-scale-in">
            
            <div className="p-6 border-b border-brand-border flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-black text-slate-800">Cargar Nueva Oportunidad</h3>
              <button 
                onClick={() => setIsCreateOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-smooth"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOpportunity} className="p-6 space-y-4 text-xs font-semibold text-slate-600">
              {/* Cliente */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Seleccionar Cliente *</label>
                <select
                  value={newOppData.clienteId}
                  onChange={(e) => setNewOppData({...newOppData, clienteId: e.target.value})}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 cursor-pointer"
                >
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.nombre} (Pref. {c.ciudadPref})</option>
                  ))}
                </select>
              </div>

              {/* Propiedad */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Seleccionar Propiedad de Interés *</label>
                <select
                  value={newOppData.propiedadId}
                  onChange={(e) => {
                    const prop = properties.find(p => p.id === e.target.value);
                    setNewOppData({
                      ...newOppData,
                      propiedadId: e.target.value,
                      presupuesto: prop ? prop.precio : newOppData.presupuesto
                    });
                  }}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 cursor-pointer"
                >
                  {properties.filter(p => p.estado === 'Disponible').map(p => (
                    <option key={p.id} value={p.id}>{p.titulo} (${p.precio.toLocaleString()})</option>
                  ))}
                </select>
              </div>

              {/* Presupuesto */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Presupuesto del Trato comercial *</label>
                <input
                  type="number"
                  required
                  value={newOppData.presupuesto}
                  onChange={(e) => setNewOppData({...newOppData, presupuesto: Number(e.target.value)})}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 font-medium"
                />
              </div>

              {/* Etapa Comercial */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Etapa Inicial</label>
                <select
                  value={newOppData.stageId}
                  onChange={(e) => setNewOppData({...newOppData, stageId: e.target.value as Opportunity['stageId']})}
                  className="w-full px-4 py-2.5 bg-brand-light border border-brand-border rounded-xl text-xs focus:outline-none text-slate-700 cursor-pointer"
                >
                  <option value="Prospecto">Prospecto</option>
                  <option value="Contactado">Contactado</option>
                  <option value="Visita Programada">Visita Programada</option>
                  <option value="Negociación">Negociación</option>
                  <option value="Contrato">Contrato</option>
                </select>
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
                  Ingresar Trato
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
