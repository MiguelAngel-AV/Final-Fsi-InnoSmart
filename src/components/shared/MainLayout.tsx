import React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <div className="flex bg-brand-light min-h-screen text-slate-700">
      {/* Sidebar Lateral */}
      <Sidebar />

      {/* Contenedor Principal (Header + Contenido) */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header Superior */}
        <Header />

        {/* Zona de Trabajo Scrollable */}
        <main className="flex-1 overflow-y-auto px-8 py-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
