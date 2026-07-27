import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  onClose: (id: string) => void;
}

const TYPE_CONFIG = {
  success: {
    icon: CheckCircle2,
    bar: '#22c55e',
    iconColor: '#16a34a',
    bg: '#f0fdf4',
    border: '#bbf7d0',
    title: '#15803d',
    msg: '#166534',
  },
  error: {
    icon: AlertCircle,
    bar: '#ef4444',
    iconColor: '#dc2626',
    bg: '#fef2f2',
    border: '#fecaca',
    title: '#b91c1c',
    msg: '#991b1b',
  },
  info: {
    icon: Info,
    bar: '#3b82f6',
    iconColor: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    title: '#1d4ed8',
    msg: '#1e40af',
  },
  warning: {
    icon: AlertTriangle,
    bar: '#f59e0b',
    iconColor: '#d97706',
    bg: '#fffbeb',
    border: '#fde68a',
    title: '#b45309',
    msg: '#92400e',
  },
} as const;

export const Toast: React.FC<ToastProps> = ({ id, type, title, message, duration = 5000, onClose }) => {
  useEffect(() => {
    if (duration) {
      const timer = setTimeout(() => onClose(id), duration);
      return () => clearTimeout(timer);
    }
  }, [id, duration, onClose]);

  const cfg = TYPE_CONFIG[type];
  const IconComponent = cfg.icon;

  return (
    <div
      className="animate-slide-in relative overflow-hidden flex items-start gap-3 p-4 pr-10 rounded-2xl max-w-sm w-full"
      style={{
        background: cfg.bg,
        border: `1px solid ${cfg.border}`,
        boxShadow: '0 8px 30px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)',
      }}
    >
      {/* Color accent bar */}
      <span
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl"
        style={{ background: cfg.bar }}
      />

      <IconComponent size={20} style={{ color: cfg.iconColor, flexShrink: 0, marginTop: 1 }} />

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm leading-tight" style={{ color: cfg.title }}>{title}</p>
        {message && (
          <p className="text-xs mt-0.5 opacity-80" style={{ color: cfg.msg }}>{message}</p>
        )}
      </div>

      <button
        onClick={() => onClose(id)}
        className="absolute top-3 right-3 rounded-lg p-1 transition-colors hover:bg-black/10"
        style={{ color: cfg.iconColor }}
        aria-label="Chiudi"
      >
        <X size={14} />
      </button>
    </div>
  );
};

interface ToastContainerProps {
  toasts: Array<{ id: string; type: ToastType; title: string; message?: string; duration?: number }>;
  onClose: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onClose }) => {
  return (
    <div className="fixed bottom-5 right-5 flex flex-col gap-2.5 z-50 pointer-events-none">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast {...toast} onClose={onClose} />
        </div>
      ))}
    </div>
  );
};
