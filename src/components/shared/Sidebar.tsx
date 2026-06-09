import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Home, 
  KanbanSquare, 
  Calendar, 
  FileText, 
  BarChart3, 
  MessageSquare,
  Building
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export const Sidebar = () => {
  const { canAccessReports } = useAuth();

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Clientes', path: '/clientes', icon: Users },
    { name: 'Propiedades', path: '/propiedades', icon: Home },
    { name: 'Pipeline', path: '/pipeline', icon: KanbanSquare },
    { name: 'Visitas', path: '/visitas', icon: Calendar },
    { name: 'Contratos', path: '/contratos', icon: FileText },
  ];

  // RBAC: Solo Admin o Gerente acceden al menú de Reportes
  if (canAccessReports) {
    menuItems.push({ name: 'Reportes', path: '/reportes', icon: BarChart3 });
  }

  // Chatbot está disponible para todos
  menuItems.push({ name: 'InmoBot AI', path: '/chatbot', icon: MessageSquare });

  return (
    <aside className="w-64 bg-brand-dark text-white flex flex-col min-h-screen border-r border-slate-800">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3 border-b border-slate-800">
        <Building className="h-8 w-8 text-brand-coral" />
        <div>
          <h1 className="text-lg font-bold tracking-tight">InmoSmart</h1>
          <span className="text-xs text-brand-muted font-medium">CRM Inteligente</span>
        </div>
      </div>

      {/* Navegación */}
      <nav className="flex-1 px-4 py-6 space-y-1">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `
              flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200
              ${isActive 
                ? 'bg-brand-coral text-white shadow-md shadow-brand-coral/20' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
            `}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-800 text-center">
        <p className="text-xs text-slate-500 font-medium">© 2026 InmoSmart SaaS</p>
        <span className="text-[10px] text-brand-coral/80 font-bold tracking-wider uppercase block mt-1">
          Modo Demostración
        </span>
      </div>
    </aside>
  );
};
