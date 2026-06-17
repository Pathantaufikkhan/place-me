'use client';

import { useState, useCallback, createContext, useContext, ReactNode } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Types ──
type ToastType = 'success' | 'error' | 'info';
interface Toast { id: string; message: string; type: ToastType; }
interface ToastCtx { toast: (msg: string, type?: ToastType) => void; }

const ToastContext = createContext<ToastCtx>({ toast: () => {} });

// ── Toast Provider ──
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const dismiss = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast container */}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => {
          const colors = {
            success: 'bg-emerald-500',
            error:   'bg-red-500',
            info:    'bg-primary',
          };
          const icons = {
            success: CheckCircle2,
            error:   AlertCircle,
            info:    Info,
          };
          const Icon = icons[t.type];
          return (
            <div key={t.id}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl text-white text-sm font-medium shadow-xl pointer-events-auto animate-fade-in',
                colors[t.type]
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{t.message}</span>
              <button onClick={() => dismiss(t.id)} className="opacity-70 hover:opacity-100 transition-opacity">
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// ── Toaster (renders nothing; provider is in layout) ──
export function Toaster() {
  return null;
}

// ── Hook ──
export function useToast() {
  return useContext(ToastContext);
}
