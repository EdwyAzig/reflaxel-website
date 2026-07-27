import React from 'react';
import { CheckCircle2, X } from 'lucide-react';

export type DocumentToastType = 'success' | 'error' | 'info';

export interface DocumentToastItem {
  id: string;
  type: DocumentToastType;
  message: string;
}

interface DocumentToastProps {
  toasts: DocumentToastItem[];
  onDismiss: (id: string) => void;
}

const STYLES: Record<DocumentToastType, string> = {
  success: 'bg-emerald-600 text-white',
  error: 'bg-red-600 text-white',
  info: 'bg-slate-800 text-white',
};

export const DocumentToast: React.FC<DocumentToastProps> = ({ toasts, onDismiss }) => {
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${STYLES[toast.type]}`}
        >
          {toast.type === 'success' && <CheckCircle2 size={18} className="shrink-0 mt-0.5" />}
          <p className="flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="shrink-0 opacity-80 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};

export function createToast(message: string, type: DocumentToastType = 'info'): DocumentToastItem {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type, message };
}
