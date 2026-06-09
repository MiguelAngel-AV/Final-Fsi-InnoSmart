import { useAuth } from '../../hooks/useAuth';
import { Bell, Search, RefreshCw } from 'lucide-react';
import { useStore } from '../../hooks/useStore';

export const Header = () => {
  const { user, users, setCurrentUser } = useAuth();
  const resetAllData = useStore((state) => state.resetAllData);

  // Badge de color según el rol para fines visuales premium
  const getRoleBadgeClass = (rol: string) => {
    switch (rol) {
      case 'Administrador':
        return 'bg-red-50 text-red-600 border border-red-200';
      case 'Gerente Comercial':
        return 'bg-amber-50 text-amber-600 border border-amber-200';
      default:
        return 'bg-blue-50 text-blue-600 border border-blue-200';
    }
  };

  return (
    <header className="h-20 bg-white border-b border-brand-border px-8 flex items-center justify-between sticky top-0 z-40">
      {/* Buscador Rápido (Simulado) */}
      <div className="relative w-80">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-slate-400" />
        </span>
        <input
          type="text"
          placeholder="Buscar clientes, propiedades o contratos..."
          className="w-full pl-10 pr-4 py-2 bg-brand-light text-sm border border-brand-border rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-coral/20 focus:border-brand-coral transition-smooth text-slate-700"
        />
      </div>

      {/* Panel de Controles Académicos / Usuario */}
      <div className="flex items-center gap-6">
        {/* Reset Comercial (Simulador) */}
        <button
          onClick={resetAllData}
          title="Restablecer Datos Mock Originales"
          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-500 hover:text-brand-coral hover:bg-slate-50 rounded-xl transition-smooth"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Restablecer</span>
        </button>

        {/* Notificaciones (Simulado) */}
        <button className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-smooth">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-brand-coral rounded-full border-2 border-white"></span>
        </button>

        <div className="h-6 w-px bg-brand-border"></div>

        {/* Simulación de Sesión y RBAC Selector */}
        <div className="flex items-center gap-4">
          {/* Selector de Usuario Académico */}
          <div className="flex flex-col text-right">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Simular Sesión</span>
            <select
              value={user.id}
              onChange={(e) => setCurrentUser(e.target.value)}
              className="mt-0.5 text-sm font-semibold bg-transparent border-none text-slate-700 hover:text-slate-900 focus:outline-none cursor-pointer"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre} ({u.rol.split(' ')[0]})
                </option>
              ))}
            </select>
          </div>

          {/* Información Visual del Rol */}
          <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100">
            <div className="h-9 w-9 bg-brand-coral rounded-full flex items-center justify-center text-white font-bold text-sm select-none shadow-sm shadow-brand-coral/20">
              {user.nombre.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-800 leading-tight">{user.nombre}</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 mt-0.5 rounded-full uppercase leading-tight w-fit ${getRoleBadgeClass(user.rol)}`}>
                {user.rol}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
