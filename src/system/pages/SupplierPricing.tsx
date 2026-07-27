import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Download,
  X,
  Loader2,
  Euro,
  FileText,
  Package,
  RefreshCw,
  Upload,
  Printer,
  Users,
} from 'lucide-react';
import { SupplierPricingSupplierConfig } from '@cms/types/supplierPricing';
import { api } from '@cms/services/api';
import {
  SupplierPricingCategoryTable,
  type PriceViewMode,
} from '@cms/components/SupplierPricingCategoryTable';
import { CatalogIngestWizard } from '@cms/components/catalog/CatalogIngestWizard';
import { SupplierPricingSupplierPicker } from '@cms/components/SupplierPricingSupplierPicker';
import {
  readVaultIngestSupplierIds,
  writeVaultIngestSupplierIds,
} from '@cms/components/VaultIngestSupplierPicker';
import { SupplierPricingVaultIngestPanel } from '@cms/components/SupplierPricingVaultIngestPanel';
import { SupplierPricingReportModal } from '@cms/components/SupplierPricingReportModal';
import type { CatalogProduct } from '@cms/types/catalog';
import {
  categoryLabel,
  PRICING_CATEGORY_ORDER,
} from '@cms/utils/catalogCategory';
import {
  categoryCounts,
  defaultCategory,
  exportCategoryClientListinoCsv,
  exportCategoryInternalPricingCsv,
  productsForCategory,
  type ListinoCategoryFilter,
} from '@cms/utils/supplierPricingCategoryExport';
import {
  readCatalogProductsCache,
  writeCatalogProductsCache,
} from '@cms/utils/supplierPricingBrowserCache';

type ViewMode = 'products' | 'vault';
type ProductPriceView = PriceViewMode;

export const SupplierPricingPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('products');
  const [allSuppliers, setAllSuppliers] = useState<SupplierPricingSupplierConfig[]>([]);
  const [pricingSuppliers, setPricingSuppliers] = useState<SupplierPricingSupplierConfig[]>([]);
  const [pricingConfigLoading, setPricingConfigLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<ListinoCategoryFilter>('ALL');
  const [productPriceView, setProductPriceView] = useState<ProductPriceView>('both');
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogFromCache, setCatalogFromCache] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [showIngestModal, setShowIngestModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [listinoSupplierFilters, setListinoSupplierFilters] = useState<string[]>([]);
  const [listinoMissingCostOnly, setListinoMissingCostOnly] = useState(false);
  const [listinoNeedsVerifyOnly, setListinoNeedsVerifyOnly] = useState(false);
  const [showSupplierPicker, setShowSupplierPicker] = useState(false);

  const loadPricingConfig = useCallback(async () => {
    setPricingConfigLoading(true);
    try {
      const cfg = await api.getSupplierPricingConfig();
      setPricingSuppliers(cfg.suppliers || []);
    } catch {
      setPricingSuppliers([]);
    } finally {
      setPricingConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPricingConfig();
  }, [loadPricingConfig]);

  useEffect(() => {
    if (pricingConfigLoading) return;
    const legacy = readVaultIngestSupplierIds();
    if (!legacy.length) return;

    const merged = [...new Set([...pricingSuppliers.map((s) => s.id), ...legacy])];
    const needsSync =
      merged.length !== pricingSuppliers.length ||
      legacy.some((id) => !pricingSuppliers.some((s) => s.id === id));

    if (!needsSync) {
      writeVaultIngestSupplierIds([]);
      return;
    }

    void (async () => {
      try {
        await api.updateSupplierPricingSuppliers(merged);
        writeVaultIngestSupplierIds([]);
        await loadPricingConfig();
      } catch {
        // Mantieni legacy finché il salvataggio non riesce
      }
    })();
  }, [pricingConfigLoading, pricingSuppliers, loadPricingConfig]);

  const pricingSupplierIds = useMemo(
    () => pricingSuppliers.map((s) => s.id),
    [pricingSuppliers],
  );

  const loadSuppliers = useCallback(async () => {
    try {
      const rows = await api.getSuppliers();
      setAllSuppliers(
        rows.map((s) => ({
          id: s.id,
          name: s.name,
          category: s.category ?? null,
          productCount: 0,
        })),
      );
    } catch (e: any) {
      setError(e?.message || 'Errore caricamento fornitori');
      setAllSuppliers([]);
    }
  }, []);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const loadCatalogProducts = useCallback(async (opts?: { force?: boolean }) => {
    if (!opts?.force) {
      const cached = await readCatalogProductsCache();
      if (cached?.length) {
        setCatalogProducts(cached);
        setCatalogFromCache(true);
        setActiveCategory((prev) => {
          const counts = categoryCounts(cached);
          if (prev === 'ALL' && cached.length > 0) return 'ALL';
          if (prev !== 'ALL' && (counts[prev] ?? 0) > 0) return prev;
          return defaultCategory(cached);
        });
      } else {
        setCatalogLoading(true);
      }
    } else {
      setCatalogLoading(true);
    }

    try {
      const params: Record<string, string> = { excludeTiles: '1' };
      if (pricingSupplierIds.length) {
        params.supplierIds = pricingSupplierIds.join(',');
      }
      const rows = await api.getCatalogProducts(params);
      setCatalogProducts(rows);
      setCatalogFromCache(false);
      await writeCatalogProductsCache(rows);
      setActiveCategory((prev) => {
        const counts = categoryCounts(rows);
        if (prev === 'ALL' && rows.length > 0) return 'ALL';
        if (prev !== 'ALL' && (counts[prev] ?? 0) > 0) return prev;
        return defaultCategory(rows);
      });
    } catch {
      setCatalogProducts((prev) => (prev.length ? prev : []));
    } finally {
      setCatalogLoading(false);
    }
  }, [pricingSupplierIds]);

  const handlePricingSuppliersSaved = useCallback(async () => {
    await loadPricingConfig();
    await loadCatalogProducts({ force: true });
    setShowSupplierPicker(false);
  }, [loadPricingConfig, loadCatalogProducts]);

  useEffect(() => {
    readCatalogProductsCache().then((cached) => {
      if (!cached?.length) return;
      const scoped = pricingSupplierIds.length
        ? cached.filter((p) => pricingSupplierIds.includes(p.supplierId))
        : cached;
      if (!scoped.length) return;
      setCatalogProducts(scoped);
      setCatalogFromCache(true);
      setActiveCategory((prev) => {
        const counts = categoryCounts(scoped);
        if (prev === 'ALL' && scoped.length > 0) return 'ALL';
        if (prev !== 'ALL' && (counts[prev] ?? 0) > 0) return prev;
        return defaultCategory(scoped);
      });
    });
  }, [pricingSupplierIds]);

  useEffect(() => {
    if (viewMode !== 'products' || pricingConfigLoading) return;
    loadCatalogProducts();
  }, [viewMode, pricingConfigLoading, loadCatalogProducts]);

  const moduleCatalogProducts = useMemo(() => {
    if (!pricingSupplierIds.length) return [];
    const idSet = new Set(pricingSupplierIds);
    return catalogProducts.filter((p) => idSet.has(p.supplierId));
  }, [catalogProducts, pricingSupplierIds]);

  const supplierProductCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of moduleCatalogProducts) {
      counts[p.supplierId] = (counts[p.supplierId] || 0) + 1;
    }
    return counts;
  }, [moduleCatalogProducts]);

  const filteredCatalogProducts = useMemo(() => {
    let rows = moduleCatalogProducts;
    if (listinoSupplierFilters.length) {
      const idSet = new Set(listinoSupplierFilters);
      rows = rows.filter((p) => idSet.has(p.supplierId));
    }
    if (listinoMissingCostOnly) {
      rows = rows.filter((p) => {
        const cost = p.pricing?.internalRealCost ?? p.pricing?.netPurchasePrice ?? p.baseNetPrice;
        return cost == null || cost <= 0;
      });
    }
    if (listinoNeedsVerifyOnly) {
      rows = rows.filter((p) => p.pricing?.needsSupplierVerification !== false);
    }
    return rows;
  }, [moduleCatalogProducts, listinoSupplierFilters, listinoMissingCostOnly, listinoNeedsVerifyOnly]);

  const toggleListinoSupplierFilter = useCallback((supplierId: string) => {
    setListinoSupplierFilters((prev) =>
      prev.includes(supplierId) ? prev.filter((id) => id !== supplierId) : [...prev, supplierId],
    );
  }, []);

  const activeListinoSupplierNames = useMemo(
    () =>
      listinoSupplierFilters.length
        ? pricingSuppliers
            .filter((s) => listinoSupplierFilters.includes(s.id))
            .map((s) => s.name)
        : undefined,
    [listinoSupplierFilters, pricingSuppliers],
  );

  const categoryProductCounts = useMemo(
    () => categoryCounts(filteredCatalogProducts),
    [filteredCatalogProducts],
  );

  const exportableCategoryProducts = useMemo(
    () => productsForCategory(filteredCatalogProducts, activeCategory, productSearchTerm),
    [filteredCatalogProducts, activeCategory, productSearchTerm],
  );

  const moduleViewTabs = (
    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50/90 p-1 gap-0.5 shadow-sm">
      <button
        type="button"
        onClick={() => setViewMode('products')}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
          viewMode === 'products'
            ? 'bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-100'
            : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
        }`}
      >
        <Package className="w-4 h-4" />
        Listino prodotti
      </button>
      <button
        type="button"
        onClick={() => setViewMode('vault')}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
          viewMode === 'vault'
            ? 'bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-100'
            : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
        }`}
      >
        <FileText className="w-4 h-4" />
        Da documenti
      </button>
    </div>
  );

  const ingestModal = showIngestModal ? (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/40 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl my-8 p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Importa listino nel catalogo</h2>
          <button
            type="button"
            onClick={() => setShowIngestModal(false)}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <CatalogIngestWizard
          compact
          defaultSupplierId={listinoSupplierFilters[0] || pricingSuppliers[0]?.id || allSuppliers[0]?.id}
          catalogNameDefault="Listino prezzi fornitori"
          onCancel={() => setShowIngestModal(false)}
          onComplete={(result) => {
            setShowIngestModal(false);
            alert(
              `Import completato: ${result.inserted} nuovi, ${result.updated} aggiornati, ${result.skipped} ignorati.`,
            );
            loadCatalogProducts({ force: true });
            loadPricingConfig();
          }}
        />
      </div>
    </div>
  ) : null;

  if (viewMode === 'products') {
    return (
      <>
        <div className="flex flex-col h-full min-h-0 overflow-hidden w-full max-w-full min-w-0 bg-slate-50/60">
          <div className="shrink-0 bg-white border-b border-slate-200/80 px-5 pt-4 pb-4">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="space-y-3">
                <div>
                  <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                    <Euro className="w-6 h-6 text-emerald-600" />
                    Prezzi fornitori
                  </h1>
                  <p className="text-sm text-slate-500 mt-1">
                    Imposta il <strong>nostro costo</strong> e il <strong>prezzo cliente</strong> (manuale o automatico da ricarico %).
                  </p>
                </div>
                {moduleViewTabs}
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowIngestModal(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  <Upload className="w-4 h-4" />
                  Importa listino
                </button>
                <button
                  type="button"
                  disabled={!exportableCategoryProducts.length}
                  onClick={() => setShowReportModal(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-800 bg-slate-800 text-white text-sm font-medium hover:bg-slate-900 disabled:opacity-50"
                >
                  <Printer className="w-4 h-4" />
                  PDF listino
                </button>
                <button
                  type="button"
                  disabled={exporting || !exportableCategoryProducts.length}
                  onClick={() => {
                    setExporting(true);
                    try {
                      exportCategoryClientListinoCsv(exportableCategoryProducts, activeCategory);
                    } finally {
                      setExporting(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  CSV cliente
                </button>
                <button
                  type="button"
                  disabled={exporting || !exportableCategoryProducts.length}
                  onClick={() => {
                    setExporting(true);
                    try {
                      exportCategoryInternalPricingCsv(exportableCategoryProducts, activeCategory);
                    } finally {
                      setExporting(false);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  CSV nostri
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="shrink-0 mx-5 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {!pricingSuppliers.length && !pricingConfigLoading ? (
            <div className="p-6 max-w-lg">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <p className="text-sm text-slate-600 mb-4">
                  Seleziona i fornitori da includere nel modulo prezzi. Il listino mostrerà solo i loro
                  prodotti.
                </p>
                <SupplierPricingSupplierPicker
                  selectedIds={pricingSupplierIds}
                  onSaved={handlePricingSuppliersSaved}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="shrink-0 px-5 py-3 bg-white border-b border-slate-200/80">
                <div className="flex flex-col xl:flex-row xl:items-center gap-3 min-w-0">
                  <div className="relative flex-1 min-w-0 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Cerca codice o descrizione…"
                      value={productSearchTerm}
                      onChange={(e) => setProductSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-emerald-100 focus:border-emerald-300"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-600 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={listinoMissingCostOnly}
                        onChange={(e) => setListinoMissingCostOnly(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      Senza costo
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-slate-600 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={listinoNeedsVerifyOnly}
                        onChange={(e) => setListinoNeedsVerifyOnly(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      Da verificare
                    </label>
                    <div className="flex rounded-xl border border-slate-200 p-1 bg-slate-50">
                      {(
                        [
                          ['both', 'Costo + cliente'],
                          ['client', 'Solo prezzi cliente'],
                          ['internal', 'Solo nostro costo'],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setProductPriceView(mode)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                            productPriceView === mode
                              ? 'bg-white text-emerald-800 shadow-sm'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {catalogFromCache && (
                      <span className="text-xs text-amber-600 bg-amber-50 border border-amber-100 px-2 py-1 rounded-lg">
                        Dati in cache
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => loadCatalogProducts({ force: true })}
                      disabled={catalogLoading}
                      title="Aggiorna listino"
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                    >
                      {catalogLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      Aggiorna
                    </button>
                  </div>
                </div>
              </div>

              <div className="shrink-0 px-5 py-2.5 bg-white border-b border-slate-100 overflow-x-auto custom-scrollbar">
                <div className="flex flex-nowrap gap-2 items-center min-w-0">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                    Fornitori
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0 hidden sm:inline">
                    Clicca più nomi per unirli
                  </span>
                  <button
                    type="button"
                    onClick={() => setListinoSupplierFilters([])}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      !listinoSupplierFilters.length
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Tutti ({moduleCatalogProducts.length})
                  </button>
                  {pricingSuppliers.map((s) => {
                    const selected = listinoSupplierFilters.includes(s.id);
                    return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleListinoSupplierFilter(s.id)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors max-w-[11rem] truncate whitespace-nowrap shrink-0 ${
                        selected
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                      title={`${s.name} — clic per ${selected ? 'escludere' : 'includere'}`}
                    >
                      {s.name} ({supplierProductCounts[s.id] ?? 0})
                    </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setShowSupplierPicker(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border border-dashed border-slate-300 text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    title="Aggiungi o rimuovi fornitori dal listino"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Gestisci fornitori
                  </button>
                </div>
              </div>

              <div className="shrink-0 px-5 py-2.5 bg-white border-b border-slate-200/80 overflow-x-auto custom-scrollbar">
                <div className="flex flex-nowrap gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('ALL')}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      activeCategory === 'ALL'
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Tutti i prodotti
                    <span className="ml-1 opacity-75">({filteredCatalogProducts.length})</span>
                  </button>
                  {PRICING_CATEGORY_ORDER.map((cat) => {
                    const count = categoryProductCounts[cat] ?? 0;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors whitespace-nowrap shrink-0 ${
                          activeCategory === cat
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : count === 0
                              ? 'bg-white border-slate-100 text-slate-400'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {categoryLabel(cat)}
                        <span className="ml-1 opacity-75">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 min-h-0 min-w-0 overflow-hidden px-5 py-4">
                <div className="h-full min-h-0 min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
                  <SupplierPricingCategoryTable
                    products={filteredCatalogProducts}
                    categoryRows={exportableCategoryProducts}
                    loading={catalogLoading || pricingConfigLoading}
                    searchTerm={productSearchTerm}
                    activeCategory={activeCategory}
                    priceView={productPriceView}
                    showSupplierColumn={
                      (listinoSupplierFilters.length === 0 && pricingSuppliers.length > 1) ||
                      listinoSupplierFilters.length > 1
                    }
                    showCategoryColumn={activeCategory === 'ALL'}
                    missingCostOnly={listinoMissingCostOnly}
                    needsVerifyOnly={listinoNeedsVerifyOnly}
                    fillHeight
                    onSaved={() => loadCatalogProducts({ force: true })}
                  />
                </div>
              </div>
            </>
          )}
        </div>
        {ingestModal}
        <SupplierPricingReportModal
          open={showReportModal}
          onClose={() => setShowReportModal(false)}
          products={exportableCategoryProducts}
          activeCategory={activeCategory}
          supplierNames={activeListinoSupplierNames}
          searchTerm={productSearchTerm}
          missingCostOnly={listinoMissingCostOnly}
          needsVerifyOnly={listinoNeedsVerifyOnly}
        />
        {showSupplierPicker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-900">Fornitori nel listino</h3>
                <button
                  type="button"
                  onClick={() => setShowSupplierPicker(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
                  aria-label="Chiudi"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-slate-600 mb-4">
                I fornitori selezionati compaiono nei tab e nei prodotti del listino prezzi.
              </p>
              <SupplierPricingSupplierPicker
                selectedIds={pricingSupplierIds}
                onSaved={handlePricingSuppliersSaved}
              />
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col h-full min-h-0 overflow-hidden w-full max-w-full min-w-0 bg-slate-50/60">
        <div className="shrink-0 bg-white border-b border-slate-200/80 px-4 md:px-6 pt-4 pb-4">
          <div className="max-w-[1400px] mx-auto space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <Euro className="w-7 h-7 text-emerald-600" />
                  Prezzi fornitori
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Importa prezzi da documenti vault e collegali al catalogo listino.
                </p>
              </div>
            </div>

            {moduleViewTabs}

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar">
          <div className="px-4 md:px-6 py-4 max-w-[1400px] mx-auto w-full">
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
              <div className="xl:col-span-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-3 xl:sticky xl:top-0">
                <SupplierPricingSupplierPicker
                  selectedIds={pricingSupplierIds}
                  onSaved={handlePricingSuppliersSaved}
                  hint="Stessa selezione del listino prodotti: i fornitori attivi qui compaiono anche nel listino."
                />
              </div>
              <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 md:p-5 min-w-0">
                <SupplierPricingVaultIngestPanel
                  vaultSupplierIds={pricingSupplierIds}
                  pricingSuppliers={pricingSuppliers}
                  onIngestComplete={() => loadCatalogProducts({ force: true })}
                  onSupplierActivated={loadPricingConfig}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      {ingestModal}
    </>
  );
};

export default SupplierPricingPage;
