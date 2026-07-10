import React, { createContext, useState, useContext, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const VARIANTS = {
  success: { icon: CheckCircle2, ring: 'border-emerald-500/40', accent: 'text-emerald-400' },
  error: { icon: AlertCircle, ring: 'border-red-500/40', accent: 'text-red-400' },
  info: { icon: Info, ring: 'border-indigo-500/40', accent: 'text-indigo-400' }
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message, variant = 'info', duration = 3500) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      setToasts((prev) => [...prev, { id, message, variant }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  const value = {
    toast,
    success: (m, d) => toast(m, 'success', d),
    error: (m, d) => toast(m, 'error', d),
    info: (m, d) => toast(m, 'info', d)
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 w-[calc(100vw-3rem)] max-w-sm">
        {toasts.map((t) => {
          const V = VARIANTS[t.variant] || VARIANTS.info;
          const Icon = V.icon;
          return (
            <div
              key={t.id}
              className={`glass-panel ${V.ring} rounded-xl px-4 py-3 flex items-start gap-3 shadow-2xl animate-[slideIn_0.2s_ease-out]`}
            >
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${V.accent}`} />
              <span className="text-sm text-gray-100 flex-1">{t.message}</span>
              <button onClick={() => dismiss(t.id)} className="text-gray-500 hover:text-gray-300 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
};
