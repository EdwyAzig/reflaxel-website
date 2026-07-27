import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Camera, ChevronRight, ExternalLink, FileText, Filter, Image,
  LayoutGrid, Link2, Loader2, Package, Plus, Save, Search, Sparkles, Warehouse,
} from 'lucide-react';
import { api } from '../../services/api';
import type { CatalogProduct, CollectionType } from '../../types/catalog';
import { COLLECTION_TYPE_LABELS } from '../../types/catalog';
import {
  CATALOG_EDITOR_SECTIONS,
  ProductCatalogEditor,
  type EditorSection,
} from '../../components/catalog/ProductCatalogEditor';
import { getPrimaryImageUrl } from '../../utils/catalogImageUtils';
import { matchesCatalogProductSearch } from '@cms/utils/entitySearch';
import { ProductCreateModal } from '../../components/catalog/ProductCreateModal';
import { CatalogFromInventoryPanel } from '../../components/catalog/CatalogFromInventoryPanel';
import { isMobileViewport, MOBILE_MEDIA_QUERY } from '@cms/utils/mobileBreakpoint';

type HealthFilter = '' | 'noImage' | 'noSheet' | 'noInventory' | 'incomplete' | 'draft' | 'showroom' | 'toVerify';
type AdminMode = 'magazzino' | 'vetrina';
type MobilePane = 'list' | 'editor';

const GUIDE_SECTIONS: EditorSection[] = ['foto', 'scheda', 'dettagli', 'disponibilita'];

const HEALTH_FILTER_LABELS: Record<Exclude<HealthFilter, ''>, string> = {
  noImage: 'senza foto',
  noSheet: 'senza scheda PDF',
  noInventory: 'senza magazzino',
  incomplete: 'scheda incompleta',
  draft: 'in bozza',
  showroom: 'in vetrina',
  toVerify: 'da verificare',
};

interface Props {
  initialProductId?: string;
  initialSection?: EditorSection;
  initialFilter?: HealthFilter;
  onNavigate?: (tab: string) => void;
}

function productProgress(p: CatalogProduct) {
  const steps = [
    Boolean(getPrimaryImageUrl(p)),
    Boolean(p.technicalSheetUrl),
    Boolean(p.description || p.format),
    Boolean(p.inventoryProductId),
  ];
  return { done: steps.filter(Boolean).length, total: 4 };
}

function nextIncompleteSection(p: CatalogProduct): EditorSection {
  if (!getPrimaryImageUrl(p)) return 'foto';
  if (!p.technicalSheetUrl) return 'scheda';
  if (!p.description && !p.format) return 'dettagli';
  return 'disponibilita';
}

export function CatalogAdmin({
  initialProductId,
  initialSection,
  initialFilter,
  onNavigate,
}: Props) {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mode, setMode] = useState<AdminMode>(initialProductId ? 'vetrina' : 'magazzino');
  const [search, setSearch] = useState('');
  const [healthFilter, setHealthFilter] = useState<HealthFilter>(initialFilter || '');
  const [typeFilter, setTypeFilter] = useState<CollectionType | ''>('');
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(initialProductId || null);
  const [activeSection, setActiveSection] = useState<EditorSection>(initialSection || 'foto');
  const [createOpen, setCreateOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>(initialProductId ? 'editor' : 'list');
  const [editorDirty, setEditorDirty] = useState(false);
  const [showPublishGuide, setShowPublishGuide] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveRef = useRef<(() => Promise<void>) | null>(null);
  const [isMobile, setIsMobile] = useState(isMobileViewport);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const loadProducts = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    return api.getCatalogProducts()
      .then((rows) => {
        setProducts(rows);
        if (!initialProductId && rows.length > 0) setMode('vetrina');
      })
      .catch((e: unknown) => {
        setLoadError(e instanceof Error ? e.message : 'Errore caricamento catalogo');
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, [initialProductId]);

  useEffect(() => {
    if (initialProductId) {
      setSelectedId(initialProductId);
      setMode('vetrina');
      setMobilePane('editor');
    }
  }, [initialProductId]);

  useEffect(() => {
    if (initialSection) setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (initialFilter) setHealthFilter(initialFilter);
  }, [initialFilter]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filterCounts = useMemo(() => ({
    noImage: products.filter((p) => !getPrimaryImageUrl(p)).length,
    noSheet: products.filter((p) => !p.technicalSheetUrl).length,
    noInventory: products.filter((p) => !p.inventoryProductId).length,
    incomplete: products.filter((p) => productProgress(p).done < productProgress(p).total).length,
    draft: products.filter((p) => !p.visibility || p.visibility === 'DRAFT').length,
    showroom: products.filter((p) => p.visibility === 'SHOWROOM').length,
    toVerify: products.filter((p) => p.visibility === 'TO_VERIFY').length,
  }), [products]);

  const productTypes = useMemo(() => {
    const types = new Set<CollectionType>();
    for (const p of products) {
      const t = p.collectionRef?.type;
      if (t) types.add(t);
    }
    return Array.from(types).sort((a, b) =>
      (COLLECTION_TYPE_LABELS[a] || a).localeCompare(COLLECTION_TYPE_LABELS[b] || b, 'it'),
    );
  }, [products]);

  const filtered = useMemo(() => products.filter((p) => {
    if (search && !matchesCatalogProductSearch(p, search)) return false;
    if (typeFilter && p.collectionRef?.type !== typeFilter) return false;
    if (healthFilter === 'noImage' && getPrimaryImageUrl(p)) return false;
    if (healthFilter === 'noSheet' && p.technicalSheetUrl) return false;
    if (healthFilter === 'noInventory' && p.inventoryProductId) return false;
    if (healthFilter === 'incomplete' && productProgress(p).done >= productProgress(p).total) return false;
    if (healthFilter === 'draft' && p.visibility && p.visibility !== 'DRAFT') return false;
    if (healthFilter === 'showroom' && p.visibility !== 'SHOWROOM') return false;
    if (healthFilter === 'toVerify' && p.visibility !== 'TO_VERIFY') return false;
    return true;
  }), [products, search, healthFilter, typeFilter]);

  const activeFilterCount = (healthFilter ? 1 : 0) + (typeFilter ? 1 : 0) + (search ? 1 : 0);

  const selected = products.find((p) => p.id === selectedId);

  const confirmDiscard = () => {
    if (!editorDirty) return true;
    return window.confirm('Hai modifiche non salvate. Continuare senza salvare?');
  };

  const selectProduct = (p: CatalogProduct) => {
    if (!confirmDiscard()) return;
    setSelectedId(p.id);
    setActiveSection(nextIncompleteSection(p));
    setMobilePane('editor');
    setShowPublishGuide(false);
  };

  const changeSection = (section: EditorSection) => {
    if (!confirmDiscard()) return;
    setActiveSection(section);
  };

  const handlePublishedFromInventory = (created: CatalogProduct) => {
    setProducts((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    setSelectedId(created.id);
    setActiveSection('foto');
    setMode('vetrina');
    setMobilePane('editor');
    setShowPublishGuide(true);
    setEditorDirty(false);
  };

  const advanceGuideStep = () => {
    if (!selected) return;
    const idx = GUIDE_SECTIONS.indexOf(activeSection);
    const next = GUIDE_SECTIONS[idx + 1];
    if (next) {
      setActiveSection(next);
      return;
    }
    setShowPublishGuide(false);
  };

  const handleSave = async () => {
    if (!saveRef.current) return;
    setSaving(true);
    try {
      await saveRef.current();
    } finally {
      setSaving(false);
    }
  };

  const emptyListMessage = useMemo(() => {
    if (products.length === 0) return 'empty';
    if (healthFilter || typeFilter) return 'filter';
    if (search) return 'search';
    return 'empty';
  }, [products.length, healthFilter, typeFilter, search]);

  const clearFilters = () => {
    setHealthFilter('');
    setTypeFilter('');
    setSearch('');
  };

  const renderFilterChips = () => (
    <>
      <div className="flex flex-wrap gap-1.5">
        {([
          ['noImage', Image, filterCounts.noImage, 'Senza foto'],
          ['noSheet', FileText, filterCounts.noSheet, 'Senza PDF'],
          ['noInventory', Link2, filterCounts.noInventory, 'Senza magazzino'],
          ['incomplete', LayoutGrid, filterCounts.incomplete, 'Incompleti'],
          ['draft', Package, filterCounts.draft, 'Bozze'],
          ['showroom', Sparkles, filterCounts.showroom, 'In vetrina'],
          ['toVerify', ExternalLink, filterCounts.toVerify, 'Da verificare'],
        ] as const).map(([key, Icon, count, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setHealthFilter(healthFilter === key ? '' : key)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-medium border min-h-[32px] ${
              healthFilter === key ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-stone-50 border-stone-200 text-stone-600'
            }`}
          >
            <Icon size={10} />
            <span>{label}</span>
            <span className={`tabular-nums ${healthFilter === key ? 'text-amber-700' : 'text-stone-400'}`}>({count})</span>
          </button>
        ))}
      </div>
      {productTypes.length > 1 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          <span className="text-[10px] uppercase tracking-wide text-stone-400 font-bold self-center mr-1">Tipo</span>
          <button
            type="button"
            onClick={() => setTypeFilter('')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border ${
              !typeFilter ? 'bg-stone-900 text-white border-stone-900' : 'bg-stone-50 border-stone-200 text-stone-600'
            }`}
          >
            Tutti
          </button>
          {productTypes.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(typeFilter === t ? '' : t)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border ${
                typeFilter === t ? 'bg-stone-900 text-white border-stone-900' : 'bg-stone-50 border-stone-200 text-stone-600'
              }`}
            >
              {COLLECTION_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      )}
      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={clearFilters}
          className="text-[10px] text-stone-500 hover:text-stone-800 underline"
        >
          Azzera filtri ({activeFilterCount})
        </button>
      )}
    </>
  );

  const renderProductList = () => (
    <>
      <div className="p-4 space-y-3 border-b border-stone-100 shrink-0">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { if (confirmDiscard()) setMode('magazzino'); }}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-emerald-700 text-white rounded-xl text-sm font-medium hover:bg-emerald-800"
          >
            <Plus size={18} />
            Dal magazzino
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-3 border border-stone-200 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Manuale
          </button>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            className="w-full pl-9 pr-3 py-2.5 border border-stone-200 rounded-xl text-sm"
            placeholder="Cerca in vetrina..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          {renderFilterChips()}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin text-stone-300" /></div>
        ) : loadError ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-sm text-red-600">{loadError}</p>
            <button type="button" onClick={loadProducts} className="text-sm text-emerald-700 font-medium hover:underline">
              Riprova
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-sm text-stone-500">
              {emptyListMessage === 'filter'
                ? `Nessun prodotto ${HEALTH_FILTER_LABELS[healthFilter as Exclude<HealthFilter, ''>]}.`
                : emptyListMessage === 'search'
                  ? 'Nessun risultato per la ricerca.'
                  : 'Nessun prodotto in vetrina.'}
            </p>
            <button
              type="button"
              onClick={() => setMode('magazzino')}
              className="mt-3 text-sm text-emerald-700 font-medium hover:underline"
            >
              Vai al magazzino →
            </button>
          </div>
        ) : (
          filtered.map((p) => {
            const thumb = getPrimaryImageUrl(p);
            const { done, total } = productProgress(p);
            const isSelected = selectedId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProduct(p)}
                className={`w-full text-left flex gap-3 p-4 border-b border-stone-50 ${
                  isSelected ? 'bg-stone-900 text-white' : 'hover:bg-stone-50'
                }`}
              >
                <div className={`w-14 h-14 rounded-xl overflow-hidden shrink-0 ${isSelected ? 'ring-2 ring-white/30' : 'bg-stone-100'}`}>
                  {thumb ? (
                    <img src={thumb} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center ${isSelected ? 'text-white/40' : 'text-stone-300'}`}>
                      <Camera size={20} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{p.name}</div>
                  <div className={`text-xs font-mono truncate ${isSelected ? 'text-white/60' : 'text-stone-400'}`}>{p.supplierCode}</div>
                  <span className={`text-[10px] ${isSelected ? 'text-white/60' : 'text-stone-400'}`}>{done}/{total} completato</span>
                </div>
                <ChevronRight size={16} className={`shrink-0 self-center ${isSelected ? 'text-white/50' : 'text-stone-300'}`} />
              </button>
            );
          })
        )}
      </div>
    </>
  );

  const showListPane = mobilePane === 'list' || !isMobile;
  const showEditorPane = mobilePane === 'editor' || !isMobile;

  return (
    <div className="h-full flex flex-col bg-[#f7f5f2]">
      <div className="shrink-0 bg-gradient-to-br from-slate-900 via-slate-800 to-stone-800 text-white">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-8">
          <p className="text-[10px] uppercase tracking-[0.25em] text-white/50 font-bold mb-2">Catalogo showroom</p>
          <h1 className="text-2xl md:text-3xl font-light tracking-tight">Dal magazzino alla vetrina</h1>
          <p className="text-white/70 text-sm mt-2 max-w-2xl leading-relaxed hidden sm:block">
            Il catalogo <strong>non è un listino fornitori</strong>: sono i prodotti che esponi al cliente.
            Parti dagli articoli in <strong>Inventario</strong>, pubblicali qui, aggiungi foto e scheda tecnica.
          </p>

          <div className="flex flex-wrap gap-2 mt-6">
            <button
              type="button"
              onClick={() => { if (confirmDiscard()) setMode('magazzino'); }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                mode === 'magazzino' ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Warehouse size={16} />
              1. Dal magazzino
            </button>
            <button
              type="button"
              onClick={() => setMode('vetrina')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                mode === 'vetrina' ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Sparkles size={16} />
              2. Cura vetrina ({products.length})
            </button>
            {selected && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate(`catalog-showroom?product=${selected.id}`)}
                className="hidden md:inline-flex ml-auto items-center gap-2 px-4 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 rounded-xl text-sm text-emerald-100"
              >
                <ExternalLink size={14} />
                Anteprima cliente
              </button>
            )}
          </div>

          {mode === 'vetrina' && (
            <div className="mt-4 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setFiltersOpen((o) => !o)}
                className="inline-flex items-center gap-2 text-sm text-white/80 hover:text-white"
              >
                <Filter size={16} />
                Filtri prodotti
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              {filtersOpen && (
                <div className="mt-3 space-y-3">
                  <div className="relative max-w-md">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                    <input
                      type="text"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm bg-white/10 border border-white/20 text-white placeholder:text-white/40"
                      placeholder="Cerca in vetrina..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="[&_button]:bg-white/10 [&_button]:border-white/20 [&_button]:text-white/90 [&_span]:text-white/50">
                    {renderFilterChips()}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {mode === 'magazzino' ? (
        <div className="flex-1 overflow-y-auto p-4 md:p-8 max-w-5xl mx-auto w-full pb-24 md:pb-8">
          <CatalogFromInventoryPanel onPublished={handlePublishedFromInventory} />
          <p className="text-center text-sm text-stone-500 mt-8">
            Oppure{' '}
            <button type="button" onClick={() => setCreateOpen(true)} className="text-stone-800 underline font-medium">
              crea un prodotto manualmente
            </button>
            {' '}se non è ancora a magazzino.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col md:flex-row min-h-0 max-w-7xl mx-auto w-full">
          {showListPane && (
            <aside className={`${mobilePane === 'list' ? 'flex' : 'hidden md:flex'} w-full md:w-80 lg:w-96 border-r border-stone-200/80 bg-white flex-col shrink-0 min-h-0`}>
              {renderProductList()}
            </aside>
          )}

          {showEditorPane && (
            <main className={`${mobilePane === 'editor' ? 'flex' : 'hidden md:flex'} flex-1 min-w-0 flex-col min-h-0`}>
              {mobilePane === 'editor' && isMobile && (
                <div className="shrink-0 px-4 py-3 border-b border-stone-200 bg-white flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => { if (confirmDiscard()) setMobilePane('list'); }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600"
                  >
                    <ArrowLeft size={18} />
                    Elenco vetrina
                  </button>
                </div>
              )}

              {!selectedId ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                  <LayoutGrid size={40} className="text-stone-300 mb-4" />
                  <h2 className="text-xl font-medium text-stone-800">Seleziona un prodotto in vetrina</h2>
                  <p className="text-stone-500 text-sm mt-2 max-w-sm">
                    Oppure aggiungine uno nuovo dal magazzino.
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode('magazzino')}
                    className="mt-6 px-4 py-2 bg-emerald-700 text-white rounded-xl text-sm font-medium"
                  >
                    Dal magazzino
                  </button>
                </div>
              ) : (
                <>
                  {showPublishGuide && selected && (
                    <div className="shrink-0 mx-4 md:mx-6 mt-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                      <p className="text-sm font-semibold text-emerald-950">Completa la scheda prodotto</p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {GUIDE_SECTIONS.map((s, i) => {
                          const labels = ['Foto', 'PDF', 'Dettagli', 'Disponibilità'];
                          const done = GUIDE_SECTIONS.indexOf(activeSection) > i
                            || (s === 'foto' && getPrimaryImageUrl(selected))
                            || (s === 'scheda' && selected.technicalSheetUrl)
                            || (s === 'dettagli' && (selected.description || selected.format))
                            || (s === 'disponibilita' && selected.inventoryProductId);
                          return (
                            <span
                              key={s}
                              className={`text-[10px] px-2 py-1 rounded-full font-medium ${
                                done ? 'bg-emerald-600 text-white' : activeSection === s ? 'bg-white text-emerald-800 border border-emerald-300' : 'bg-white/60 text-emerald-700'
                              }`}
                            >
                              {i + 1}. {labels[i]}
                            </span>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <button
                          type="button"
                          onClick={advanceGuideStep}
                          className="px-3 py-1.5 bg-emerald-700 text-white rounded-lg text-xs font-medium"
                        >
                          Prossimo passo →
                        </button>
                        <button
                          type="button"
                          onClick={() => { setShowPublishGuide(false); setMode('magazzino'); }}
                          className="px-3 py-1.5 text-emerald-800 text-xs font-medium hover:underline"
                        >
                          Aggiungi altro dal magazzino
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="shrink-0 px-4 md:px-6 pt-4 overflow-x-auto">
                    <div className="flex gap-1 p-1 bg-white rounded-xl border border-stone-200 shadow-sm w-max min-w-full md:min-w-0">
                      {CATALOG_EDITOR_SECTIONS.map(({ id, label, shortLabel, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => changeSection(id)}
                          className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 md:px-4 py-2.5 rounded-lg text-xs md:text-sm font-medium whitespace-nowrap min-h-[44px] ${
                            activeSection === id ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-50'
                          }`}
                        >
                          <Icon size={15} />
                          <span className="md:hidden">{shortLabel}</span>
                          <span className="hidden md:inline">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 p-4 md:p-6 overflow-hidden pb-24 md:pb-6">
                    <div className="h-full bg-white rounded-2xl border border-stone-200 shadow-sm p-4 md:p-6 overflow-hidden">
                      <ProductCatalogEditor
                        key={selectedId}
                        productId={selectedId}
                        activeSection={activeSection}
                        onDirtyChange={setEditorDirty}
                        saveRef={saveRef}
                        showPreview
                        onSaved={(updated) => {
                          setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
                        }}
                      />
                    </div>
                  </div>

                  {isMobile && selectedId && (
                    <div
                      className="md:hidden fixed left-0 right-0 z-20 px-4 py-3 bg-white/95 backdrop-blur border-t border-stone-200 flex gap-2"
                      style={{ bottom: 'calc(var(--mobile-keyboard-inset, 0px) + 3.5rem + env(safe-area-inset-bottom, 0px))' }}
                    >
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving || !editorDirty}
                        className="flex-1 inline-flex items-center justify-center gap-2 py-3 bg-slate-900 text-white rounded-xl text-sm font-medium disabled:opacity-50"
                      >
                        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                        {editorDirty ? 'Salva' : 'Salvato'}
                      </button>
                      {onNavigate && selected && (
                        <button
                          type="button"
                          onClick={() => onNavigate(`catalog-showroom?product=${selected.id}`)}
                          className="inline-flex items-center justify-center gap-2 px-4 py-3 border border-stone-200 rounded-xl text-sm font-medium text-stone-700"
                        >
                          <ExternalLink size={16} />
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}
            </main>
          )}
        </div>
      )}

      <ProductCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setProducts((prev) => [created, ...prev]);
          setSelectedId(created.id);
          setActiveSection('foto');
          setMode('vetrina');
          setMobilePane('editor');
          setShowPublishGuide(true);
          setCreateOpen(false);
        }}
      />
    </div>
  );
}
