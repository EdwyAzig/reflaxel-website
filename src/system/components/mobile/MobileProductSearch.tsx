import React from 'react';
import { PackagePlus, Search } from 'lucide-react';
import { Product } from '@cms/types';
import { MobileFilterChips } from './mobileOrderUi';

interface CategoryOption {
  value: string;
  label: string;
}

interface MobileProductSearchProps {
  search: string;
  onSearchChange: (value: string) => void;
  categoryFilter: string;
  onCategoryChange: (slug: string) => void;
  categories: CategoryOption[];
  onNewProduct: () => void;
  onSelectProduct: (product: Product) => void;
  filteredProducts: Product[];
  searchNotFound?: boolean;
  onCreateFromSearch?: () => void;
  getProductBadge?: (product: Product) => string;
}

export const MobileProductSearch: React.FC<MobileProductSearchProps> = ({
  search,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  categories,
  onNewProduct,
  onSelectProduct,
  filteredProducts,
  searchNotFound,
  onCreateFromSearch,
  getProductBadge,
}) => {
  const showResults = search.length > 1 || categoryFilter !== 'ALL';

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" size={20} />
          <input
            type="search"
            enterKeyHint="search"
            placeholder="Cerca codice o descrizione..."
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white border-2 border-slate-200 text-slate-800 text-base focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100 outline-none transition-all placeholder-slate-400 font-medium min-h-[52px]"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
        <button
          type="button"
          onClick={onNewProduct}
          className="w-full bg-slate-900 text-white py-3.5 rounded-2xl font-bold shadow-lg flex items-center justify-center gap-2 min-h-[52px] active:scale-[0.98] transition-transform"
        >
          <PackagePlus size={20} />
          Nuovo articolo
        </button>
      </div>

      <MobileFilterChips
        options={categories}
        value={categoryFilter}
        onChange={onCategoryChange}
      />

      {showResults && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden max-h-72 overflow-y-auto overscroll-contain">
          {filteredProducts.length === 0 ? (
            <div className="p-5 text-center">
              <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-3 text-slate-400">
                <PackagePlus size={28} />
              </div>
              <p className="text-slate-700 font-bold mb-1">Prodotto non trovato</p>
              {searchNotFound && search.length > 1 && (
                <>
                  <p className="text-slate-400 text-sm mb-4">"{search}" non è nel catalogo.</p>
                  {onCreateFromSearch && (
                    <button
                      type="button"
                      onClick={onCreateFromSearch}
                      className="bg-emerald-600 text-white px-5 py-3 rounded-xl font-bold text-sm min-h-[44px] active:scale-[0.98]"
                    >
                      Crea ora
                    </button>
                  )}
                </>
              )}
            </div>
          ) : (
            filteredProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProduct(p)}
                className="w-full p-4 hover:bg-emerald-50 active:bg-emerald-100 border-b border-slate-50 flex justify-between items-center gap-3 text-left min-h-[64px] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 bg-slate-100 rounded-xl flex items-center justify-center font-bold text-[10px] text-slate-500 border border-slate-200 shrink-0">
                    {getProductBadge?.(p) ?? p.category?.slice(0, 3).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-extrabold text-slate-800 text-sm">{p.code}</p>
                    <p className="text-xs text-slate-500 truncate">{p.description}</p>
                  </div>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-1.5 rounded-full shrink-0
                    ${p.boxesInStock > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
                >
                  {p.boxesInStock} disp.
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
