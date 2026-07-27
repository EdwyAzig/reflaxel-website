import React, { useEffect, useMemo, useState } from 'react';
import { Package, Search, X } from 'lucide-react';
import { Product } from '@cms/types';
import { api } from '@cms/services/api';
import { categoryUsesSqm } from '@cms/utils/materialCategories';
import { deriveSqmPerBox, formatTileLabel } from '@cms/utils/tileFormat';

interface ProductPickerFieldProps {
  categories: { slug: string; usesSqm: boolean }[];
  onSelect: (product: Product) => void;
  onClear?: () => void;
  selectedProduct?: Product | null;
  piecesPerBox?: number;
  onSuggestSqmPerBox?: (sqm: number) => void;
}

export const ProductPickerField: React.FC<ProductPickerFieldProps> = ({
  categories,
  onSelect,
  onClear,
  selectedProduct,
  piecesPerBox,
  onSuggestSqmPerBox,
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.getProducts()
      .then((data) => { if (!cancelled) setProducts(data); })
      .catch(() => { if (!cancelled) setProducts([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 2) return [];
    return products
      .filter(
        (p) =>
          p.code.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [products, search]);

  const suggestedSqm = useMemo(() => {
    if (!selectedProduct?.format || !piecesPerBox) return null;
    return deriveSqmPerBox(selectedProduct.format, piecesPerBox);
  }, [selectedProduct, piecesPerBox]);

  if (selectedProduct) {
    const usesSqm = categoryUsesSqm(selectedProduct.category, categories as any);
    return (
      <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Prodotto selezionato</p>
            <p className="font-extrabold text-slate-900 truncate">{selectedProduct.code}</p>
            <p className="text-sm text-slate-600 truncate">{selectedProduct.description}</p>
            <div className="flex flex-wrap gap-2 mt-1.5 text-[10px] font-bold text-slate-500">
              {selectedProduct.format && (
                <span className="bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {formatTileLabel(selectedProduct.format)}
                </span>
              )}
              {selectedProduct.m2PerBox > 0 && (
                <span className="bg-white px-2 py-0.5 rounded-md border border-slate-200">
                  {selectedProduct.m2PerBox} m²/collo
                </span>
              )}
              {!usesSqm && (
                <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md">Non a m²</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => { onClear?.(); setSearch(''); }}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
            aria-label="Rimuovi prodotto"
          >
            <X size={18} />
          </button>
        </div>
        {suggestedSqm && onSuggestSqmPerBox && selectedProduct.m2PerBox <= 1 && (
          <button
            type="button"
            onClick={() => onSuggestSqmPerBox(suggestedSqm)}
            className="text-xs font-bold text-emerald-700 bg-white border border-emerald-200 rounded-lg px-3 py-2 w-full active:scale-[0.98] transition-transform"
          >
            Usa {suggestedSqm} m²/collo da formato {formatTileLabel(selectedProduct.format)}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Cerca prodotto</p>
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" size={18} />
        <input
          type="search"
          enterKeyHint="search"
          placeholder="Codice o descrizione..."
          className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white border-2 border-slate-200 text-slate-800 text-base focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100 outline-none min-h-[52px] font-medium"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          autoComplete="off"
        />
      </div>
      {loading && <p className="text-xs text-slate-400">Caricamento prodotti...</p>}
      {open && filtered.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden max-h-48 overflow-y-auto">
          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelect(p);
                setSearch('');
                setOpen(false);
              }}
              className="w-full text-left px-4 py-3 hover:bg-emerald-50 border-b border-slate-100 last:border-0 flex items-center gap-3 min-h-[52px] active:bg-emerald-100"
            >
              <Package size={16} className="text-emerald-500 shrink-0" />
              <div className="min-w-0">
                <p className="font-bold text-slate-900 text-sm truncate">{p.code}</p>
                <p className="text-xs text-slate-500 truncate">{p.description}</p>
              </div>
            </button>
          ))}
        </div>
      )}
      {open && search.length >= 2 && !loading && filtered.length === 0 && (
        <p className="text-xs text-slate-400 px-1">Nessun prodotto trovato</p>
      )}
    </div>
  );
};
