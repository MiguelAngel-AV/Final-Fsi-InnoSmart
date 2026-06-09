import { create } from 'zustand';
import type { User, Client, Property, Opportunity, Visit, Contract } from '../types';
import { usersMock } from '../mockData/users';
import { clientsMock } from '../mockData/clients';
import { propertiesMock } from '../mockData/properties';
import { opportunitiesMock } from '../mockData/opportunities';
import { visitsMock } from '../mockData/visits';
import { contractsMock } from '../mockData/contracts';
import { checkVisitCollision, calculateCommission } from '../services/businessRules';
import { calculateLeadScoring } from '../services/aiService';

interface StoreState {
  // Entidades en memoria
  users: User[];
  clients: Client[];
  properties: Property[];
  opportunities: Opportunity[];
  visits: Visit[];
  contracts: Contract[];
  
  // Seguridad y RBAC (Demostración)
  currentUser: User;
  
  // Acciones globales
  setCurrentUser: (userId: string) => void;
  resetAllData: () => void;
  
  // Clientes CRUD
  addClient: (client: Omit<Client, 'id' | 'score' | 'fechaCreacion' | 'fechaUltimoContacto'>) => void;
  updateClient: (client: Client) => void;
  deleteClient: (clientId: string) => { success: boolean; message: string };
  
  // Propiedades CRUD
  addProperty: (property: Omit<Property, 'id' | 'estado'>) => void;
  updateProperty: (property: Property) => void;
  deleteProperty: (propertyId: string) => { success: boolean; message: string };
  
  // Oportunidades CRUD
  addOpportunity: (opp: Omit<Opportunity, 'id' | 'fechaCreacion' | 'fechaActualizacion'>) => void;
  updateOpportunityStage: (oppId: string, stageId: Opportunity['stageId']) => { success: boolean; message: string };
  deleteOpportunity: (oppId: string) => { success: boolean; message: string };
  
  // Visitas CRUD
  addVisit: (visit: Omit<Visit, 'id' | 'estado'>) => { success: boolean; message: string };
  updateVisitStatus: (visitId: string, status: Visit['estado'], observaciones?: string) => void;
  deleteVisit: (visitId: string) => void;
  
  // Contratos CRUD
  addContract: (contract: Omit<Contract, 'id' | 'comisionCalculada' | 'estadoFirma' | 'fechaCreacion'>) => void;
  updateContractStatus: (contractId: string, status: Contract['estadoFirma']) => { success: boolean; message: string };
}

export const useStore = create<StoreState>((set, get) => ({
  // Inicialización de datos
  users: usersMock,
  clients: clientsMock,
  properties: propertiesMock,
  opportunities: opportunitiesMock,
  visits: visitsMock,
  contracts: contractsMock,
  
  // Usuario inicial: Sofía Romero (Admin) para ver todo por defecto
  currentUser: usersMock[0],
  
  setCurrentUser: (userId) => {
    const user = get().users.find(u => u.id === userId);
    if (user) {
      set({ currentUser: user });
    }
  },
  
  resetAllData: () => {
    set({
      users: usersMock,
      clients: clientsMock,
      properties: propertiesMock,
      opportunities: opportunitiesMock,
      visits: visitsMock,
      contracts: contractsMock,
      currentUser: usersMock[0]
    });
  },
  
  // --- CLIENTES ---
  addClient: (clientData) => {
    const newClient: Client = {
      ...clientData,
      id: `cli-${Date.now()}`,
      score: 40, // Score inicial por defecto
      fechaCreacion: new Date().toISOString().split('T')[0],
      fechaUltimoContacto: new Date().toISOString().split('T')[0]
    };
    
    // Calcular Lead Scoring Inicial
    const scoringResult = calculateLeadScoring(newClient, [], []);
    newClient.score = scoringResult.score;
    
    set((state) => ({
      clients: [newClient, ...state.clients]
    }));
  },
  
  updateClient: (updatedClient) => {
    set((state) => {
      // Recalcular Lead Scoring ante modificaciones
      const clientVisits = state.visits.filter(v => v.clienteId === updatedClient.id);
      const clientOpps = state.opportunities.filter(o => o.clienteId === updatedClient.id);
      const scoringResult = calculateLeadScoring(updatedClient, clientVisits, clientOpps);
      
      const newClient = { ...updatedClient, score: scoringResult.score };
      
      return {
        clients: state.clients.map(c => c.id === updatedClient.id ? newClient : c)
      };
    });
  },
  
  deleteClient: (clientId) => {
    const state = get();
    
    // RN-04: Restricciones de integridad referencial
    const activeOpps = state.opportunities.filter(o => o.clienteId === clientId && o.stageId !== 'Cerrado Ganado' && o.stageId !== 'Cerrado Perdido');
    if (activeOpps.length > 0) {
      return { success: false, message: 'No se puede eliminar el cliente. Tiene oportunidades comerciales activas en el pipeline.' };
    }
    
    const scheduledVisits = state.visits.filter(v => v.clienteId === clientId && v.estado === 'Programada');
    if (scheduledVisits.length > 0) {
      return { success: false, message: 'No se puede eliminar el cliente. Tiene visitas agendadas pendientes.' };
    }
    
    set({
      clients: state.clients.filter(c => c.id !== clientId)
    });
    return { success: true, message: 'Cliente eliminado correctamente.' };
  },
  
  // --- PROPIEDADES ---
  addProperty: (propertyData) => {
    const newProp: Property = {
      ...propertyData,
      id: `prop-${Date.now()}`,
      estado: 'Disponible'
    };
    set((state) => ({
      properties: [newProp, ...state.properties]
    }));
  },
  
  updateProperty: (updatedProperty) => {
    set((state) => ({
      properties: state.properties.map(p => p.id === updatedProperty.id ? updatedProperty : p)
    }));
  },
  
  deleteProperty: (propertyId) => {
    const state = get();
    
    // RN-04: Integridad referencial
    const linkedOpps = state.opportunities.filter(o => o.propiedadId === propertyId);
    if (linkedOpps.length > 0) {
      return { success: false, message: 'No se puede eliminar el inmueble. Está vinculado a negociaciones en el pipeline comercial.' };
    }
    
    const linkedVisits = state.visits.filter(v => v.propiedadId === propertyId);
    if (linkedVisits.length > 0) {
      return { success: false, message: 'No se puede eliminar el inmueble. Cuenta con un historial o agenda de visitas registradas.' };
    }
    
    set({
      properties: state.properties.filter(p => p.id !== propertyId)
    });
    return { success: true, message: 'Propiedad eliminada correctamente.' };
  },
  
  // --- OPORTUNIDADES ---
  addOpportunity: (oppData) => {
    const newOpp: Opportunity = {
      ...oppData,
      id: `opp-${Date.now()}`,
      fechaCreacion: new Date().toISOString().split('T')[0],
      fechaActualizacion: new Date().toISOString().split('T')[0]
    };
    
    set((state) => {
      // Al crear oportunidad, sincronizar el estado del cliente con la etapa
      const updatedClients = state.clients.map(c => 
        c.id === oppData.clienteId ? { ...c, estadoLead: oppData.stageId, fechaUltimoContacto: newOpp.fechaActualizacion } : c
      );
      return {
        opportunities: [newOpp, ...state.opportunities],
        clients: updatedClients
      };
    });
    
    // Recalcular Lead Scoring
    const client = get().clients.find(c => c.id === oppData.clienteId);
    if (client) get().updateClient(client);
  },
  
  updateOpportunityStage: (oppId, stageId) => {
    const state = get();
    const opportunity = state.opportunities.find(o => o.id === oppId);
    if (!opportunity) return { success: false, message: 'Oportunidad no encontrada.' };
    
    // RN-03: Si pasa a Cerrado Ganado, validar que tenga un contrato firmado
    if (stageId === 'Cerrado Ganado') {
      const contract = state.contracts.find(c => c.oportunidadId === oppId && c.estadoFirma === 'Firmado');
      if (!contract) {
        return { success: false, message: 'Para cerrar una venta exitosamente (Cerrado Ganado), debe existir un contrato firmado asociado.' };
      }
    }
    
    const updatedOpp = {
      ...opportunity,
      stageId,
      fechaActualizacion: new Date().toISOString().split('T')[0]
    };
    
    set({
      opportunities: state.opportunities.map(o => o.id === oppId ? updatedOpp : o),
      clients: state.clients.map(c => 
        c.id === opportunity.clienteId ? { ...c, estadoLead: stageId, fechaUltimoContacto: updatedOpp.fechaActualizacion } : c
      )
    });
    
    // Recalcular scoring del cliente
    const client = get().clients.find(c => c.id === opportunity.clienteId);
    if (client) get().updateClient(client);
    
    return { success: true, message: 'Etapa del pipeline actualizada.' };
  },
  
  deleteOpportunity: (oppId) => {
    const state = get();
    const linkedContracts = state.contracts.filter(c => c.oportunidadId === oppId);
    if (linkedContracts.length > 0) {
      return { success: false, message: 'No se puede eliminar la oportunidad. Tiene contratos registrados.' };
    }
    
    set({
      opportunities: state.opportunities.filter(o => o.id !== oppId)
    });
    return { success: true, message: 'Oportunidad eliminada correctamente.' };
  },
  
  // --- VISITAS ---
  addVisit: (visitData) => {
    const state = get();
    
    // RN-02: Validar colisión de visitas en el bloque horario
    const collisionCheck = checkVisitCollision(state.visits, visitData);
    if (collisionCheck.collision) {
      return { success: false, message: collisionCheck.reason || 'Colisión de agenda detectada.' };
    }
    
    const newVisit: Visit = {
      ...visitData,
      id: `vis-${Date.now()}`,
      estado: 'Programada'
    };
    
    // Mover etapa comercial a "Visita Programada" si la etapa era inferior
    const opportunity = state.opportunities.find(o => o.clienteId === visitData.clienteId && o.propiedadId === visitData.propiedadId);
    let updatedOpps = state.opportunities;
    let updatedClients = state.clients;
    
    if (opportunity) {
      const isPriorStage = ['Prospecto', 'Contactado'].includes(opportunity.stageId);
      if (isPriorStage) {
        updatedOpps = state.opportunities.map(o => o.id === opportunity.id ? { ...o, stageId: 'Visita Programada', fechaActualizacion: newVisit.fecha } : o);
        updatedClients = state.clients.map(c => c.id === visitData.clienteId ? { ...c, estadoLead: 'Visita Programada', fechaUltimoContacto: newVisit.fecha } : c);
      }
    }
    
    set({
      visits: [newVisit, ...state.visits],
      opportunities: updatedOpps,
      clients: updatedClients
    });
    
    // Recalcular scoring del cliente
    const client = get().clients.find(c => c.id === visitData.clienteId);
    if (client) get().updateClient(client);
    
    return { success: true, message: 'Visita programada de forma exitosa.' };
  },
  
  updateVisitStatus: (visitId, status, observaciones = '') => {
    set((state) => {
      const updatedVisits = state.visits.map(v => 
        v.id === visitId ? { ...v, estado: status, observaciones } : v
      );
      
      const visit = state.visits.find(v => v.id === visitId);
      if (visit && status === 'Realizada') {
        // Al realizar la visita, disparar recálculo de scoring del cliente
        setTimeout(() => {
          const client = get().clients.find(c => c.id === visit.clienteId);
          if (client) get().updateClient(client);
        }, 50);
      }
      
      return { visits: updatedVisits };
    });
  },
  
  deleteVisit: (visitId) => {
    set((state) => ({
      visits: state.visits.filter(v => v.id !== visitId)
    }));
  },
  
  // --- CONTRATOS ---
  addContract: (contractData) => {
    const state = get();
    const opportunity = state.opportunities.find(o => o.id === contractData.oportunidadId);
    if (!opportunity) return;
    
    const property = state.properties.find(p => p.id === opportunity.propiedadId);
    if (!property) return;
    
    // Calcular Comisión
    const comision = calculateCommission(contractData.precioFinal, contractData.tipo);
    
    const newContract: Contract = {
      ...contractData,
      id: `con-${Date.now()}`,
      comisionCalculada: comision,
      estadoFirma: 'Borrador',
      fechaCreacion: new Date().toISOString().split('T')[0]
    };
    
    set({
      contracts: [newContract, ...state.contracts]
    });
  },
  
  updateContractStatus: (contractId, status) => {
    const state = get();
    const contract = state.contracts.find(c => c.id === contractId);
    if (!contract) return { success: false, message: 'Contrato no encontrado.' };
    
    const opportunity = state.opportunities.find(o => o.id === contract.oportunidadId);
    if (!opportunity) return { success: false, message: 'Oportunidad asociada no encontrada.' };
    
    const updatedContract = { ...contract, estadoFirma: status };
    let updatedOpps = state.opportunities;
    let updatedProps = state.properties;
    let updatedClients = state.clients;
    
    // Si pasa a Firmado
    if (status === 'Firmado') {
      // 1. Oportunidad en stage "Cerrado Ganado"
      updatedOpps = state.opportunities.map(o => 
        o.id === opportunity.id ? { ...o, stageId: 'Cerrado Ganado', fechaActualizacion: new Date().toISOString().split('T')[0] } : o
      );
      
      // 2. Propiedad bloqueada (Vendida o Alquilada)
      const targetState = contract.tipo === 'Venta' ? 'Vendida' : 'Alquilada';
      updatedProps = state.properties.map(p => 
        p.id === opportunity.propiedadId ? { ...p, estado: targetState } : p
      );
      
      // 3. Cliente en estado "Cerrado Ganado"
      updatedClients = state.clients.map(c => 
        c.id === opportunity.clienteId ? { ...c, estadoLead: 'Cerrado Ganado', fechaUltimoContacto: new Date().toISOString().split('T')[0] } : c
      );
      
      // 4. Cancelación en cascada de visitas pendientes a esta propiedad
      set((prev) => ({
        visits: prev.visits.map(v => 
          v.propiedadId === opportunity.propiedadId && v.estado === 'Programada' ? { ...v, estado: 'Cancelada', observaciones: 'Cancelada automáticamente debido al cierre del inmueble.' } : v
        )
      }));
    }
    
    // Si pasa a Cancelado
    if (status === 'Cancelado') {
      // 1. Revertir propiedad a "Disponible"
      updatedProps = state.properties.map(p => 
        p.id === opportunity.propiedadId ? { ...p, estado: 'Disponible' } : p
      );
      
      // 2. Revertir oportunidad a "Negociación"
      updatedOpps = state.opportunities.map(o => 
        o.id === opportunity.id ? { ...o, stageId: 'Negociación', fechaActualizacion: new Date().toISOString().split('T')[0] } : o
      );
      
      // 3. Revertir cliente a "Negociación"
      updatedClients = state.clients.map(c => 
        c.id === opportunity.clienteId ? { ...c, estadoLead: 'Negociación', fechaUltimoContacto: new Date().toISOString().split('T')[0] } : c
      );
    }
    
    set({
      contracts: state.contracts.map(c => c.id === contractId ? updatedContract : c),
      opportunities: updatedOpps,
      properties: updatedProps,
      clients: updatedClients
    });
    
    // Recalcular scoring del cliente
    setTimeout(() => {
      const client = get().clients.find(c => c.id === opportunity.clienteId);
      if (client) get().updateClient(client);
    }, 50);
    
    return { success: true, message: `El contrato ha sido marcado como ${status}.` };
  }
}));
