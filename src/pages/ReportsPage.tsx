import React, { useState, useMemo } from 'react';
import { useStore } from '../hooks/useStore';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/shared/Toast';
import { generateNarrativeReport } from '../services/aiService';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { 
  BarChart3, FileText, Sparkles, Clipboard, ShieldAlert, CheckCircle
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { canAccessReports } = useAuth();
  const toast = useToast();
  
  const { contracts, opportunities, clients, visits, users } = useStore();

  // --- ESTADOS ---
  const [activeTab, setActiveTab] = useState<'kpis' | 'ia'>('kpis');
  const [narrativeReport, setNarrativeReport] = useState<string>('');

  // --- CÁLCULOS ESTADÍSTICOS ---


  // 1. KPIs Generales para enviar a la IA
  const kpisData = useMemo(() => {
    const signed = contracts.filter(c => c.estadoFirma === 'Firmado');
    const totalRevenue = signed.reduce((sum, c) => sum + c.precioFinal, 0);
    const activeDeals = opportunities.filter(o => o.stageId !== 'Cerrado Ganado' && o.stageId !== 'Cerrado Perdido').length;
    
    const closedWon = opportunities.filter(o => o.stageId === 'Cerrado Ganado').length;
    const closedLost = opportunities.filter(o => o.stageId === 'Cerrado Perdido').length;
    const winRate = (closedWon + closedLost) > 0 ? (closedWon / (closedWon + closedLost)) * 100 : 0;
    const avgDealSize = signed.length > 0 ? totalRevenue / signed.length : 0;

    return { totalRevenue, activeDeals, winRate, avgDealSize };
  }, [contracts, opportunities]);

  // 2. Desempeño por Asesor
  const advisorsPerformance = useMemo(() => {
    // Filtrar usuarios asesores
    const advisors = users.filter(u => u.rol === 'Asesor Inmobiliario' || u.rol === 'Gerente Comercial');
    
    return advisors.map(adv => {
      // Oportunidades cerradas ganadas asignadas al asesor
      const advisorOpps = opportunities.filter(o => o.asesorId === adv.id);
      const wonOpps = advisorOpps.filter(o => o.stageId === 'Cerrado Ganado');
      const lostOpps = advisorOpps.filter(o => o.stageId === 'Cerrado Perdido');
      
      const totalClosed = wonOpps.length + lostOpps.length;
      const successRate = totalClosed > 0 ? (wonOpps.length / totalClosed) * 100 : 0;

      // Contratos firmados a través de sus oportunidades
      const signedContracts = contracts.filter(c => {
        const opp = opportunities.find(o => o.id === c.oportunidadId);
        return opp && opp.asesorId === adv.id && c.estadoFirma === 'Firmado';
      });

      const totalRevenueClosed = signedContracts.reduce((sum, c) => sum + c.precioFinal, 0);
      const totalCommission = signedContracts.reduce((sum, c) => sum + c.comisionCalculada, 0);

      // Visitas programadas y realizadas
      const advisorVisits = visits.filter(v => v.asesorId === adv.id);
      const completedVisits = advisorVisits.filter(v => v.estado === 'Realizada').length;

      return {
        id: adv.id,
        nombre: adv.nombre,
        wonDeals: wonOpps.length,
        revenueClosed: totalRevenueClosed,
        commission: totalCommission,
        visitsCount: completedVisits,
        successRate
      };
    });
  }, [users, opportunities, contracts, visits]);

  // 3. Conversión de Leads Funnel (porcentajes de paso de una etapa a otra)
  const funnelConversion = useMemo(() => {
    const totalLeads = clients.length;
    
    const prospectos = opportunities.filter(o => o.stageId === 'Prospecto').length;
    const contactados = opportunities.filter(o => o.stageId === 'Contactado').length;
    const visitas = opportunities.filter(o => o.stageId === 'Visita Programada').length;
    const negociaciones = opportunities.filter(o => o.stageId === 'Negociación').length;
    const contratos = opportunities.filter(o => o.stageId === 'Contrato').length;
    const ganados = opportunities.filter(o => o.stageId === 'Cerrado Ganado').length;

    return [
      { etapa: 'Total Leads', cantidad: totalLeads, conversion: 100 },
      { etapa: 'Prospectos', cantidad: prospectos, conversion: totalLeads > 0 ? Math.round((prospectos/totalLeads)*100) : 0 },
      { etapa: 'Contactados', cantidad: contactados, conversion: totalLeads > 0 ? Math.round((contactados/totalLeads)*100) : 0 },
      { etapa: 'Visita Agendada', cantidad: visitas, conversion: totalLeads > 0 ? Math.round((visitas/totalLeads)*100) : 0 },
      { etapa: 'Negociación', cantidad: negociaciones, conversion: totalLeads > 0 ? Math.round((negociaciones/totalLeads)*100) : 0 },
      { etapa: 'Contratos Draft', cantidad: contratos, conversion: totalLeads > 0 ? Math.round((contratos/totalLeads)*100) : 0 },
      { etapa: 'Cerrado Ganado', cantidad: ganados, conversion: totalLeads > 0 ? Math.round((ganados/totalLeads)*100) : 0 }
    ];
  }, [clients, opportunities]);

  // --- MANEJADORES IA ---
  const handleGenerateReport = () => {
    const text = generateNarrativeReport(kpisData);
    setNarrativeReport(text);
    toast.success('El Copiloto IA ha analizado los KPIs comerciales y redactado el informe ejecutivo.');
  };

  const handleCopyClipboard = () => {
    if (narrativeReport) {
      navigator.clipboard.writeText(narrativeReport);
      toast.success('El reporte narrativo IA ha sido copiado al portapapeles.');
    }
  };

  // --- RBAC CHECK ---
  if (!canAccessReports) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-brand-border shadow-sm max-w-xl mx-auto text-center space-y-4 my-12 text-xs">
        <ShieldAlert className="h-12 w-12 text-rose-500 mx-auto" />
        <h3 className="text-lg font-black text-slate-800">Acceso Denegado</h3>
        <p className="text-xs text-brand-muted leading-relaxed">
          Tu rol actual de usuario simulado no posee los privilegios necesarios para visualizar el módulo analítico de Reportes. Por favor, cambia tu sesión a Administrador o Gerente Comercial en la barra de controles académicos.
        </p>
      </div>
    );
  }

  return (

    <div className="space-y-6">
      {/* Encabezado */}
      <div>
        <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight">Reportes y Analítica</h2>
        <p className="text-brand-muted text-sm mt-1">
          Visualiza la conversión del embudo, evalúa el rendimiento financiero de los asesores y genera reportes ejecutivos con Inteligencia Artificial.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-brand-border pb-px text-xs">
        <button
          onClick={() => setActiveTab('kpis')}
          className={`flex items-center gap-1.5 px-5 py-3 border-b-2 font-bold transition-smooth ${
            activeTab === 'kpis'
              ? 'border-brand-coral text-brand-coral'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <BarChart3 className="h-4.5 w-4.5" />
          <span>Rendimiento y Desempeño</span>
        </button>

        <button
          onClick={() => setActiveTab('ia')}
          className={`flex items-center gap-1.5 px-5 py-3 border-b-2 font-bold transition-smooth ${
            activeTab === 'ia'
              ? 'border-brand-coral text-brand-coral'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Sparkles className="h-4.5 w-4.5" />
          <span>Reporte Narrativo IA</span>
        </button>
      </div>

      {/* CONTENIDO TABS */}
      {activeTab === 'kpis' ? (
        <div className="space-y-6">
          {/* Tabla de Rendimiento de Asesores */}
          <div className="bg-white rounded-3xl border border-brand-border shadow-sm overflow-hidden">
            <div className="p-6 border-b border-brand-border">
              <h3 className="font-extrabold text-slate-800 text-sm">Desempeño y Comisiones por Asesor</h3>
              <p className="text-[11px] text-brand-muted">Métricas acumuladas de cierres de venta, visitas y corretajes generados.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 font-bold border-b border-brand-border uppercase tracking-wider">
                    <th className="px-6 py-3 font-semibold">Asesor</th>
                    <th className="px-6 py-3 font-semibold">Cierres Ganados</th>
                    <th className="px-6 py-3 font-semibold">Ingresos Cerrados</th>
                    <th className="px-6 py-3 font-semibold">Comisión Generada</th>
                    <th className="px-6 py-3 font-semibold">Visitas Hechas</th>
                    <th className="px-6 py-3 font-semibold">Tasa Cierre</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-600">
                  {advisorsPerformance.map((adv) => (
                    <tr key={adv.id} className="hover:bg-slate-50/50 transition-smooth">
                      <td className="px-6 py-4 font-bold text-slate-800">{adv.nombre}</td>
                      <td className="px-6 py-4 font-semibold text-slate-700">{adv.wonDeals} tratos</td>
                      <td className="px-6 py-4 font-bold text-slate-800">${adv.revenueClosed.toLocaleString()}</td>
                      <td className="px-6 py-4 font-bold text-brand-success">${adv.commission.toLocaleString()}</td>
                      <td className="px-6 py-4">{adv.visitsCount} recorridos</td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-800">{adv.successRate.toFixed(1)}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Gráfico Recharts de Desempeño Financiero */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-4">
              <h4 className="font-extrabold text-slate-850 text-xs uppercase tracking-wider text-slate-450">Comisiones por Asesor (USD/COP)</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={advisorsPerformance}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="nombre" stroke="#94A3B8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v/1000}k`} />
                    <Tooltip formatter={(value) => [`$${Number(value || 0).toLocaleString()}`, 'Comisión']} />
                    <Bar dataKey="commission" fill="#FF6B57" radius={[4, 4, 0, 0]} barSize={30} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Embudo de Conversión de Leads */}
            <div className="bg-white rounded-3xl border border-brand-border shadow-sm p-6 space-y-4">
              <div className="space-y-0.5">
                <h4 className="font-extrabold text-slate-850 text-xs uppercase tracking-wider text-slate-450">Tasa de Conversión Comercial</h4>
                <p className="text-[10px] text-brand-muted">Distribución porcentual de los leads a través de las etapas del CRM.</p>
              </div>

              <div className="space-y-3">
                {funnelConversion.map((step, idx) => (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span className="text-slate-700">{step.etapa}</span>
                      <span className="text-brand-muted">{step.cantidad} leads ({step.conversion}%)</span>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-50">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          idx === 6 ? 'bg-brand-success' : idx >= 4 ? 'bg-brand-coral' : 'bg-brand-info'
                        }`}
                        style={{ width: `${step.conversion}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      ) : (
        /* TABLA DE REPORTE NARRATIVO CON IA */
        <div className="bg-white p-6 rounded-3xl border border-brand-border shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-200">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-slate-800 font-extrabold text-sm">
                <Sparkles className="h-5 w-5 text-brand-coral" />
                <span>Generador Ejecutivo Inteligente</span>
              </div>
              <p className="text-[11px] text-brand-muted leading-relaxed">
                El Copiloto de IA compila los indicadores comerciales, evalúa tendencias y redacta un informe analítico con advertencias e instrucciones de acción.
              </p>
            </div>
            
            <button
              onClick={handleGenerateReport}
              className="flex items-center gap-1.5 bg-brand-coral hover:bg-brand-coralDark text-white px-5 py-3 rounded-2xl font-bold text-xs shadow-md shadow-brand-coral/15 transition-smooth shrink-0"
            >
              <Sparkles className="h-4.5 w-4.5" />
              <span>Generar Reporte IA</span>
            </button>
          </div>

          {narrativeReport ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle className="h-3.5 w-3.5 text-brand-success" />
                  Reporte compilado con éxito
                </span>
                
                <button
                  onClick={handleCopyClipboard}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-brand-border hover:bg-slate-50 rounded-xl font-bold text-[11px] text-slate-500 hover:text-slate-800 transition-smooth"
                >
                  <Clipboard className="h-4 w-4" />
                  <span>Copiar al Portapapeles</span>
                </button>
              </div>

              {/* Contenedor del reporte renderizado en markdown simple */}
              <div className="bg-brand-light p-6 rounded-2xl border border-brand-border text-slate-700 leading-relaxed font-sans overflow-x-auto text-[11.5px] max-h-[50vh] overflow-y-auto custom-scrollbar">
                <div className="whitespace-pre-line space-y-4">
                  {narrativeReport}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 font-semibold space-y-2">
              <FileText className="h-10 w-10 mx-auto text-slate-300" />
              <p>Presiona el botón "Generar Reporte IA" para compilar el informe ejecutivo.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
