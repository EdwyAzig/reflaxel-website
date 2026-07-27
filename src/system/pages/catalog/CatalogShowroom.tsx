import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, LayoutGrid, Loader2, Search } from 'lucide-react';
import { api } from '../../services/api';
import type { Collection, PublicCatalogProduct } from '../../types/catalog';
import { COLLECTION_TYPE_LABELS } from '../../types/catalog';
import { catalogProductSummary } from '../../utils/catalogProductGrouping';
import { getPrimaryImageUrl } from '../../utils/catalogImageUtils';
import { CatalogProducts } from './CatalogProducts';

interface Props {
  onNavigate: (tab: string) => void;
  initialCollectionId?: string;
  initialProductId?: string;
  isCustomerUser?: boolean;
  customerName?: string;
}

function CollectionGridSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-3xl overflow-hidden bg-white shadow-md animate-pulse">
          <div className="aspect-[3/4] bg-slate-200" />
          <div className="p-4 h-12 bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function ShowroomPageShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-full bg-slate-50">
      <div className="border-b border-slate-200 bg-white px-4 md:px-6 py-6">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      <div className="p-4 md:p-6">{children}</div>
    </div>
  );
}

export function CatalogShowroom({
  onNavigate,
  initialCollectionId,
  initialProductId,
  isCustomerUser = false,
  customerName,
}: Props) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(initialProductId || null);
  const [typeFilter, setTypeFilter] = useState('');
  const [collectionSearch, setCollectionSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState('');
  const [colorFilter, setColorFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [collectionLoading, setCollectionLoading] = useState(false);

  const navigateShowroom = (params: { collection?: string; product?: string }) => {
    const q = new URLSearchParams();
    if (params.collection) q.set('collection', params.collection);
    if (params.product) q.set('product', params.product);
    const query = q.toString();
    onNavigate(query ? `catalog-showroom?${query}` : 'catalog-showroom');
  };

  useEffect(() => {
    if (initialProductId) setSelectedProductId(initialProductId);
  }, [initialProductId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.getPublicCollections().then(async (cols) => {
      if (cancelled) return;
      setCollections(cols);
      if (initialCollectionId) {
        setCollectionLoading(true);
        try {
          const detail = await api.getPublicCollection(initialCollectionId);
          if (!cancelled) setSelectedCollection(detail);
        } finally {
          if (!cancelled) setCollectionLoading(false);
        }
      }
      setLoading(false);
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [initialCollectionId]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of collections) {
      counts[c.type] = (counts[c.type] || 0) + 1;
    }
    return counts;
  }, [collections]);

  const filteredCollectionProducts = useMemo(() => {
    const list = (selectedCollection?.products || []) as PublicCatalogProduct[];
    const q = productSearch.trim().toLowerCase();
    return list.filter((p) => {
      if (formatFilter && p.format !== formatFilter) return false;
      if (colorFilter && p.color !== colorFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.format || ''} ${p.color || ''} ${p.supplierCode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCollection?.products, productSearch, formatFilter, colorFilter]);

  const collectionGroups = useMemo(
    () => (filteredCollectionProducts.length
      ? catalogProductSummary(filteredCollectionProducts).groups
      : []),
    [filteredCollectionProducts],
  );

  const availableFormats = useMemo(() => {
    const set = new Set<string>();
    for (const p of selectedCollection?.products || []) {
      if (p.format) set.add(p.format);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'it', { numeric: true }));
  }, [selectedCollection?.products]);

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    for (const p of selectedCollection?.products || []) {
      if (p.color) set.add(p.color);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'it'));
  }, [selectedCollection?.products]);

  const productFilterActive = Boolean(productSearch || formatFilter || colorFilter);

  const siblingVariants = useMemo((): PublicCatalogProduct[] => {
    if (!selectedCollection?.products || !selectedProductId) return [];
    return selectedCollection.products.filter((p) => p.id !== selectedProductId) as PublicCatalogProduct[];
  }, [selectedCollection?.products, selectedProductId]);

  const openCollection = async (collectionId: string) => {
    setCollectionLoading(true);
    setProductSearch('');
    setFormatFilter('');
    setColorFilter('');
    navigateShowroom({ collection: collectionId });
    try {
      const detail = await api.getPublicCollection(collectionId);
      setSelectedCollection(detail);
      setSelectedProductId(null);
    } finally {
      setCollectionLoading(false);
    }
  };

  if (selectedProductId) {
    return (
      <CatalogProducts
        initialProductId={selectedProductId}
        isCustomerUser={isCustomerUser}
        customerName={customerName}
        collectionId={selectedCollection?.id}
        collectionName={selectedCollection?.name}
        siblingVariants={siblingVariants}
        onSelectVariant={(id) => {
          setSelectedProductId(id);
          if (selectedCollection?.id) {
            navigateShowroom({ collection: selectedCollection.id, product: id });
          }
        }}
        onNavigateCollection={() => {
          setSelectedProductId(null);
          if (selectedCollection?.id) {
            navigateShowroom({ collection: selectedCollection.id });
          }
        }}
        onNavigateShowroom={() => {
          setSelectedProductId(null);
          setSelectedCollection(null);
          navigateShowroom({});
        }}
        onBack={() => {
          setSelectedProductId(null);
          if (selectedCollection?.id) {
            navigateShowroom({ collection: selectedCollection.id });
          } else {
            navigateShowroom({});
          }
        }}
      />
    );
  }

  if (selectedCollection || collectionLoading) {
    if (collectionLoading && !selectedCollection) {
      return (
        <div className="min-h-[50vh] flex items-center justify-center bg-slate-50">
          <Loader2 className="animate-spin text-slate-300" size={36} />
        </div>
      );
    }

    if (!selectedCollection) return null;

    return (
      <div className="min-h-full bg-gradient-to-b from-white to-slate-50">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
          <button
            type="button"
            onClick={() => {
              setSelectedCollection(null);
              navigateShowroom({});
            }}
            className="text-sm text-slate-500 mb-8 hover:text-slate-800"
          >
            ← Tutte le collezioni
          </button>
          <div className="relative rounded-3xl overflow-hidden mb-10 shadow-xl">
            {selectedCollection.coverImageUrl ? (
              <img src={selectedCollection.coverImageUrl} alt={selectedCollection.name} loading="lazy" className="w-full h-[45vh] min-h-[280px] object-cover" />
            ) : (
              <div className="w-full h-[45vh] min-h-[280px] bg-slate-200" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12 text-white">
              <p className="text-xs uppercase tracking-[0.25em] font-bold opacity-80 mb-3">
                {COLLECTION_TYPE_LABELS[selectedCollection.type as keyof typeof COLLECTION_TYPE_LABELS]}
              </p>
              <h1 className="text-4xl md:text-5xl font-light tracking-tight">{selectedCollection.name}</h1>
              {selectedCollection.mood && <p className="mt-3 text-lg opacity-90">{selectedCollection.mood}</p>}
            </div>
          </div>

          {selectedCollection.description && (
            <p className="text-slate-600 text-lg leading-relaxed max-w-3xl mb-8">{selectedCollection.description}</p>
          )}

          <div className="space-y-3 mb-8">
            <div className="relative max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Cerca prodotto, formato, colore..."
                className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white"
              />
            </div>
            {availableFormats.length > 0 && (
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Formato</span>
                <button
                  type="button"
                  onClick={() => setFormatFilter('')}
                  className={`px-3 py-1.5 rounded-full text-sm border ${
                    !formatFilter ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  Tutti
                </button>
                {availableFormats.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormatFilter(formatFilter === f ? '' : f)}
                    className={`px-3 py-1.5 rounded-full text-sm border ${
                      formatFilter === f ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
            {availableColors.length > 0 && (
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Colore</span>
                <button
                  type="button"
                  onClick={() => setColorFilter('')}
                  className={`px-3 py-1.5 rounded-full text-sm border ${
                    !colorFilter ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  Tutti
                </button>
                {availableColors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColorFilter(colorFilter === c ? '' : c)}
                    className={`px-3 py-1.5 rounded-full text-sm border ${
                      colorFilter === c ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
            {productFilterActive && (
              <button
                type="button"
                onClick={() => { setProductSearch(''); setFormatFilter(''); setColorFilter(''); }}
                className="text-xs text-slate-500 hover:text-slate-800 underline"
              >
                Azzera filtri prodotti
              </button>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-4 mb-6">
            <h2 className="text-sm uppercase tracking-widest text-slate-400 font-bold">Prodotti</h2>
            <p className="text-sm text-slate-500">
              {collectionGroups.length} tipi · {filteredCollectionProducts.length} varianti
              {productFilterActive && (selectedCollection?.products?.length || 0) > filteredCollectionProducts.length
                ? ` (di ${selectedCollection?.products?.length})`
                : ''}
            </p>
          </div>

          {collectionGroups.length === 0 ? (
            <div className="text-center py-16 rounded-2xl border border-dashed border-slate-200 bg-white">
              <LayoutGrid size={40} className="mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">
                {productFilterActive ? 'Nessun prodotto per questi filtri.' : 'Nessun prodotto in questa collezione.'}
              </p>
              {productFilterActive ? (
                <button
                  type="button"
                  onClick={() => { setProductSearch(''); setFormatFilter(''); setColorFilter(''); }}
                  className="mt-3 text-sm text-blue-600 font-medium hover:underline"
                >
                  Azzera filtri
                </button>
              ) : (
                <p className="text-sm text-slate-400 mt-2">Pubblica articoli dal Curatore catalogo.</p>
              )}
            </div>
          ) : (
            <div className="space-y-10">
              {collectionGroups.map((group) => (
                <section key={group.productType}>
                  <h3 className="text-xl font-medium text-slate-900 mb-4">{group.productType}</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {group.variants.map((p: PublicCatalogProduct) => {
                      const thumbUrl = getPrimaryImageUrl(p);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedProductId(p.id);
                            navigateShowroom({ collection: selectedCollection.id, product: p.id });
                          }}
                          className="text-left group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100"
                        >
                          <div className="aspect-square bg-slate-100 overflow-hidden">
                            {thumbUrl ? (
                              <img
                                src={thumbUrl}
                                alt={p.name || p.format || 'Prodotto'}
                                loading="lazy"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-300 text-sm px-3 text-center">
                                {p.format || 'Variante'}
                              </div>
                            )}
                          </div>
                          <div className="p-4">
                            <div className="font-medium text-slate-900 group-hover:text-blue-600 transition-colors">
                              {p.format || p.name}
                            </div>
                            {p.showPrice && p.customerPrice != null ? (
                              <div className="text-sm font-semibold mt-2 text-slate-800">€ {p.customerPrice.toFixed(2)}</div>
                            ) : (
                              <div className="text-xs text-slate-400 mt-2">Prezzo su richiesta</div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const filtered = useMemo(() => {
    let list = typeFilter ? collections.filter((c) => c.type === typeFilter) : collections;
    const q = collectionSearch.trim().toLowerCase();
    if (q) {
      list = list.filter((c) =>
        `${c.name} ${c.mood || ''} ${COLLECTION_TYPE_LABELS[c.type] || ''}`.toLowerCase().includes(q),
      );
    }
    return list;
  }, [collections, typeFilter, collectionSearch]);

  const collectionFilterActive = Boolean(typeFilter || collectionSearch);

  return (
    <ShowroomPageShell
      title={isCustomerUser ? 'Showroom Aldem' : 'Vetrina cliente'}
      subtitle={isCustomerUser
        ? 'Sfoglia collezioni e varianti — disponibilità aggiornata'
        : 'Anteprima di come il cliente vede il catalogo. Per modificare foto e PDF usa Curatore catalogo.'}
    >
      <div className="mb-8 space-y-4">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={collectionSearch}
            onChange={(e) => setCollectionSearch(e.target.value)}
            placeholder="Cerca collezione..."
            className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white min-h-[44px]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTypeFilter('')}
            className={`px-3 py-2 rounded-full text-sm font-medium border min-h-[40px] ${
              !typeFilter ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
            }`}
          >
            Tutte ({collections.length})
          </button>
          {Object.entries(COLLECTION_TYPE_LABELS)
            .filter(([k]) => typeCounts[k])
            .map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTypeFilter(typeFilter === k ? '' : k)}
                className={`px-3 py-2 rounded-full text-sm font-medium border min-h-[40px] ${
                  typeFilter === k ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
                }`}
              >
                {label} ({typeCounts[k]})
              </button>
            ))}
        </div>
        {collectionFilterActive && (
          <button
            type="button"
            onClick={() => { setTypeFilter(''); setCollectionSearch(''); }}
            className="text-xs text-slate-500 hover:text-slate-800 underline"
          >
            Azzera filtri
          </button>
        )}
      </div>
      {loading ? (
        <CollectionGridSkeleton />
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-slate-200 bg-white">
          <LayoutGrid size={40} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-600 font-medium">
            {collectionFilterActive ? 'Nessuna collezione per questi filtri.' : 'Nessuna collezione in vetrina.'}
          </p>
          {collectionFilterActive ? (
            <button
              type="button"
              onClick={() => { setTypeFilter(''); setCollectionSearch(''); }}
              className="mt-3 text-sm text-blue-600 font-medium hover:underline"
            >
              Azzera filtri
            </button>
          ) : (
            <p className="text-sm text-slate-400 mt-2">Pubblica prodotti dal Curatore catalogo per popolare la vetrina.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => openCollection(c.id)}
              className="text-left group rounded-3xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 bg-white"
            >
              <div className="aspect-[3/4] relative overflow-hidden">
                {c.coverImageUrl ? (
                  <img src={c.coverImageUrl} alt={c.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-400">Collezione</div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-80" />
                <div className="absolute bottom-0 p-6 text-white">
                  <p className="text-[10px] uppercase tracking-widest opacity-80 mb-1">{COLLECTION_TYPE_LABELS[c.type]}</p>
                  <h3 className="text-2xl font-light leading-tight">{c.name}</h3>
                  <p className="text-sm opacity-80 mt-2">{c.productCount ?? c._count?.products ?? 0} prodotti</p>
                </div>
              </div>
              <div className="p-4 flex items-center gap-1 text-sm text-blue-600 font-medium">
                Esplora <ChevronRight size={16} />
              </div>
            </button>
          ))}
        </div>
      )}
    </ShowroomPageShell>
  );
}
