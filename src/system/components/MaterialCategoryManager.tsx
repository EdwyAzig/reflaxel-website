import React, { useState } from 'react';
import { Layers, Plus, Trash2, X, Check } from 'lucide-react';
import { MaterialCategory } from '@cms/types';

interface MaterialCategoryManagerProps {
  categories: MaterialCategory[];
  onCreate: (payload: { label: string; shortLabel?: string; usesSqm?: boolean }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

export const MaterialCategoryManager: React.FC<MaterialCategoryManagerProps> = ({
  categories,
  onCreate,
  onDelete,
  onClose,
}) => {
  const [label, setLabel] = useState('');
  const [shortLabel, setShortLabel] = useState('');
  const [usesSqm, setUsesSqm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!label.trim()) return;
    setBusy(true);
    try {
      await onCreate({
        label: label.trim(),
        shortLabel: shortLabel.trim() || undefined,
        usesSqm,
      });
      setLabel('');
      setShortLabel('');
      setUsesSqm(false);
    } catch (e: any) {
      alert(e?.message || 'Errore creazione categoria');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat: MaterialCategory) => {
    if (!confirm(`Eliminare la categoria "${cat.label}"?`)) return;
    setDeletingId(cat.id);
    try {
      await onDelete(cat.id);
    } catch (e: any) {
      alert(e?.message || 'Impossibile eliminare la categoria');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden ring-1 ring-slate-900/5">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers size={20} className="text-teal-600" />
            <h3 className="font-bold text-slate-800">Categorie Materiali</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
          <p className="text-sm text-slate-500">
            Gestisci le categorie usate nei DDT e in magazzino (gres, sanitari, colle, ecc.).
          </p>

          <ul className="space-y-2">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-100 bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-800">{cat.label}</div>
                  <div className="text-xs text-slate-500">
                    {cat.slug}
                    {cat.shortLabel ? ` · ${cat.shortLabel}` : ''}
                    {cat.usesSqm ? ' · calcolo mq' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  disabled={deletingId === cat.id}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-50 shrink-0"
                  title="Elimina categoria"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Nuova categoria</h4>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Es. Sanitari, Colle, Rubinetteria..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-sm outline-none focus:ring-2 focus:ring-teal-500"
            />
            <input
              type="text"
              value={shortLabel}
              onChange={(e) => setShortLabel(e.target.value)}
              placeholder="Etichetta breve (opz.)"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-sm outline-none focus:ring-2 focus:ring-teal-500"
            />
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={usesSqm}
                onChange={(e) => setUsesSqm(e.target.checked)}
                className="rounded border-slate-300"
              />
              Usa calcolo metri quadrati (come il gres)
            </label>
            <button
              type="button"
              onClick={handleCreate}
              disabled={busy || !label.trim()}
              className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold py-2.5 rounded-lg text-sm"
            >
              <Plus size={16} /> Aggiungi categoria
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-bold rounded-lg"
          >
            <Check size={16} /> Fatto
          </button>
        </div>
      </div>
    </div>
  );
};
