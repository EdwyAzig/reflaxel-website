import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface MapEditorKeyboardHelpProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ['V'], label: 'Seleziona' },
  { keys: ['H'], label: 'Pan' },
  { keys: ['Z'], label: 'Disegna area' },
  { keys: ['R'], label: 'Generatore rack' },
  { keys: ['C'], label: 'Corsia' },
  { keys: ['M'], label: 'Misura' },
  { keys: ['L'], label: 'Etichetta' },
  { keys: ['S'], label: 'Toggle snap griglia' },
  { keys: ['Esc'], label: 'Annulla strumento / calibrazione' },
  { keys: ['Del'], label: 'Elimina / rimuovi selezione' },
  { keys: ['Ctrl', 'Z'], label: 'Annulla' },
  { keys: ['Ctrl', 'Y'], label: 'Ripeti' },
  { keys: ['Ctrl', 'D'], label: 'Duplica' },
  { keys: ['Ctrl', 'C'], label: 'Copia geometria' },
  { keys: ['Ctrl', 'V'], label: 'Incolla geometria' },
  { keys: ['?'], label: 'Questa guida' },
];

export const MapEditorKeyboardHelp: React.FC<MapEditorKeyboardHelpProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4 bg-black/40">
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="font-black flex items-center gap-2 text-slate-900">
            <Keyboard size={18} className="text-indigo-600" /> Scorciatoie tastiera
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X size={18} />
          </button>
        </div>
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[60vh] overflow-y-auto">
          {SHORTCUTS.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-slate-50">
              <span className="text-sm text-slate-700">{row.label}</span>
              <span className="flex items-center gap-1 shrink-0">
                {row.keys.map((k) => (
                  <kbd key={k} className="px-1.5 py-0.5 rounded border border-slate-200 bg-white text-[10px] font-bold text-slate-600">
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
