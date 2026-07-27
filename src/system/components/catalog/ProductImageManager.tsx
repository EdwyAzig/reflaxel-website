import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Star, Trash2 } from 'lucide-react';
import type { CatalogProductImage } from '../../types/catalog';
import { api } from '../../services/api';
import { CatalogFileUpload } from './CatalogFileUpload';

interface Props {
  productId: string;
  images: CatalogProductImage[];
  onChange: (images: CatalogProductImage[]) => void;
  compact?: boolean;
}

function normalizeImages(images: CatalogProductImage[]): CatalogProductImage[] {
  return images.map((img, i) => ({
    ...img,
    sortOrder: i,
    isPrimary: img.isPrimary ?? i === 0,
  }));
}

export function ProductImageManager({ productId, images, onChange, compact = false }: Props) {
  const [saving, setSaving] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const rows = normalizeImages(images);

  const persist = async (next: CatalogProductImage[]) => {
    setSaving(true);
    setError(null);
    try {
      const normalized = normalizeImages(next);
      const saved = await api.updateCatalogProductImages(productId, normalized);
      onChange(saved.images || normalized);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore salvataggio immagini');
    } finally {
      setSaving(false);
    }
  };

  const addUrl = async () => {
    const url = urlInput.trim();
    if (!url) return;
    const next = [...rows, { url, caption: null, isPrimary: rows.length === 0 }];
    setUrlInput('');
    await persist(next);
  };

  const removeAt = async (index: number) => {
    const next = rows.filter((_, i) => i !== index);
    if (next.length && !next.some((img) => img.isPrimary)) {
      next[0] = { ...next[0], isPrimary: true };
    }
    await persist(next);
  };

  const setPrimary = async (index: number) => {
    const next = rows.map((img, i) => ({ ...img, isPrimary: i === index }));
    await persist(next);
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    await persist(next);
  };

  const updateCaption = async (index: number, caption: string) => {
    const next = rows.map((img, i) => (i === index ? { ...img, caption } : img));
    onChange(next);
  };

  const saveCaption = async (index: number, caption: string) => {
    const next = rows.map((img, i) => (i === index ? { ...img, caption } : img));
    await persist(next);
  };

  const handleUpload = async (url: string) => {
    const next = [...rows, { url, caption: null, isPrimary: rows.length === 0 }];
    await persist(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
          Galleria immagini {rows.length > 0 && `(${rows.length})`}
        </label>
        {saving && <Loader2 size={14} className="animate-spin text-slate-400" />}
      </div>

      {rows.length > 0 && (
        <div className={`space-y-2 ${compact ? 'max-h-48 overflow-y-auto' : ''}`}>
          {rows.map((img, index) => (
            <div key={img.id || `${img.url}-${index}`} className="flex items-center gap-2 p-2 border border-slate-200 rounded-xl bg-white">
              <img src={img.url} alt="" className="w-14 h-14 object-cover rounded-lg bg-slate-100 shrink-0" />
              <div className="flex-1 min-w-0 space-y-1">
                <input
                  type="text"
                  className="w-full text-xs border-b border-slate-100 focus:border-slate-400 bg-transparent"
                  placeholder="Didascalia (opzionale)"
                  value={img.caption || ''}
                  onChange={(e) => updateCaption(index, e.target.value)}
                  onBlur={(e) => saveCaption(index, e.target.value)}
                />
                {img.isPrimary && (
                  <span className="text-[10px] font-bold uppercase text-amber-700">Principale</span>
                )}
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <button type="button" onClick={() => setPrimary(index)} className="p-1 text-slate-400 hover:text-amber-600" title="Imposta principale">
                  <Star size={14} fill={img.isPrimary ? 'currentColor' : 'none'} />
                </button>
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30">
                  <ArrowUp size={14} />
                </button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === rows.length - 1} className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30">
                  <ArrowDown size={14} />
                </button>
                <button type="button" onClick={() => removeAt(index)} className="p-1 text-slate-400 hover:text-red-600">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CatalogFileUpload
        label={compact ? 'Aggiungi immagine' : 'Carica nuova immagine'}
        value=""
        onChange={handleUpload}
        kind="image"
      />

      <div className="flex gap-2">
        <input
          type="text"
          className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm"
          placeholder="URL immagine..."
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addUrl()}
        />
        <button
          type="button"
          onClick={addUrl}
          disabled={!urlInput.trim() || saving}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm disabled:opacity-50"
        >
          Aggiungi
        </button>
      </div>

      {compact && (
        <p className="text-xs text-slate-400">Per gestione completa della galleria apri Gestione catalogo.</p>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
