import React, { useEffect, useState } from 'react';
import { Link2, Loader2, Package, Search, Unlink } from 'lucide-react';
import type { CatalogProduct } from '../../types/catalog';
import { api } from '../../services/api';

interface Props {
  catalogProduct: CatalogProduct;
  onLinked: (product: CatalogProduct) => void;
  compact?: boolean;
}

export function InventoryLinkPanel({ catalogProduct, onLinked, compact = false }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{
    id: string;
    code: string;
    description: string;
    boxesInStock: number;
    totalSqm?: number;
  }>>([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = window.setTimeout(async () => {
      setSearching(true);
      try {
        const rows = await api.searchInventoryProducts(query.trim());
        setResults(rows);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [query]);

  const link = async (inventoryProductId: string) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await api.linkCatalogToInventory(catalogProduct.id, inventoryProductId);
      onLinked(updated);
      setQuery('');
      setResults([]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore collegamento');
    } finally {
      setBusy(false);
    }
  };

  const unlink = async () => {
    setBusy(true);
    setError(null);
    try {
      const updated = await api.linkCatalogToInventory(catalogProduct.id, null);
      onLinked(updated);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore scollegamento');
    } finally {
      setBusy(false);
    }
  };

  const createInventory = async () => {
    setBusy(true);
    setError(null);
    try {
      const updated = await api.createInventoryFromCatalog(catalogProduct.id);
      onLinked(updated);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore creazione inventario');
    } finally {
      setBusy(false);
    }
  };

  const linked = catalogProduct.inventoryProduct;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
        <Package size={16} />
        Collegamento inventario
      </h3>

      {linked ? (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
          <div className="text-sm">
            Collegato a <strong className="font-mono">{linked.code}</strong>
          </div>
          <div className="text-sm text-emerald-800">
            {linked.boxesInStock} colli in magazzino
          </div>
          {!compact && linked.description && (
            <div className="text-xs text-emerald-700">{linked.description}</div>
          )}
          <button
            type="button"
            onClick={unlink}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border border-emerald-300 rounded-lg hover:bg-emerald-100 disabled:opacity-50"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Unlink size={14} />}
            Scollega
          </button>
        </div>
      ) : (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
          Non collegato a inventario
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={createInventory}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
          Crea in inventario
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm"
          placeholder="Cerca prodotto inventario (codice o descrizione)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {searching && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />
        )}
      </div>

      {results.length > 0 && (
        <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
          {results.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => link(row.id)}
              disabled={busy}
              className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm disabled:opacity-50"
            >
              <span className="font-mono font-medium">{row.code}</span>
              <span className="text-slate-500 ml-2">{row.description}</span>
              <span className="text-xs text-emerald-700 ml-2">{row.boxesInStock} colli</span>
            </button>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
