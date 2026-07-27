import React from 'react';
import { AlertTriangle } from 'lucide-react';

export interface MapEditorConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface MapEditorConfirmDialogProps extends MapEditorConfirmOptions {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const MapEditorConfirmDialog: React.FC<MapEditorConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Conferma',
  cancelLabel = 'Annulla',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/45">
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="map-confirm-title"
      >
        <div className="flex items-start gap-3">
          {danger && (
            <div className="shrink-0 w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-600">
              <AlertTriangle size={20} />
            </div>
          )}
          <div className="min-w-0">
            <h3 id="map-confirm-title" className="font-black text-slate-900">{title}</h3>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed whitespace-pre-line">{message}</p>
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold text-white ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
