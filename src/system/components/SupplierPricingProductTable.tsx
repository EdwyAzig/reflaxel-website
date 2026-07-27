import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import type { CatalogProduct } from '@cms/types/catalog';
import { api } from '@cms/services/api';
import { DataTable } from '@cms/components/DataTable';
import { computePricing, formatEuro, pricingFromProduct } from '@cms/utils/catalogPricing';

interface SupplierPricingProductTableProps {
  supplierId: string;
  searchTerm?: string;
}

function formatMargin(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return `€ ${value.toFixed(2)}`;
}

export const SupplierPricingProductTable: React.FC<SupplierPricingProductTableProps> = ({
  supplierId,
  searchTerm = '',
}) => {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [costEdits, setCostEdits] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await api.getCatalogProducts({ supplierId });
      setProducts(rows);
      const next: Record<string, string> = {};
      for (const p of rows) {
        const cost = p.pricing?.internalRealCost;
        if (cost != null && cost > 0) next[p.id] = String(cost);
      }
      setCostEdits(next);
    } catch (e: any) {
      setError(e?.message || 'Errore caricamento prodotti');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.supplierCode.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.collection || '').toLowerCase().includes(q),
    );
  }, [products, searchTerm]);

  const saveCost = async (product: CatalogProduct) => {
    const raw = costEdits[product.id];
    const internalRealCost =
      raw != null && raw.trim() !== '' ? Number(raw.replace(',', '.')) : null;
    if (internalRealCost != null && (!Number.isFinite(internalRealCost) || internalRealCost < 0)) return;

    setSavingId(product.id);
    setError(null);
    try {
      const base = pricingFromProduct(product);
      const computed = computePricing({
        ...base,
        internalRealCost: internalRealCost ?? undefined,
      });
      await api.updateCatalogProductPricing(product.id, {
        ...product.pricing,
        internalRealCost,
        netPurchasePrice: computed.netPurchasePrice,
        suggestedCustomerPrice: computed.suggestedCustomerPrice,
        source: 'manual',
      });
      await loadProducts();
    } catch (e: any) {
      setError(e?.message || 'Errore salvataggio costo');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        Caricamento listino…
      </div>
    );
  }

  if (!filtered.length) {
    return (
      <div className="text-center py-16 text-slate-500 text-sm">
        Nessun prodotto in catalogo per questo fornitore.
        <br />
        <span className="text-xs">Importa il listino fornitore dal modulo Catalogo.</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>
      )}
      <DataTable variant="bordered" stickyHeader className="w-full text-sm">
        <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2">Codice</th>
              <th className="px-3 py-2">Descrizione</th>
              <th className="px-3 py-2 text-right">Costo acquisto</th>
              <th className="px-3 py-2 text-right">Vendita sug.</th>
              <th className="px-3 py-2 text-right">Margine</th>
              <th className="px-3 py-2 w-20" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => {
              const input = pricingFromProduct(product);
              const raw = costEdits[product.id];
              const draftCost =
                raw != null && raw.trim() !== '' ? Number(raw.replace(',', '.')) : null;
              const costValue =
                draftCost != null && draftCost > 0
                  ? draftCost
                  : input.internalRealCost != null && input.internalRealCost > 0
                    ? input.internalRealCost
                    : null;
              const computed = computePricing({
                ...input,
                netPurchasePrice: costValue ?? input.netPurchasePrice,
                internalRealCost: costValue ?? undefined,
              });
              const sellGross = computed.suggestedCustomerPriceGross;
              const marginNet = computed.estimatedMargin;

              return (
                <tr key={product.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                  <td className="px-3 py-2 font-mono text-xs">{product.supplierCode}</td>
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-800">{product.name}</div>
                    {product.collection && (
                      <div className="text-[10px] text-slate-500">{product.collection}</div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="w-28 text-right border border-slate-200 rounded px-2 py-1 text-sm ml-auto block"
                      value={costEdits[product.id] ?? ''}
                      placeholder="€ netto"
                      onChange={(e) =>
                        setCostEdits((prev) => ({ ...prev, [product.id]: e.target.value }))
                      }
                    />
                  </td>
                  <td className="px-3 py-2 text-right text-violet-700 font-medium">
                    {sellGross > 0 ? formatEuro(sellGross) : '—'}
                  </td>
                  <td className="px-3 py-2 text-right text-emerald-700">{formatMargin(marginNet)}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      disabled={savingId === product.id}
                      onClick={() => saveCost(product)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-40"
                    >
                      {savingId === product.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Check className="w-3 h-3" />
                      )}
                      Salva
                    </button>
                  </td>
                </tr>
              );
            })}
        </tbody>
      </DataTable>
    </div>
  );
};
