import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastMessage[];
  addToast: (type: ToastType, message: string, title?: string, duration?: number) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((type: ToastType, message: string, title?: string, duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = { id, type, message, title, duration };
    
    setToasts((prev) => [...prev, newToast]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      {/* Contenedor de Toasts Flotantes */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast debe ser utilizado dentro de un ToastProvider');
  }
  return {
    success: (msg: string, title?: string) => context.addToast('success', msg, title),
    error: (msg: string, title?: string) => context.addToast('error', msg, title),
    warning: (msg: string, title?: string) => context.addToast('warning', msg, title),
    info: (msg: string, title?: string) => context.addToast('info', msg, title),
    toasts: context.toasts,
    removeToast: context.removeToast
  };
};

// Componente Item del Toast individual
const ToastItem: React.FC<{ toast: ToastMessage; onClose: (id: string) => void }> = ({ toast, onClose }) => {
  const { id, type, title, message } = toast;

  const icons = {
    success: <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />,
    error: <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />,
    warning: <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />,
    info: <Info className="h-5 w-5 text-blue-500 shrink-0" />
  };

  const backgrounds = {
    success: 'bg-emerald-50 border-emerald-100 shadow-emerald-100/20',
    error: 'bg-rose-50 border-rose-100 shadow-rose-100/20',
    warning: 'bg-amber-50 border-amber-100 shadow-amber-100/20',
    info: 'bg-blue-50 border-blue-100 shadow-blue-100/20'
  };

  const textColors = {
    success: 'text-emerald-800',
    error: 'text-rose-800',
    warning: 'text-amber-800',
    info: 'text-blue-800'
  };

  return (
    <div
      className={`pointer-events-auto flex gap-3 p-4 rounded-2xl border shadow-lg transition-all duration-300 transform translate-y-0 animate-slide-in-right ${backgrounds[type]}`}
      role="alert"
    >
      {icons[type]}
      <div className="flex-1">
        {title && <h4 className={`text-sm font-bold leading-tight mb-0.5 ${textColors[type]}`}>{title}</h4>}
        <p className="text-xs font-medium text-slate-600 leading-relaxed">{message}</p>
      </div>
      <button
        onClick={() => onClose(id)}
        className="text-slate-400 hover:text-slate-600 p-0.5 rounded-lg hover:bg-black/5 self-start transition-smooth"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
