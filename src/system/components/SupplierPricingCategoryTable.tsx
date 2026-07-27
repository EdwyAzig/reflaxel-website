import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Loader2, AlertCircle, Tags, Wand2, Pencil, Trash2 } from 'lucide-react';
import type { CatalogProduct, CollectionType } from '@cms/types/catalog';
import { api } from '@cms/services/api';
import { DataTable } from '@cms/components/DataTable';
import {
  computePricing,
  formatEuro,
  formatGrossInputValue,
  grossFromNet,
  pricingFromProduct,
  resolveInternalRealCost,
  roundMoney,
  type PricingInput,
} from '@cms/utils/catalogPricing';
import { PriceProvenanceBadge } from '@cms/components/catalog/PriceProvenanceBadge';
import {
  AVAILABILITY_LABELS,
  type AvailabilityStatus,
  categoryLabel,
  groupProductsByCategory,
  PRICING_CATEGORY_ORDER,
  resolveCatalogProductCategory,
} from '@cms/utils/catalogCategory';
import { productsForCategory, type ListinoCategoryFilter } from '@cms/utils/supplierPricingCategoryExport';

export type PriceViewMode = 'both' | 'client' | 'internal';

interface SupplierPricingCategoryTableProps {
  products: CatalogProduct[];
  /** Righe già filtrate per categoria + ricerca (stessa logica dei tab contatori) */
  categoryRows?: CatalogProduct[];
  loading?: boolean;
  searchTerm?: string;
  activeCategory: ListinoCategoryFilter;
  priceView: PriceViewMode;
  showSupplierColumn?: boolean;
  showCategoryColumn?: boolean;
  missingCostOnly?: boolean;
  needsVerifyOnly?: boolean;
  onSaved?: () => void;
  fillHeight?: boolean;
}

function formatMargin(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return `€ ${value.toFixed(2)}`;
}

type ClientPriceSource = 'auto' | 'manual';

type RowEdits = {
  cost: string;
  markupPercent: string;
  clientPriceGross: string;
  clientPriceSource: ClientPriceSource;
  deliveryDays: string;
  deliveryNote: string;
  availability: AvailabilityStatus;
  needsVerification: boolean;
};

function parseMoneyInput(raw: string): number | null {
  if (!raw.trim()) return null;
  const n = Number(raw.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function rowPricingState(product: CatalogProduct, row: RowEdits) {
  const vatRate = product.pricing?.vatRate ?? product.vatPercent ?? 22;
  const editedCost = parseMoneyInput(row.cost);
  const resolvedCost = editedCost ?? resolveInternalRealCost(product);
  const markupParsed = parseMoneyInput(row.markupPercent);
  const markupPercent =
    markupParsed ??
    product.pricing?.markupPercent ??
    product.markupPercent ??
    50;

  const input: PricingInput = {
    ...pricingFromProduct(product),
    internalRealCost:
      resolvedCost != null && resolvedCost > 0 ? resolvedCost : undefined,
    markupPercent,
  };

  if (row.clientPriceSource === 'manual') {
    const gross = parseMoneyInput(row.clientPriceGross);
    if (gross != null && gross > 0) {
      input.manualCustomerPriceGross = roundMoney(gross);
      input.manualCustomerPrice = null;
    }
  } else {
    input.manualCustomerPrice = null;
    input.manualCustomerPriceGross = null;
  }

  const computed = computePricing(input);
  return { computed, vatRate, input };
}

function editsFromProduct(p: CatalogProduct): RowEdits {
  const input = pricingFromProduct(p);
  const computed = computePricing(input);
  const manualGross = p.pricing?.manualCustomerPriceGross;
  const manualNet = p.pricing?.manualCustomerPrice;
  const hasManualGross = manualGross != null && manualGross > 0;
  const hasManualNet = manualNet != null && manualNet > 0;
  const vatRate = input.vatRate ?? 22;

  return {
    cost: (() => {
      const resolved = resolveInternalRealCost(p);
      return resolved != null ? String(resolved) : '';
    })(),
    markupPercent: String(p.pricing?.markupPercent ?? p.markupPercent ?? 50),
    clientPriceGross: hasManualGross
      ? formatGrossInputValue(manualGross!)
      : hasManualNet
        ? formatGrossInputValue(grossFromNet(manualNet!, vatRate))
        : '',
    clientPriceSource: hasManualGross || hasManualNet ? 'manual' : 'auto',
    deliveryDays:
      p.pricing?.deliveryLeadDays != null ? String(p.pricing.deliveryLeadDays) : '',
    deliveryNote: p.pricing?.deliveryNote || '',
    availability: (p.pricing?.availabilityStatus as AvailabilityStatus) || 'UNKNOWN',
    needsVerification: p.pricing?.needsSupplierVerification ?? true,
  };
}

export const SupplierPricingCategoryTable: React.FC<SupplierPricingCategoryTableProps> = ({
  products,
  categoryRows,
  loading = false,
  searchTerm = '',
  activeCategory,
  priceView,
  showSupplierColumn = true,
  showCategoryColumn = false,
  missingCostOnly = false,
  needsVerifyOnly = false,
  onSaved,
  fillHeight = false,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, RowEdits>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkCategory, setBulkCategory] = useState<CollectionType>('SANITARI');
  const [bulkMarkupPercent, setBulkMarkupPercent] = useState('50');
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const productIdsKey = useMemo(() => products.map((p) => p.id).join('|'), [products]);

  useEffect(() => {
    setEdits((prev) => {
      const next: Record<string, RowEdits> = {};
      for (const p of products) {
        next[p.id] = prev[p.id] ?? editsFromProduct(p);
      }
      return next;
    });
    setSelectedIds((prev) => {
      const ids = new Set(products.map((p) => p.id));
      return new Set([...prev].filter((id) => ids.has(id)));
    });
  }, [productIdsKey]);

  useEffect(() => {
    if (activeCategory !== 'ALL') {
      setBulkCategory(activeCategory);
    }
  }, [activeCategory]);

  const filtered = useMemo(() => {
    let list = categoryRows ?? productsForCategory(products, activeCategory, searchTerm);
    if (missingCostOnly) {
      list = list.filter((p) => {
        const cost = p.pricing?.internalRealCost ?? p.pricing?.netPurchasePrice ?? p.baseNetPrice;
        return cost == null || Number(cost) <= 0;
      });
    }
    if (needsVerifyOnly) {
      list = list.filter((p) => p.pricing?.needsSupplierVerification !== false);
    }
    return list;
  }, [categoryRows, products, activeCategory, searchTerm, missingCostOnly, needsVerifyOnly]);

  const categoryTotal = useMemo(() => {
    if (categoryRows) return categoryRows.length;
    if (activeCategory === 'ALL') return products.length;
    return groupProductsByCategory(products).get(activeCategory)?.length ?? 0;
  }, [categoryRows, products, activeCategory]);
  const filteredIds = useMemo(() => new Set(filtered.map((p) => p.id)), [filtered]);
  const selectedInView = useMemo(
    () => [...selectedIds].filter((id) => filteredIds.has(id)),
    [selectedIds, filteredIds],
  );

  const updateEdit = (id: string, patch: Partial<RowEdits>) => {
    setEdits((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  };

  const toggleClientPriceMode = (product: CatalogProduct) => {
    const id = product.id;
    setEdits((prev) => {
      const row = prev[id] ?? editsFromProduct(product);
      if (row.clientPriceSource === 'auto') {
        const { computed } = rowPricingState(product, row);
        const gross = roundMoney(computed.roundedCustomerPriceGross);
        return {
          ...prev,
          [id]: {
            ...row,
            clientPriceSource: 'manual',
            clientPriceGross: gross > 0 ? formatGrossInputValue(gross) : '',
          },
        };
      }
      return {
        ...prev,
        [id]: { ...row, clientPriceSource: 'auto', clientPriceGross: '' },
      };
    });
  };

  const toggleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const toggleSelectAll = (checked: boolean) => {
    if (!checked) {
      setSelectedIds(new Set());
      return;
    }
    setSelectedIds(new Set(filtered.map((p) => p.id)));
  };

  const saveProductPricing = useCallback(async (product: CatalogProduct, row: RowEdits) => {
    const internalRealCost =
      parseMoneyInput(row.cost) ?? resolveInternalRealCost(product);
    if (internalRealCost != null && internalRealCost < 0) {
      throw new Error('Costo non valido');
    }

    const markupPercent = parseMoneyInput(row.markupPercent);
    if (markupPercent != null && markupPercent < 0) {
      throw new Error('Ricarico non valido');
    }

    const deliveryLeadDays =
      row.deliveryDays.trim() !== '' ? Number(row.deliveryDays) : null;
    if (deliveryLeadDays != null && (!Number.isFinite(deliveryLeadDays) || deliveryLeadDays < 0)) {
      throw new Error('Giorni consegna non validi');
    }

    const { computed } = rowPricingState(product, row);

    if (row.clientPriceSource === 'manual') {
      const gross = parseMoneyInput(row.clientPriceGross);
      if (gross != null && gross < 0) throw new Error('Prezzo cliente non valido');
    }

    const isManualClient = row.clientPriceSource === 'manual';
    const manualGross = isManualClient ? parseMoneyInput(row.clientPriceGross) : null;
    await api.updateCatalogProductPricing(product.id, {
      ...product.pricing,
      internalRealCost,
      markupPercent: markupPercent ?? product.pricing?.markupPercent ?? product.markupPercent ?? 50,
      manualCustomerPrice: null,
      manualCustomerPriceGross: isManualClient && manualGross != null && manualGross > 0
        ? roundMoney(manualGross)
        : null,
      netPurchasePrice: computed.netPurchasePrice,
      suggestedCustomerPrice: computed.suggestedCustomerPrice,
      priceMode: 'STANDARD',
      deliveryLeadDays,
      deliveryNote: row.deliveryNote.trim() || null,
      availabilityStatus: row.availability,
      needsSupplierVerification: row.needsVerification,
      source: 'manual',
      priceProvenance: isManualClient ? 'MANUAL' : 'CALCULATED',
      priceSourceRef: isManualClient ? 'Prezzo cliente manuale' : 'Ricarico automatico',
    });
  }, []);

  const saveRow = async (product: CatalogProduct) => {
    const row = edits[product.id] ?? editsFromProduct(product);
    setSavingId(product.id);
    setError(null);
    try {
      await saveProductPricing(product, row);
      onSaved?.();
    } catch (e: any) {
      setError(e?.message || 'Errore salvataggio');
    } finally {
      setSavingId(null);
    }
  };

  const applyBulkMarkup = useCallback(() => {
    if (!selectedInView.length) return;
    const pct = parseMoneyInput(bulkMarkupPercent);
    if (pct == null || pct < 0) {
      setError('Inserisci un ricarico % valido');
      return;
    }
    setError(null);
    setEdits((prev) => {
      const next = { ...prev };
      for (const id of selectedInView) {
        const product = filtered.find((p) => p.id === id);
        if (!product) continue;
        const row = next[id] ?? editsFromProduct(product);
        next[id] = {
          ...row,
          markupPercent: String(pct),
          clientPriceSource: 'auto',
          clientPriceGross: '',
        };
      }
      return next;
    });
  }, [bulkMarkupPercent, filtered, selectedInView]);

  const saveBulkSelected = useCallback(async () => {
    if (!selectedInView.length) return;
    const toSave = filtered.filter((p) => selectedInView.includes(p.id));
    setBulkSaving(true);
    setError(null);
    let ok = 0;
    let fail = 0;
    try {
      for (const product of toSave) {
        const row = edits[product.id] ?? editsFromProduct(product);
        try {
          await saveProductPricing(product, row);
          ok++;
        } catch {
          fail++;
        }
      }
      if (fail > 0) {
        setError(`Salvati ${ok} prodotti, ${fail} errori`);
      }
      if (ok > 0) {
        setSelectedIds(new Set());
        onSaved?.();
      }
    } finally {
      setBulkSaving(false);
    }
  }, [edits, filtered, onSaved, saveProductPricing, selectedInView]);

  const applyBulkCategory = useCallback(async () => {
    if (!selectedInView.length) return;
    setBulkSaving(true);
    setError(null);
    try {
      await api.bulkUpdateCatalogProductCategory({
        productIds: selectedInView,
        category: bulkCategory,
      });
      setSelectedIds(new Set());
      onSaved?.();
    } catch (e: any) {
      setError(e?.message || 'Errore aggiornamento categoria');
    } finally {
      setBulkSaving(false);
    }
  }, [selectedInView, bulkCategory, onSaved]);

  const confirmDeleteProducts = useCallback(
    async (ids: string[], labels?: string[]) => {
      if (!ids.length) return;
      const preview =
        labels?.length === 1
          ? labels[0]
          : labels?.length
            ? `${labels.slice(0, 3).join(', ')}${labels.length > 3 ? '…' : ''}`
            : '';
      const message =
        ids.length === 1
          ? `Eliminare "${preview || 'questo prodotto'}" dal catalogo listino?\n\nL'operazione non si può annullare.`
          : `Eliminare ${ids.length} prodotti dal catalogo listino?\n\nL'operazione non si può annullare.`;
      if (!window.confirm(message)) return;

      setError(null);
      if (ids.length === 1) setDeletingId(ids[0]);
      else setBulkDeleting(true);
      try {
        const { deleted } = await api.bulkDeleteCatalogProducts({ productIds: ids });
        if (!deleted) {
          setError('Nessun prodotto eliminato');
          return;
        }
        setSelectedIds((prev) => {
          const next = new Set(prev);
          for (const id of ids) next.delete(id);
          return next;
        });
        onSaved?.();
      } catch (e: any) {
        setError(e?.message || 'Errore eliminazione prodotti');
      } finally {
        setDeletingId(null);
        setBulkDeleting(false);
      }
    },
    [onSaved],
  );

  const deleteSelected = useCallback(() => {
    const labels = filtered
      .filter((p) => selectedInView.includes(p.id))
      .map((p) => `${p.supplierCode} — ${p.name}`);
    confirmDeleteProducts(selectedInView, labels);
  }, [confirmDeleteProducts, filtered, selectedInView]);

  const deleteOne = useCallback(
    (product: CatalogProduct) => {
      confirmDeleteProducts([product.id], [`${product.supplierCode} — ${product.name}`]);
    },
    [confirmDeleteProducts],
  );

  if (loading && !products.length && !categoryRows?.length) {
    return (
      <div
        className={
          fillHeight
            ? 'flex flex-1 items-center justify-center text-slate-500 gap-2 min-h-0'
            : 'flex items-center justify-center py-16 text-slate-500 gap-2'
        }
      >
        <Loader2 className="w-5 h-5 animate-spin" />
        Caricamento listino…
      </div>
    );
  }

  const categorySize =
    groupProductsByCategory(products).get(activeCategory)?.length ?? categoryTotal;

  if (!categorySize && !filtered.length) {
    return (
      <div
        className={
          fillHeight
            ? 'flex flex-1 items-center justify-center text-slate-500 text-sm min-h-0 px-4'
            : 'text-center py-16 text-slate-500 text-sm'
        }
      >
        <div>
          Nessun prodotto
          {activeCategory === 'ALL' ? (
            <> nel listino.</>
          ) : (
            <>
              {' '}
              in <strong>{categoryLabel(activeCategory)}</strong>.
            </>
          )}
          {products.length > 0 && (
            <p className="mt-2 text-xs">
              Prova un&apos;altra categoria o usa <strong>Sposta categoria</strong> sui prodotti
              selezionati.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!filtered.length) {
    return (
      <div
        className={
          fillHeight
            ? 'flex flex-1 items-center justify-center text-slate-500 text-sm min-h-0 px-4'
            : 'text-center py-16 text-slate-500 text-sm'
        }
      >
        Nessun risultato per la ricerca
        {activeCategory === 'ALL' ? '' : ` in ${categoryLabel(activeCategory)}`}.
      </div>
    );
  }

  const showInternal = priceView === 'both' || priceView === 'internal';
  const showClient = priceView === 'both' || priceView === 'client';
  const allSelected = filtered.length > 0 && filtered.every((p) => selectedIds.has(p.id));

  return (
    <div
      className={`w-full min-w-0 ${
        fillHeight ? 'listino-table-fill flex flex-col h-full min-h-0' : 'space-y-3'
      }`}
    >
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 shrink-0">
          {error}
        </div>
      )}

      {selectedInView.length > 0 && (
        <div
          className={`flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-violet-200 bg-violet-50/90 shrink-0 ${
            fillHeight ? 'mx-3 mt-2' : ''
          }`}
        >
          <Tags className="w-4 h-4 text-violet-700 shrink-0" />
          <span className="text-sm font-medium text-violet-900 shrink-0">
            {selectedInView.length} selezionati
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <label className="text-xs text-violet-800 whitespace-nowrap">Ric.%</label>
            <input
              type="number"
              min="0"
              step="1"
              value={bulkMarkupPercent}
              onChange={(e) => setBulkMarkupPercent(e.target.value)}
              className="w-16 border border-violet-200 rounded-lg px-2 py-1.5 text-sm bg-white text-center"
            />
            <button
              type="button"
              disabled={bulkSaving || bulkDeleting}
              onClick={applyBulkMarkup}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-medium border border-violet-300 bg-white text-violet-800 hover:bg-violet-100 disabled:opacity-50"
            >
              <Wand2 className="w-4 h-4" />
              Applica ricarico
            </button>
          </div>
          <button
            type="button"
            disabled={bulkSaving || bulkDeleting}
            onClick={saveBulkSelected}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {bulkSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Salva selezionati
          </button>
          <select
            value={bulkCategory}
            onChange={(e) => setBulkCategory(e.target.value as CollectionType)}
            className="border border-violet-200 rounded-lg px-2 py-1.5 text-sm bg-white"
          >
            {PRICING_CATEGORY_ORDER.map((cat) => (
              <option key={cat} value={cat}>
                {categoryLabel(cat)}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={bulkSaving}
            onClick={applyBulkCategory}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium bg-violet-700 text-white hover:bg-violet-800 disabled:opacity-50"
          >
            {bulkSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Sposta categoria
          </button>
          <button
            type="button"
            disabled={bulkDeleting || bulkSaving}
            onClick={deleteSelected}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {bulkDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Elimina
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="text-sm text-violet-700 hover:underline"
          >
            Annulla selezione
          </button>
        </div>
      )}

      {loading && products.length > 0 && (
        <div className="text-xs text-slate-400 flex items-center gap-1 shrink-0">
          <Loader2 className="w-3 h-3 animate-spin" />
          Aggiornamento listino…
        </div>
      )}

      <DataTable
        variant={fillHeight ? 'compact' : 'bordered'}
        flat={fillHeight}
        stickyHeader
        className={`w-full text-sm ${fillHeight ? 'table-listino' : ''}`}
      >
        <thead>
            <tr className="bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
              <th className="px-2 py-2 w-9">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => toggleSelectAll(e.target.checked)}
                  title="Seleziona tutti"
                  className="rounded border-slate-300"
                />
              </th>
              <th className="px-2 py-2 w-[6%]">Codice</th>
              <th className="px-2 py-2">Descrizione</th>
              {showCategoryColumn && (
                <th className="px-2 py-2 w-[8%]">Categoria</th>
              )}
              {showSupplierColumn && <th className="px-2 py-2 w-[9%]">Fornitore</th>}
              {showInternal && (
                <th className="px-2 py-2 text-right w-[8%]" title="Costo netto interno">
                  Nostro costo
                </th>
              )}
              {showClient && (
                <th className="px-2 py-2 text-center w-[5%]" title="Ricarico % (modalità automatica)">
                  Ric.%
                </th>
              )}
              {showClient && (
                <th className="px-2 py-2 text-right w-[9%]" title="Prezzo cliente ivato">
                  Prezzo cliente
                </th>
              )}
              {showClient && showInternal && <th className="px-2 py-2 text-right w-[6%]">Margine</th>}
              <th className="px-2 py-2 w-[8%]">Cons.</th>
              <th className="px-2 py-2 w-[9%]">Disp.</th>
              <th className="px-2 py-2 text-center w-[4%]" title="Da verificare">✓</th>
              <th className="px-2 py-2 w-[7%]">Fonte</th>
              <th className="px-2 py-2 w-[6%]" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => {
              const row = edits[product.id] ?? editsFromProduct(product);
              const { computed } = rowPricingState(product, row);
              const clientGrossAuto = computed.roundedCustomerPriceGross;
              const needsVerification = row.needsVerification;
              const productCategory = resolveCatalogProductCategory(product);
              const isAutoClient = row.clientPriceSource === 'auto';

              return (
                <tr
                  key={product.id}
                  className={`border-t border-slate-100 hover:bg-slate-50/50 ${
                    needsVerification ? '' : 'bg-emerald-50/30'
                  } ${selectedIds.has(product.id) ? 'bg-violet-50/40' : ''}`}
                >
                  <td className="px-2 py-1.5">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(product.id)}
                      onChange={(e) => toggleSelect(product.id, e.target.checked)}
                      className="rounded border-slate-300"
                    />
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[11px] text-slate-700 truncate" title={product.supplierCode}>
                    {product.supplierCode}
                  </td>
                  <td className="px-2 py-1.5 min-w-0">
                    <div className="font-medium text-slate-800 text-sm leading-snug truncate" title={product.name}>
                      {product.name}
                    </div>
                    {(product.collection || (!showCategoryColumn && productCategory)) && (
                      <div className="text-[10px] text-slate-500 truncate">
                        {[
                          product.collection,
                          !showCategoryColumn ? categoryLabel(productCategory) : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </td>
                  {showCategoryColumn && (
                    <td className="px-2 py-1.5 text-xs text-slate-600 whitespace-nowrap">
                      {categoryLabel(productCategory)}
                    </td>
                  )}
                  {showSupplierColumn && (
                    <td className="px-2 py-1.5 text-xs text-slate-600 truncate" title={product.supplier?.name || ''}>
                      {product.supplier?.name || '—'}
                    </td>
                  )}
                  {showInternal && (
                    <td className="px-2 py-1.5 text-right">
                      <input
                        type="text"
                        inputMode="decimal"
                        title="Costo netto interno"
                        className="w-full max-w-[5.5rem] text-right border border-slate-200 rounded-lg px-1.5 py-1 text-xs ml-auto block bg-amber-50/50 border-amber-200/80"
                        value={row.cost}
                        placeholder="€ netto"
                        onChange={(e) => updateEdit(product.id, { cost: e.target.value })}
                      />
                    </td>
                  )}
                  {showClient && (
                    <td className="px-2 py-1.5 text-center">
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={!isAutoClient}
                        title={isAutoClient ? 'Ricarico % sul costo' : 'Attivo solo in modalità automatica'}
                        className={`w-full max-w-[3.25rem] text-center border rounded-lg px-1 py-1 text-xs mx-auto block ${
                          isAutoClient
                            ? 'border-violet-200 bg-violet-50/60'
                            : 'border-slate-100 bg-slate-50 text-slate-400'
                        }`}
                        value={row.markupPercent}
                        onChange={(e) => updateEdit(product.id, { markupPercent: e.target.value })}
                      />
                    </td>
                  )}
                  {showClient && (
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-1 justify-end min-w-0">
                        {isAutoClient ? (
                          <span
                            className="text-violet-700 font-semibold text-sm whitespace-nowrap tabular-nums"
                            title="Calcolato da costo + ricarico"
                          >
                            {clientGrossAuto > 0 ? formatEuro(clientGrossAuto) : '—'}
                          </span>
                        ) : (
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            title="Prezzo cliente ivato (manuale)"
                            className="w-full max-w-[5.5rem] text-right border border-violet-300 rounded-lg px-1.5 py-1 text-xs font-semibold text-violet-800 bg-violet-50/40"
                            value={row.clientPriceGross}
                            placeholder="€ ivato"
                            onChange={(e) => updateEdit(product.id, { clientPriceGross: e.target.value })}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => toggleClientPriceMode(product)}
                          title={isAutoClient ? 'Passa a prezzo manuale' : 'Calcolo automatico da ricarico'}
                          className={`p-1 rounded-lg shrink-0 ${
                            isAutoClient
                              ? 'text-violet-600 hover:bg-violet-50'
                              : 'text-amber-700 hover:bg-amber-50'
                          }`}
                        >
                          {isAutoClient ? (
                            <Wand2 className="w-3.5 h-3.5" />
                          ) : (
                            <Pencil className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <div
                        className={`text-[10px] text-right mt-0.5 ${
                          isAutoClient ? 'text-violet-500' : 'text-amber-600'
                        }`}
                      >
                        {isAutoClient ? 'Auto' : 'Manuale'}
                      </div>
                    </td>
                  )}
                  {showClient && showInternal && (
                    <td
                      className="px-2 py-1.5 text-right text-emerald-700 text-xs whitespace-nowrap tabular-nums"
                      title="Margine netto (prezzo cliente netto − nostro costo)"
                    >
                      {formatMargin(computed.estimatedMargin)}
                    </td>
                  )}
                  <td className="px-2 py-1.5">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="gg"
                        className="w-full max-w-[3.5rem] border border-slate-200 rounded-lg px-1.5 py-1 text-xs"
                        value={row.deliveryDays}
                        onChange={(e) => updateEdit(product.id, { deliveryDays: e.target.value })}
                      />
                      <input
                        type="text"
                        placeholder="Nota"
                        title="Nota consegna"
                        className="w-full border-0 border-b border-slate-200 bg-transparent px-0 py-0.5 text-[10px] text-slate-500 focus:outline-none focus:border-emerald-300"
                        value={row.deliveryNote}
                        onChange={(e) => updateEdit(product.id, { deliveryNote: e.target.value })}
                      />
                    </div>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      className="w-full border border-slate-200 rounded-lg px-1.5 py-1 text-[11px] min-w-0"
                      value={row.availability}
                      onChange={(e) =>
                        updateEdit(product.id, {
                          availability: e.target.value as AvailabilityStatus,
                        })
                      }
                    >
                      {(Object.keys(AVAILABILITY_LABELS) as AvailabilityStatus[]).map((k) => (
                        <option key={k} value={k}>
                          {AVAILABILITY_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    <label className="inline-flex items-center justify-center cursor-pointer" title={needsVerification ? 'Da verificare' : 'Verificato'}>
                      <input
                        type="checkbox"
                        checked={needsVerification}
                        onChange={(e) =>
                          updateEdit(product.id, { needsVerification: e.target.checked })
                        }
                        className="sr-only"
                      />
                      {needsVerification ? (
                        <AlertCircle className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Check className="w-4 h-4 text-emerald-600" />
                      )}
                    </label>
                  </td>
                  <td className="px-2 py-1.5">
                    <PriceProvenanceBadge
                      provenance={product.pricing?.priceProvenance || product.pricing?.source}
                      sourceRef={product.pricing?.priceSourceRef}
                      compact
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <div className="flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        disabled={savingId === product.id}
                        onClick={() => saveRow(product)}
                        title="Salva"
                        className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-50 disabled:opacity-40"
                      >
                        {savingId === product.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === product.id || bulkDeleting}
                        onClick={() => deleteOne(product)}
                        title="Elimina dal listino"
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                      >
                        {deletingId === product.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
        </tbody>
      </DataTable>
    </div>
  );
};
