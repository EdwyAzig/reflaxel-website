import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Layers,
  Loader2,
  Minus,
  Package,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { Product, ProductSetInput } from '../../types';
import { api } from '../../services/api';
import { MaterialCategorySelect } from '../MaterialCategorySelect';
import { getCategoryLabel } from '../../utils/materialCategories';
import { useMaterialCategories } from '../../hooks/useMaterialCategories';
import {
  computeDraftSetAvailability,
  formatEuro,
  inferSupplierFromItems,
  suggestSetCode,
  sumComponentPrices,
} from '../../utils/productSet';

interface Props {
  products: Product[];
  defaultCategory: string;
  editingSet?: Product | null;
  /** Articoli da precompilare nel nuovo set */
  seedProductIds?: string[];
  onClose: () => void;
  onSaved: (product: Product) => void;
}

type DraftItem = {
  componentProductId: string;
  quantity: number;
  component?: Product;
};

type StockFilter = 'all' | 'inStock';

const QUICK_STARTS = [
  { id: 'sanitari', label: 'Set sanitari', category: 'SANITARI', placeholder: 'Set sanitari' },
  { id: 'bagno', label: 'Set bagno', category: 'MOBILE', placeholder: 'Set bagno completo' },
  { id: 'rubinetteria', label: 'Set rubinetteria', category: 'SANITARI', placeholder: 'Set rubinetteria' },
] as const;

export function ProductSetModal({
  products,
  defaultCategory,
  editingSet,
  seedProductIds,
  onClose,
  onSaved,
}: Props) {
  const { categories: materialCategories } = useMaterialCategories();
  const searchRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(editingSet?.description || '');
  const [code, setCode] = useState(editingSet?.code || '');
  const [codeTouched, setCodeTouched] = useState(Boolean(editingSet?.code));
  const [category, setCategory] = useState(editingSet?.category || defaultCategory);
  const [supplier, setSupplier] = useState(editingSet?.supplier || '');
  const [supplierTouched, setSupplierTouched] = useState(Boolean(editingSet?.supplier));
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [items, setItems] = useState<DraftItem[]>([]);
  const [useManualPrice, setUseManualPrice] = useState(false);
  const [manualPriceGross, setManualPriceGross] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  const existingCodes = useMemo(
    () => products.filter((p) => p.id !== editingSet?.id).map((p) => p.code),
    [products, editingSet?.id],
  );

  const componentProducts = useMemo(
    () => products.filter((p) => p.unitType !== 'SET'),
    [products],
  );

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  useEffect(() => {
    if (editingSet) {
      setItems(
        (editingSet.setComponents || []).map((row) => ({
          componentProductId: row.componentProductId,
          quantity: row.quantity,
          component: row.component as Product | undefined,
        })),
      );
      if (editingSet.priceGross > 0) {
        setUseManualPrice(true);
        setManualPriceGross(String(editingSet.priceGross));
      }
      return;
    }

    if (seedProductIds?.length) {
      const seeded = seedProductIds
        .map((id) => componentProducts.find((p) => p.id === id))
        .filter(Boolean) as Product[];
      if (seeded.length) {
        setItems(seeded.map((p) => ({ componentProductId: p.id, quantity: 1, component: p })));
        const inferred = inferSupplierFromItems(
          seeded.map((p) => ({ componentProductId: p.id })),
          componentProducts,
        );
        if (inferred && !supplierTouched) setSupplier(inferred);
        const cat = seeded[0]?.category;
        if (cat) setCategory(cat);
        if (!name.trim() && seeded.length === 1) {
          const hint = seeded[0].description.split(/[,\-–]/)[0]?.trim().slice(0, 48);
          if (hint) setName(`Set ${hint}`);
        }
      }
    }
  }, [editingSet, seedProductIds, componentProducts, supplierTouched]);

  useEffect(() => {
    if (codeTouched || editingSet) return;
    if (name.trim()) setCode(suggestSetCode(name, existingCodes));
  }, [name, codeTouched, editingSet, existingCodes]);

  useEffect(() => {
    if (supplierTouched || editingSet) return;
    const inferred = inferSupplierFromItems(items, componentProducts);
    if (inferred) setSupplier(inferred);
  }, [items, componentProducts, supplierTouched, editingSet]);

  const selectableProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return componentProducts
      .filter((p) => !items.some((i) => i.componentProductId === p.id))
      .filter((p) => !categoryFilter || p.category === categoryFilter)
      .filter((p) => stockFilter !== 'inStock' || p.boxesInStock > 0)
      .filter((p) => {
        if (!q) return true;
        return (
          p.code.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.supplier || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.boxesInStock > 0 && b.boxesInStock <= 0) return -1;
        if (b.boxesInStock > 0 && a.boxesInStock <= 0) return 1;
        return a.description.localeCompare(b.description, 'it');
      });
  }, [componentProducts, search, items, categoryFilter, stockFilter]);

  const browseProducts = useMemo(
    () => selectableProducts.slice(0, search.trim() ? 16 : 8),
    [selectableProducts, search],
  );

  const priceSuggestion = useMemo(
    () => sumComponentPrices(items, componentProducts),
    [items, componentProducts],
  );

  const availableSets = useMemo(
    () => computeDraftSetAvailability(items, componentProducts),
    [items, componentProducts],
  );

  const effectiveGross = useManualPrice
    ? Number(manualPriceGross.replace(',', '.')) || 0
    : priceSuggestion.gross;

  const addItem = (product: Product) => {
    setItems((prev) => [
      ...prev,
      { componentProductId: product.id, quantity: 1, component: product },
    ]);
    setSearch('');
    searchRef.current?.focus();
  };

  const updateQty = (componentProductId: string, quantity: number) => {
    setItems((prev) =>
      prev.map((row) =>
        row.componentProductId === componentProductId
          ? { ...row, quantity: Math.max(1, quantity) }
          : row,
      ),
    );
  };

  const removeItem = (componentProductId: string) => {
    setItems((prev) => prev.filter((r) => r.componentProductId !== componentProductId));
  };

  const applyQuickStart = (tpl: (typeof QUICK_STARTS)[number]) => {
    if (!name.trim()) setName(tpl.placeholder);
    setCategory(tpl.category);
    setCategoryFilter(tpl.category);
    searchRef.current?.focus();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && browseProducts[0]) {
      e.preventDefault();
      addItem(browseProducts[0]);
    }
    if (e.key === 'Escape') onClose();
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Dai un nome al set — es. "Set sanitari MARTE"');
      return;
    }
    if (!code.trim()) {
      setError('Codice set mancante');
      return;
    }
    if (!items.length) {
      setError('Aggiungi almeno un articolo al set');
      return;
    }

    const payload: ProductSetInput = {
      name: name.trim(),
      code: code.trim(),
      category,
      supplier: supplier.trim() || undefined,
      priceNet: useManualPrice
        ? (Number(manualPriceGross.replace(',', '.')) || 0) / 1.22
        : priceSuggestion.net || undefined,
      priceGross: effectiveGross || undefined,
      items: items.map((row) => ({
        componentProductId: row.componentProductId,
        quantity: row.quantity,
      })),
    };

    setBusy(true);
    setError(null);
    try {
      const saved = editingSet
        ? await api.updateProductSet(editingSet.id, payload)
        : await api.createProductSet(payload);
      setSavedFlash(true);
      window.setTimeout(() => {
        onSaved(saved);
        onClose();
      }, 450);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore salvataggio set');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/55 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col border border-slate-200/80">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-violet-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-200 shrink-0">
              <Layers size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
                {editingSet ? 'Modifica set' : 'Componi un set'}
              </h3>
              <p className="text-xs text-slate-600 truncate">
                Un articolo in ordine → scala automaticamente i componenti
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-white/80 text-slate-500 shrink-0">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-0 lg:divide-x divide-slate-100">
            {/* Left: set identity + preview */}
            <div className="lg:col-span-2 p-5 sm:p-6 space-y-5 bg-slate-50/60">
              {!editingSet && (
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">Parti da qui</p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_STARTS.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyQuickStart(tpl)}
                        className="px-3 py-1.5 rounded-full text-xs font-bold border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 transition-colors"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1 block">
                    Nome del set *
                  </label>
                  <input
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-medium bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 outline-none"
                    placeholder="Es. Set sanitari MARTE"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1 block">
                    Codice articolo
                  </label>
                  <input
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-mono bg-white focus:ring-2 focus:ring-indigo-500/30 outline-none"
                    value={code}
                    onChange={(e) => {
                      setCodeTouched(true);
                      setCode(e.target.value.toUpperCase());
                    }}
                  />
                  {!codeTouched && name.trim() && (
                    <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                      <Sparkles size={10} /> Generato automaticamente dal nome
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1 block">Categoria</label>
                    <MaterialCategorySelect
                      categories={materialCategories}
                      value={category}
                      onChange={(v) => { setCategory(v); setCategoryFilter(v); }}
                      className="w-full border border-slate-200 rounded-xl px-2 py-2 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1 block">Fornitore</label>
                    <input
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                      placeholder="Auto da componenti"
                      value={supplier}
                      onChange={(e) => { setSupplierTouched(true); setSupplier(e.target.value); }}
                    />
                  </div>
                </div>
              </div>

              {/* Live preview card */}
              <div className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-indigo-700">
                  <Package size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider">Anteprima set</span>
                </div>
                <div>
                  <p className="font-bold text-slate-900">{name.trim() || '—'}</p>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">{code || '—'}</p>
                </div>
                {items.length > 0 ? (
                  <ul className="space-y-1.5 text-sm">
                    {items.map((row) => {
                      const comp = row.component || componentProducts.find((p) => p.id === row.componentProductId);
                      return (
                        <li key={row.componentProductId} className="flex justify-between gap-2 text-slate-700">
                          <span className="truncate">{comp?.description || '—'}</span>
                          <span className="font-bold text-indigo-600 shrink-0">×{row.quantity}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-400 italic">Nessun componente ancora</p>
                )}
                <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-100 py-2">
                    <p className="text-[10px] font-bold uppercase text-emerald-600">Disponibili</p>
                    <p className="text-xl font-black text-emerald-800">{availableSets}</p>
                    <p className="text-[9px] text-emerald-600">set completi</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 py-2">
                    <p className="text-[10px] font-bold uppercase text-slate-500">Prezzo</p>
                    <p className="text-lg font-black text-slate-900">
                      {effectiveGross > 0 ? formatEuro(effectiveGross) : '—'}
                    </p>
                    <p className="text-[9px] text-slate-400">lordo</p>
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useManualPrice}
                  onChange={(e) => setUseManualPrice(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Prezzo manuale (altrimenti somma componenti)
              </label>
              {useManualPrice && (
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">€</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="w-full border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-sm bg-white"
                    placeholder={priceSuggestion.gross > 0 ? priceSuggestion.gross.toFixed(2) : '0.00'}
                    value={manualPriceGross}
                    onChange={(e) => setManualPriceGross(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Right: component builder */}
            <div className="lg:col-span-3 p-5 sm:p-6 space-y-4">
              {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">{error}</p>
              )}

              <div>
                <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2 block">
                  Cerca articoli da includere
                </label>
                <div className="relative">
                  <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    ref={searchRef}
                    className="w-full pl-11 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
                    placeholder="Codice, descrizione, fornitore… Invio per aggiungere il primo"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                  />
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setStockFilter(stockFilter === 'inStock' ? 'all' : 'inStock')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      stockFilter === 'inStock'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    Solo con stock
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryFilter(categoryFilter ? '' : category)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      categoryFilter
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {categoryFilter
                      ? getCategoryLabel(categoryFilter, materialCategories)
                      : 'Filtra categoria'}
                  </button>
                  {(categoryFilter || stockFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => { setCategoryFilter(''); setStockFilter('all'); }}
                      className="text-xs text-slate-500 underline"
                    >
                      Azzera filtri
                    </button>
                  )}
                </div>
              </div>

              {/* Search / browse results */}
              {(search.trim().length > 0 || browseProducts.length > 0) && (
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">
                    {search.trim() ? 'Risultati' : 'Suggeriti in categoria'}
                  </p>
                  <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm max-h-52 overflow-y-auto">
                    {browseProducts.length === 0 ? (
                      <p className="text-sm text-slate-400 p-4 text-center">Nessun articolo trovato</p>
                    ) : (
                      browseProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addItem(p)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-indigo-50 border-b border-slate-50 last:border-0 text-left group"
                      >
                        <div className="w-9 h-9 rounded-lg bg-slate-100 group-hover:bg-indigo-100 flex items-center justify-center shrink-0">
                          <Box size={16} className="text-slate-500 group-hover:text-indigo-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">{p.description}</p>
                          <p className="text-xs text-slate-400 font-mono">{p.code}</p>
                        </div>
                        <span className={`text-xs font-bold px-2 py-1 rounded-full shrink-0 ${
                          p.boxesInStock > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {p.boxesInStock > 0 ? `${p.boxesInStock} pz` : '0'}
                        </span>
                        <Plus size={18} className="text-indigo-500 shrink-0 opacity-60 group-hover:opacity-100" />
                      </button>
                    ))
                  )}
                  </div>
                </div>
              )}

              {/* Components list */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400">
                    Nel set ({items.length})
                  </label>
                  {items.length > 0 && (
                    <span className="text-[10px] text-slate-400">
                      {items.length} articol{items.length === 1 ? 'o' : 'i'} · min {availableSets} set ordinabili
                    </span>
                  )}
                </div>

                {items.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center">
                    <Layers size={32} className="mx-auto text-slate-300 mb-3" />
                    <p className="text-sm font-medium text-slate-600">Il set è vuoto</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                      Cerca sopra e aggiungi WC, bidet, coprivaso… oppure usa un suggerimento rapido a sinistra
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {items.map((row) => {
                      const comp = row.component || componentProducts.find((p) => p.id === row.componentProductId);
                      const lineGross = (comp?.priceGross || 0) * row.quantity;
                      const maxForLine = comp ? Math.floor(comp.boxesInStock / row.quantity) : 0;
                      return (
                        <div
                          key={row.componentProductId}
                          className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white shadow-sm"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-slate-900 truncate">{comp?.description || '—'}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              <span className="text-xs font-mono text-slate-400">{comp?.code}</span>
                              {comp && (
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  comp.boxesInStock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                                }`}>
                                  Stock: {comp.boxesInStock}
                                </span>
                              )}
                              {lineGross > 0 && (
                                <span className="text-[10px] text-slate-500">{formatEuro(lineGross)}</span>
                              )}
                            </div>
                            {maxForLine < availableSets && comp && comp.boxesInStock > 0 && (
                              <p className="text-[10px] text-amber-600 mt-1">
                                Limita il set a ~{maxForLine} (stock insufficiente su questo pezzo)
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateQty(row.componentProductId, row.quantity - 1)}
                              disabled={row.quantity <= 1}
                              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-30 text-slate-600"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-8 text-center text-sm font-bold text-slate-800">{row.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQty(row.componentProductId, row.quantity + 1)}
                              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white text-slate-600"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(row.componentProductId)}
                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                            title="Rimuovi"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-100 bg-white flex flex-col sm:flex-row gap-3 sm:items-center">
          <p className="text-xs text-slate-500 sm:flex-1 hidden sm:block">
            {items.length > 0
              ? `Confermando un ordine con questo set scalerai ${items.length} tipi di articolo dal magazzino.`
              : 'Aggiungi almeno un componente per creare il set.'}
          </p>
          <div className="flex gap-3 sm:shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-6 py-3 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50"
            >
              Annulla
            </button>
            <button
              type="button"
              disabled={busy || items.length === 0 || !name.trim()}
              onClick={handleSave}
              className={`flex-1 sm:flex-none px-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                savedFlash
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40'
              }`}
            >
              {busy ? (
                <Loader2 size={18} className="animate-spin" />
              ) : savedFlash ? (
                <Check size={18} />
              ) : (
                <Layers size={18} />
              )}
              {savedFlash ? 'Creato!' : editingSet ? 'Salva set' : 'Crea set'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
