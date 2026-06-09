import React from 'react';
import { useStore } from '../hooks/useStore';
import { useAuth } from '../hooks/useAuth';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, AreaChart, Area
} from 'recharts';
import {
  DollarSign, Activity, Award, BarChart3, Calendar,
  Briefcase, TrendingUp, ChevronRight, Percent
} from 'lucide-react';
import { getNextBestAction } from '../services/aiService';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { opportunities, visits, contracts, clients, properties } = useStore();

  // --- 1. CALCULOS DE KPIS DINÁMICOS ---
  // Total Revenue: Suma de precioFinal de contratos firmados
  const signedContracts = contracts.filter(c => c.estadoFirma === 'Firmado');
  const totalRevenue = signedContracts.reduce((sum, c) => sum + c.precioFinal, 0);

  // Active Deals: Oportunidades que no están en etapa final cerrada
  const activeOpportunities = opportunities.filter(o => o.stageId !== 'Cerrado Ganado' && o.stageId !== 'Cerrado Perdido');
  const activeDealsCount = activeOpportunities.length;

  // Win Rate: Cerrado Ganado / (Cerrado Ganado + Cerrado Perdido)
  const closedWon = opportunities.filter(o => o.stageId === 'Cerrado Ganado').length;
  const closedLost = opportunities.filter(o => o.stageId === 'Cerrado Perdido').length;
  const totalClosed = closedWon + closedLost;
  const winRate = totalClosed > 0 ? (closedWon / totalClosed) * 100 : 0;

  // Average Deal Size: Promedio de precioFinal de contratos firmados
  const avgDealSize = signedContracts.length > 0 ? totalRevenue / signedContracts.length : 0;

  // Propiedades disponibles
  const availablePropertiesCount = properties.filter(p => p.estado === 'Disponible').length;
  const soldPropertiesCount = properties.filter(p => p.estado === 'Vendida' || p.estado === 'Alquilada').length;

  // Clientes activos
  const activeClientsCount = clients.length;

  // Visitas programadas pendientes
  const pendingVisitsCount = visits.filter(v => v.estado === 'Programada').length;

  // --- 2. CONFIGURACIÓN DE GRÁFICOS ---
  // Gráfico A: Ventas por Mes (basado en fecha de creación de contratos firmados)
  const salesByMonth = React.useMemo(() => {
    const signed = contracts.filter(c => c.estadoFirma === 'Firmado');
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const monthlyData = months.map((m) => ({ name: m, Ventas: 0 }));

    signed.forEach(c => {
      if (c.fechaCreacion) {
        const monthIndex = new Date(c.fechaCreacion).getMonth();
        if (monthIndex >= 0 && monthIndex < 12) {
          monthlyData[monthIndex].Ventas += c.precioFinal;
        }
      }
    });

    // Filtramos meses para mostrar solo hasta el mes actual (por ejemplo, Junio en nuestra simulación de 2026)
    return monthlyData.slice(0, 6);
  }, [contracts]);

  // Gráfico B: Revenue Estimado por Etapa del Pipeline
  const revenueByStage = React.useMemo(() => {
    const stages = [
      { id: 'Prospecto', name: 'Prospecto' },
      { id: 'Contactado', name: 'Contactado' },
      { id: 'Visita Programada', name: 'Visita' },
      { id: 'Negociación', name: 'Negociación' },
      { id: 'Contrato', name: 'Contrato' }
    ];

    return stages.map(s => {
      const stageOpps = opportunities.filter(o => o.stageId === s.id);
      const totalEstimated = stageOpps.reduce((sum, o) => {
        // Buscar el precio de la propiedad si aplica, de lo contrario usar presupuesto
        const prop = properties.find(p => p.id === o.propiedadId);
        return sum + (prop ? prop.precio : o.presupuesto);
      }, 0);

      return {
        name: s.name,
        Valor: totalEstimated
      };
    });
  }, [opportunities, properties]);



  // Gráfico D: Propiedades más consultadas (Visitas por propiedad)
  const mostConsultedProperties = React.useMemo(() => {
    const visitCounts: Record<string, number> = {};
    visits.forEach(v => {
      if (v.estado !== 'Cancelada') {
        visitCounts[v.propiedadId] = (visitCounts[v.propiedadId] || 0) + 1;
      }
    });

    const data = Object.keys(visitCounts).map(propId => {
      const prop = properties.find(p => p.id === propId);
      return {
        name: prop ? prop.titulo.substring(0, 15) + '...' : 'Propiedad Desconocida',
        Visitas: visitCounts[propId]
      };
    });

    return data.sort((a, b) => b.Visitas - a.Visitas).slice(0, 5);
  }, [visits, properties]);

  // --- 3. RECOPILACIÓN DE LISTADOS PARA TABLAS ---
  // Oportunidades recientes
  const recentOpps = React.useMemo(() => {
    return opportunities
      .slice(0, 5)
      .map(o => {
        const client = clients.find(c => c.id === o.clienteId);
        const prop = properties.find(p => p.id === o.propiedadId);
        return {
          ...o,
          clientName: client ? client.nombre : 'Cliente Desconocido',
          propertyName: prop ? prop.titulo : 'Inmueble Desconocido',
          value: prop ? prop.precio : o.presupuesto
        };
      });
  }, [opportunities, clients, properties]);

  // Próximas visitas programadas
  const upcomingVisitsList = React.useMemo(() => {
    return visits
      .filter(v => v.estado === 'Programada')
      .slice(0, 5)
      .map(v => {
        const client = clients.find(c => c.id === v.clienteId);
        const prop = properties.find(p => p.id === v.propiedadId);
        return {
          ...v,
          clientName: client ? client.nombre : 'Cliente Desconocido',
          propertyName: prop ? prop.titulo : 'Inmueble Desconocido'
        };
      });
  }, [visits, clients, properties]);

  // --- 4. IA - PRÓXIMAS ACCIONES RECOMENDADAS ---
  // Obtenemos las próximas acciones más prioritarias basadas en oportunidades activas
  const aiRecommendations = React.useMemo(() => {
    // Si es Asesor, solo recomendar sobre sus oportunidades. Si es Admin o Gerente, sobre todas.
    const eligibleOpps = user.rol === 'Asesor Inmobiliario'
      ? activeOpportunities.filter(o => o.asesorId === user.id)
      : activeOpportunities;

    return eligibleOpps
      .slice(0, 3)
      .map(opp => {
        const client = clients.find(c => c.id === opp.clienteId);
        const prop = properties.find(p => p.id === opp.propiedadId);
        const clientName = client ? client.nombre : 'Cliente';
        const propName = prop ? prop.titulo : 'Propiedad';
        const recommendation = getNextBestAction(opp, clientName, propName);
        return {
          oppId: opp.id,
          clientName,
          propertyName: propName,
          ...recommendation
        };
      });
  }, [activeOpportunities, clients, properties, user]);

  return (
    <div className="space-y-8">
      {/* Saludo y Rol */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Dashboard Ejecutivo</h2>
          <p className="text-brand-muted text-sm mt-1">
            Análisis general de rendimiento comercial en tiempo real para InmoSmart CRM.
          </p>
        </div>
        <div className="bg-brand-card px-4 py-2 rounded-2xl border border-brand-border flex items-center gap-2.5 shadow-sm text-xs text-brand-muted">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-success animate-pulse"></span>
          <span>Simulando como <strong>{user.nombre}</strong> ({user.rol})</span>
        </div>
      </div>

      {/* Grid de KPIs principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI 1: Total Revenue */}
        <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm flex items-center justify-between transition-smooth hover:shadow-md hover:scale-[1.01]">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Volumen Cierre</span>
            <h3 className="text-2xl font-black text-slate-800">${totalRevenue.toLocaleString()}</h3>
            <div className="flex items-center gap-1 text-emerald-600 text-xs font-bold">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>+12.3% vs mes anterior</span>
            </div>
          </div>
          <div className="h-12 w-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-brand-success">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 2: Active Deals */}
        <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm flex items-center justify-between transition-smooth hover:shadow-md hover:scale-[1.01]">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tratos Activos</span>
            <h3 className="text-2xl font-black text-slate-800">{activeDealsCount}</h3>
            <p className="text-slate-400 text-xs font-medium">En embudo de negociación</p>
          </div>
          <div className="h-12 w-12 bg-blue-50 rounded-2xl flex items-center justify-center text-brand-info">
            <Activity className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 3: Win Rate */}
        <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm flex items-center justify-between transition-smooth hover:shadow-md hover:scale-[1.01]">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tasa Cierre (Win Rate)</span>
            <h3 className="text-2xl font-black text-slate-800">{winRate.toFixed(1)}%</h3>
            <div className="flex items-center gap-1 text-brand-coral text-xs font-bold">
              <Award className="h-3.5 w-3.5" />
              <span>Eficiencia comercial alta</span>
            </div>
          </div>
          <div className="h-12 w-12 bg-rose-50 rounded-2xl flex items-center justify-center text-brand-coral">
            <Percent className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 4: Avg Deal Size */}
        <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm flex items-center justify-between transition-smooth hover:shadow-md hover:scale-[1.01]">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ticket Promedio</span>
            <h3 className="text-2xl font-black text-slate-800">${Math.round(avgDealSize).toLocaleString()}</h3>
            <p className="text-slate-400 text-xs font-medium">Valor promedio de contratos</p>
          </div>
          <div className="h-12 w-12 bg-amber-50 rounded-2xl flex items-center justify-center text-brand-warning">
            <BarChart3 className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Mini KPIs de Inventario / Visitas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-3xl border border-brand-border/60">
        <div className="text-center p-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inmuebles Libres</span>
          <div className="text-lg font-black text-slate-800 mt-0.5">{availablePropertiesCount}</div>
        </div>
        <div className="text-center p-2 border-l border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inmuebles Cerrados</span>
          <div className="text-lg font-black text-slate-800 mt-0.5">{soldPropertiesCount}</div>
        </div>
        <div className="text-center p-2 border-l border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Prospectos Totales</span>
          <div className="text-lg font-black text-slate-800 mt-0.5">{activeClientsCount}</div>
        </div>
        <div className="text-center p-2 border-l border-slate-200">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Visitas Pendientes</span>
          <div className="text-lg font-black text-slate-800 mt-0.5">{pendingVisitsCount}</div>
        </div>
      </div>

      {/* Sección de Gráficos Recharts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico 1: Ventas Acumuladas */}
        <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-base font-bold text-slate-800">Crecimiento Mensual de Ventas</h4>
              <p className="text-xs text-brand-muted">Ingresos generados por contratos firmados.</p>
            </div>
            <TrendingUp className="h-5 w-5 text-slate-400" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesByMonth}>
                <defs>
                  <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF6B57" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#FF6B57" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000)}k`} />
                <Tooltip formatter={(value) => [`$${Number(value || 0).toLocaleString()}`, 'Ventas']} />
                <Area type="monotone" dataKey="Ventas" stroke="#FF6B57" strokeWidth={2.5} fillOpacity={1} fill="url(#colorVentas)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 2: Estimado por Etapa de Negocio */}
        <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-base font-bold text-slate-800">Volumen Financiero por Etapa</h4>
              <p className="text-xs text-brand-muted">Suma del presupuesto de oportunidades activas por etapa.</p>
            </div>
            <Briefcase className="h-5 w-5 text-slate-400" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByStage}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000)}k`} />
                <Tooltip formatter={(value) => [`$${Number(value || 0).toLocaleString()}`, 'Valor Estimado']} />
                <Bar dataKey="Valor" fill="#3B82F6" radius={[6, 6, 0, 0]} barSize={35}>
                  {revenueByStage.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={index === 3 || index === 4 ? '#FF6B57' : '#3B82F6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Fila Inferior: Listas Operativas vs Recomendaciones IA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna 1 y 2: Tablas Operativas */}
        <div className="lg:col-span-2 space-y-6">
          {/* Subtabla A: Oportunidades Recientes */}
          <div className="bg-white rounded-3xl border border-brand-border shadow-sm overflow-hidden">
            <div className="p-6 border-b border-brand-border flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-slate-800">Negociaciones Recientes</h4>
                <p className="text-xs text-brand-muted">Últimas oportunidades de negocio ingresadas.</p>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-400" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 font-bold border-b border-brand-border uppercase tracking-wider">
                    <th className="px-6 py-3 font-semibold">Cliente</th>
                    <th className="px-6 py-3 font-semibold">Inmueble</th>
                    <th className="px-6 py-3 font-semibold">Monto</th>
                    <th className="px-6 py-3 font-semibold">Etapa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-600">
                  {recentOpps.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/55 transition-smooth">
                      <td className="px-6 py-4 font-bold text-slate-800">{o.clientName}</td>
                      <td className="px-6 py-4 max-w-[150px] truncate">{o.propertyName}</td>
                      <td className="px-6 py-4 font-semibold text-slate-700">${o.value.toLocaleString()}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${o.stageId === 'Contrato' || o.stageId === 'Cerrado Ganado'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            : o.stageId === 'Negociación'
                              ? 'bg-blue-50 text-brand-info border border-blue-100'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}>
                          {o.stageId}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Subtabla B: Próximas Visitas */}
          <div className="bg-white rounded-3xl border border-brand-border shadow-sm overflow-hidden">
            <div className="p-6 border-b border-brand-border flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-slate-800">Visitas de Clientes Agendadas</h4>
                <p className="text-xs text-brand-muted">Cronograma próximo de visitas físicas.</p>
              </div>
              <Calendar className="h-5 w-5 text-slate-400" />
            </div>
            {upcomingVisitsList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-semibold">
                No hay visitas programadas próximas.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-bold border-b border-brand-border uppercase tracking-wider">
                      <th className="px-6 py-3 font-semibold">Fecha</th>
                      <th className="px-6 py-3 font-semibold">Hora</th>
                      <th className="px-6 py-3 font-semibold">Cliente</th>
                      <th className="px-6 py-3 font-semibold">Inmueble</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-600">
                    {upcomingVisitsList.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/55 transition-smooth">
                        <td className="px-6 py-4 font-bold text-slate-700">{v.fecha}</td>
                        <td className="px-6 py-4 font-semibold text-slate-500">{v.hora}</td>
                        <td className="px-6 py-4 text-slate-800">{v.clientName}</td>
                        <td className="px-6 py-4 truncate max-w-[150px]">{v.propertyName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Columna 3: Widget de IA de Próximas Acciones */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-slate-900 to-slate-850 text-white p-6 rounded-3xl shadow-lg border border-slate-800 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 rounded-xl bg-brand-coral/20 items-center justify-center text-brand-coral">
                  ⚡
                </span>
                <h4 className="text-base font-extrabold tracking-tight">Acciones IA Recomendadas</h4>
              </div>
              <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 bg-brand-coral rounded-full text-white tracking-wider">
                Copiloto
              </span>
            </div>

            <p className="text-slate-400 text-[11px] leading-relaxed">
              Analizando las etapas comerciales y el historial de interacciones para recomendar las tareas más eficientes para el día de hoy:
            </p>

            <div className="space-y-4">
              {aiRecommendations.length === 0 ? (
                <div className="text-center text-slate-500 text-xs py-4">
                  No hay recomendaciones de acción para las oportunidades activas.
                </div>
              ) : (
                aiRecommendations.map((rec, i) => (
                  <div key={i} className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/50 space-y-2.5 transition-smooth hover:bg-slate-800">
                    <div className="flex items-center justify-between">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${rec.priority === 'Alta'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                        Prioridad {rec.priority}
                      </span>
                      <span className="text-[10px] text-slate-500 font-bold">Oportunidad {rec.oppId.split('-')[1]}</span>
                    </div>

                    <div className="space-y-0.5">
                      <h5 className="text-xs font-black text-slate-100">{rec.action}</h5>
                      <p className="text-[10px] text-slate-400">
                        {rec.clientName} · <span className="italic">{rec.propertyName.substring(0, 20)}...</span>
                      </p>
                    </div>

                    {/* Script Sugerido */}
                    <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800 text-[10px] text-slate-300 font-mono italic leading-relaxed">
                      "{rec.script}"
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Gráfico Adicional: Propiedades más deseadas */}
          <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Propiedades Más Consultadas</h4>
            <div className="h-44">
              {mostConsultedProperties.length === 0 ? (
                <div className="text-center text-slate-400 text-xs py-10">
                  Sin registros de visitas suficientes.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mostConsultedProperties} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                    <XAxis type="number" stroke="#94A3B8" fontSize={9} tickLine={false} />
                    <YAxis dataKey="name" type="category" stroke="#94A3B8" fontSize={9} tickLine={false} width={80} />
                    <Tooltip formatter={(value) => [value, 'Visitas']} />
                    <Bar dataKey="Visitas" fill="#FF6B57" radius={[0, 4, 4, 0]} barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
