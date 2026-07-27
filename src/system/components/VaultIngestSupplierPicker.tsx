import React, { useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Search, Users } from 'lucide-react';
import { api } from '@cms/services/api';

export const VAULT_INGEST_SUPPLIER_IDS_KEY = 'supplierPricingVaultSupplierIds';

interface SupplierOption {
  id: string;
  name: string;
  category?: string | null;
}

interface VaultIngestSupplierPickerProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function readVaultIngestSupplierIds(): string[] {
  try {
    const raw = localStorage.getItem(VAULT_INGEST_SUPPLIER_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string' && id) : [];
  } catch {
    return [];
  }
}

export function writeVaultIngestSupplierIds(ids: string[]) {
  localStorage.setItem(VAULT_INGEST_SUPPLIER_IDS_KEY, JSON.stringify(ids));
}

export const VaultIngestSupplierPicker: React.FC<VaultIngestSupplierPickerProps> = ({
  selectedIds,
  onChange,
}) => {
  const [allSuppliers, setAllSuppliers] = useState<SupplierOption[]>([]);
  const [draft, setDraft] = useState<string[]>(selectedIds);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(selectedIds);
  }, [selectedIds]);

  useEffect(() => {
    setLoading(true);
    api
      .getSuppliers()
      .then(setAllSuppliers)
      .catch((e: any) => setError(e?.message || 'Errore caricamento fornitori'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allSuppliers;
    return allSuppliers.filter(
      (s) => s.name.toLowerCase().includes(q) || (s.category || '').toLowerCase().includes(q),
    );
  }, [allSuppliers, search]);

  const dirty = useMemo(() => {
    if (draft.length !== selectedIds.length) return true;
    const a = [...draft].sort();
    const b = [...selectedIds].sort();
    return a.some((id, i) => id !== b[i]);
  }, [draft, selectedIds]);

  const toggle = (id: string) => {
    setDraft((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.updateSupplierPricingSuppliers(draft);
      writeVaultIngestSupplierIds([]);
      onChange(draft);
    } catch (e: any) {
      setError(e?.message || 'Errore salvataggio fornitori');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 px-1">
        <Users className="w-4 h-4 text-emerald-600" />
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
          Fornitori vault
        </p>
      </div>
      <p className="text-[11px] text-slate-500 px-1 leading-snug">
        Salvato per tutta l&apos;organizzazione: vale per listino prodotti e import da documenti.
      </p>

      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
        <input
          type="text"
          placeholder="Cerca…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500 py-6 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" />
          Caricamento…
        </div>
      ) : (
        <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
          {filtered.map((s) => {
            const checked = draft.includes(s.id);
            return (
              <label
                key={s.id}
                className={`flex items-center gap-2.5 px-2.5 py-2 cursor-pointer hover:bg-slate-50 ${checked ? 'bg-emerald-50/70' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={saving}
                  onChange={() => toggle(s.id)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-900 truncate">{s.name}</div>
                  {s.category && <div className="text-[10px] text-slate-500">{s.category}</div>}
                </div>
              </label>
            );
          })}
          {!filtered.length && (
            <p className="text-sm text-slate-500 text-center py-6">Nessun fornitore trovato</p>
          )}
        </div>
      )}

      <button
        type="button"
        disabled={saving || !dirty}
        onClick={save}
        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium disabled:opacity-40"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
        {saving ? 'Salvataggio…' : `Salva (${draft.length} selezionati)`}
      </button>
    </div>
  );
};
