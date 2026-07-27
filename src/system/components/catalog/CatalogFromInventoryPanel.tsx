import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Package, Search, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import type { CatalogProduct } from '../../types/catalog';

interface Props {
  onPublished: (product: CatalogProduct) => void;
}

type StockFilter = '' | 'inStock';

export function CatalogFromInventoryPanel({ onPublished }: Props) {
  const [rows, setRows] = useState<Array<{
    id: string;
    code: string;
    description: string;
    format?: string;
    category?: string;
    boxesInStock: number;
    totalSqm?: number;
    imageUrl?: string | null;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getUnlinkedInventoryForCatalog(search.trim() || undefined);
      setRows(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore caricamento magazzino');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = window.setTimeout(load, search ? 300 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.category?.trim()) set.add(r.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'it'));
  }, [rows]);

  const filteredRows = useMemo(() => rows.filter((r) => {
    if (categoryFilter && r.category !== categoryFilter) return false;
    if (stockFilter === 'inStock' && r.boxesInStock <= 0) return false;
    return true;
  }), [rows, categoryFilter, stockFilter]);

  const activeFilters = (categoryFilter ? 1 : 0) + (stockFilter ? 1 : 0);

  const publish = async (inventoryProductId: string) => {
    setBusyId(inventoryProductId);
    setError(null);
    try {
      const created = await api.createCatalogFromInventory(inventoryProductId);
      setRows((prev) => prev.filter((r) => r.id !== inventoryProductId));
      onPublished(created);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore pubblicazione');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/60 p-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Package size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-emerald-950">Parti dal magazzino</h3>
            <p className="text-sm text-emerald-800/80 mt-1 leading-relaxed">
              I prodotti del catalogo vetrina nascono dagli articoli che hai già in{' '}
              <strong>Inventario</strong> (DDT, carichi, codici). Scegli un articolo qui sotto e clicca{' '}
              <strong>Pubblica in vetrina</strong> — poi aggiungi foto e scheda tecnica.
            </p>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          className="w-full pl-9 pr-3 py-2.5 border border-stone-200 rounded-xl text-sm bg-white"
          placeholder="Cerca codice o descrizione magazzino..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          onClick={() => setStockFilter(stockFilter === 'inStock' ? '' : 'inStock')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
            stockFilter === 'inStock' ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white border-stone-200 text-stone-600'
          }`}
        >
          Solo con stock
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(categoryFilter === cat ? '' : cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
              categoryFilter === cat ? 'bg-stone-900 text-white border-stone-900' : 'bg-white border-stone-200 text-stone-600'
            }`}
          >
            {cat}
          </button>
        ))}
        {activeFilters > 0 && (
          <button
            type="button"
            onClick={() => { setCategoryFilter(''); setStockFilter(''); }}
            className="text-xs text-stone-500 hover:text-stone-800 underline"
          >
            Azzera filtri
          </button>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-2">{error}</p>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-stone-300" />
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="text-center py-16 px-6 rounded-2xl border border-dashed border-stone-300 bg-white">
          <Package className="mx-auto text-stone-300 mb-4" size={40} />
          <p className="font-medium text-stone-700">Nessun articolo da pubblicare</p>
          <p className="text-sm text-stone-500 mt-2 max-w-md mx-auto leading-relaxed">
            {search || activeFilters
              ? 'Nessun risultato per ricerca o filtri attivi.'
              : 'Tutti gli articoli a magazzino sono già in vetrina, oppure l\'inventario è vuoto. Carica prima i prodotti da Inventario → DDT.'}
          </p>
          {activeFilters > 0 && (
            <button
              type="button"
              onClick={() => { setCategoryFilter(''); setStockFilter(''); }}
              className="mt-3 text-sm text-emerald-700 font-medium hover:underline"
            >
              Azzera filtri
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredRows.map((row) => (
            <div
              key={row.id}
              className="flex gap-3 p-4 bg-white border border-stone-200 rounded-2xl shadow-sm"
            >
              <div className="w-16 h-16 rounded-xl bg-stone-100 overflow-hidden shrink-0">
                {row.imageUrl ? (
                  <img src={row.imageUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stone-300 text-xs font-mono px-1 text-center">
                    {row.code}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-col">
                <div className="font-mono text-xs text-stone-500">{row.code}</div>
                <div className="text-sm font-medium text-stone-900 line-clamp-2">{row.description}</div>
                <div className="text-xs text-stone-400 mt-1">
                  {row.format && `${row.format} · `}
                  {row.boxesInStock > 0 ? `${row.boxesInStock} colli` : 'Senza stock'}
                  {row.category && ` · ${row.category}`}
                </div>
                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => publish(row.id)}
                  className="mt-auto pt-3 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                >
                  {busyId === row.id ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  Pubblica in vetrina
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
