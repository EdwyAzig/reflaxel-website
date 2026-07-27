import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Check, Wand2 } from 'lucide-react';
import { Order } from '@cms/types';
import { OrderPricingBreakdown, OrderPricingLine } from '@cms/types/orderPricing';
import { api } from '@cms/services/api';
import { applyLinePricingChanges } from '@cms/utils/orderUtils';
import {
  exportClientPricingCsvSingle,
  exportInternalPricingCsvSingle,
} from '@cms/utils/orderPricingExport';
import { DataTable } from '@cms/components/DataTable';

interface OrderPricingPanelProps {
  order: Order;
  breakdown?: OrderPricingBreakdown | null;
  loading?: boolean;
  onBreakdownChange?: (breakdown: OrderPricingBreakdown) => void;
  onUpdateOrder: (order: Order) => void;
  compact?: boolean;
}

function formatEuro(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return `€ ${value.toFixed(2)}`;
}

function costLabel(line: OrderPricingLine): string {
  if (line.costSource === 'excluded_tiles') return 'N/D (piastrelle)';
  if (line.costUnitNet == null) return '—';
  return formatEuro(line.costUnitNet);
}

export const OrderPricingPanel: React.FC<OrderPricingPanelProps> = ({
  order,
  breakdown: externalBreakdown,
  loading: externalLoading,
  onBreakdownChange,
  onUpdateOrder,
  compact = false,
}) => {
  const [internalBreakdown, setInternalBreakdown] = useState<OrderPricingBreakdown | null>(null);
  const [loading, setLoading] = useState(false);
  const [applyingIndex, setApplyingIndex] = useState<number | null>(null);
  const [suggestedEdits, setSuggestedEdits] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);

  const breakdown = externalBreakdown ?? internalBreakdown;
  const isLoading = externalLoading ?? loading;

  const loadBreakdown = useCallback(async () => {
    if (externalBreakdown != null) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getOrderPricingBreakdown(order.id);
      const { commercial: _c, ...bd } = data;
      setInternalBreakdown(bd);
      onBreakdownChange?.(bd);
    } catch (e: any) {
      setError(e?.message || 'Errore caricamento analisi prezzi');
    } finally {
      setLoading(false);
    }
  }, [order.id, externalBreakdown, onBreakdownChange]);

  useEffect(() => {
    if (!externalBreakdown) {
      loadBreakdown();
    }
  }, [externalBreakdown, loadBreakdown]);

  useEffect(() => {
    if (!breakdown) return;
    const next: Record<number, string> = {};
    for (const line of breakdown.lines) {
      if (line.suggestedUnitPriceGross != null) {
        next[line.lineIndex] = line.suggestedUnitPriceGross.toFixed(2);
      }
    }
    setSuggestedEdits(next);
  }, [breakdown?.orderId, breakdown?.lines]);

  const getSuggestedValue = (line: OrderPricingLine): number | null => {
    const raw = suggestedEdits[line.lineIndex];
    if (raw == null || raw.trim() === '') return line.suggestedUnitPriceGross;
    const n = Number(raw.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  };

  const applySuggestedToLine = async (line: OrderPricingLine) => {
    const suggested = getSuggestedValue(line);
    if (suggested == null || suggested <= 0) return;

    setApplyingIndex(line.lineIndex);
    setError(null);
    try {
      const items = [...order.items];
      const current = { ...items[line.lineIndex] };
      const priceType = current.priceType === 'TBD' ? 'PZ' : (current.priceType || 'PZ');
      const updated = applyLinePricingChanges(current, {
        unitPrice: suggested,
        priceType: priceType === 'OMAGGIO' ? 'PZ' : priceType,
      });
      items[line.lineIndex] = updated;

      const result = await api.updateOrder(order.id, { items });
      onUpdateOrder(result.order);

      const refreshed = await api.getOrderPricingBreakdown(order.id);
      const { commercial: _c, ...bd } = refreshed;
      setInternalBreakdown(bd);
      onBreakdownChange?.(bd);
    } catch (e: any) {
      setError(e?.message || 'Errore applicazione prezzo');
    } finally {
      setApplyingIndex(null);
    }
  };

  const applyAllSuggested = async () => {
    if (!breakdown) return;
    const targets = breakdown.lines.filter(
      (l) =>
        (l.lineStatus === 'tbd' || l.orderUnitPrice <= 0) &&
        getSuggestedValue(l) != null &&
        (getSuggestedValue(l) ?? 0) > 0,
    );
    if (!targets.length) return;
    if (!window.confirm(`Applicare i prezzi suggeriti a ${targets.length} righe?`)) return;

    let workingOrder = order;
    for (const line of targets) {
      const suggested = getSuggestedValue(line);
      if (suggested == null || suggested <= 0) continue;
      const items = [...workingOrder.items];
      const current = { ...items[line.lineIndex] };
      const priceType = current.priceType === 'TBD' ? 'PZ' : (current.priceType || 'PZ');
      items[line.lineIndex] = applyLinePricingChanges(current, {
        unitPrice: suggested,
        priceType: priceType === 'OMAGGIO' ? 'PZ' : priceType,
      });
      const result = await api.updateOrder(workingOrder.id, { items });
      workingOrder = result.order;
      onUpdateOrder(result.order);
    }

    const refreshed = await api.getOrderPricingBreakdown(order.id);
    const { commercial: _c, ...bd } = refreshed;
    setInternalBreakdown(bd);
    onBreakdownChange?.(bd);
  };

  const applicableCount = useMemo(() => {
    if (!breakdown) return 0;
    return breakdown.lines.filter(
      (l) =>
        (l.lineStatus === 'tbd' || l.orderUnitPrice <= 0) &&
        getSuggestedValue(l) != null &&
        (getSuggestedValue(l) ?? 0) > 0,
    ).length;
  }, [breakdown, suggestedEdits]);

  if (isLoading && !breakdown) {
    return (
      <div className="flex items-center justify-center py-10 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        Caricamento analisi prezzi…
      </div>
    );
  }

  if (error && !breakdown) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!breakdown) return null;

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs text-slate-500">Totale vendita</p>
            <p className="text-lg font-bold text-slate-900">{formatEuro(breakdown.sellTotal)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs text-slate-500">Costo coperto (netto)</p>
            <p className="text-lg font-bold text-slate-900">{formatEuro(breakdown.costTotalNet)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs text-slate-500">Margine stimato</p>
            <p className="text-lg font-bold text-emerald-700">{formatEuro(breakdown.marginNet)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs text-slate-500">Righe senza costo</p>
            <p className="text-lg font-bold text-amber-700">{breakdown.linesWithoutCost}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => exportClientPricingCsvSingle(breakdown)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="w-4 h-4" />
          Prezzi cliente
        </button>
        <button
          type="button"
          onClick={() => exportInternalPricingCsvSingle(breakdown)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="w-4 h-4" />
          Prezzi nostri
        </button>
        {applicableCount > 0 && (
          <button
            type="button"
            onClick={applyAllSuggested}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-600 text-sm font-medium text-white hover:bg-violet-700"
          >
            <Wand2 className="w-4 h-4" />
            Applica tutti i suggeriti ({applicableCount})
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <DataTable variant="bordered" stickyHeader className="w-full text-sm">
        <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2">Codice</th>
              <th className="px-3 py-2">Descrizione</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Fornitore</th>
              <th className="px-3 py-2 text-right">Costo unit.</th>
              <th className="px-3 py-2 text-right">Suggerito</th>
              <th className="px-3 py-2 text-right">Prezzo ordine</th>
              <th className="px-3 py-2 text-right">Margine</th>
              <th className="px-3 py-2 w-24" />
            </tr>
          </thead>
          <tbody>
            {breakdown.lines.map((line) => (
              <tr key={line.lineIndex} className="border-t border-slate-100 hover:bg-slate-50/50">
                <td className="px-3 py-2 font-mono text-xs">{line.productCode}</td>
                <td className="px-3 py-2">
                  <div className="font-medium text-slate-800">{line.description}</div>
                  {line.isTile && (
                    <span className="text-[10px] text-amber-600 font-medium">Piastrelle</span>
                  )}
                </td>
                <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{line.quantityLabel}</td>
                <td className="px-3 py-2 text-slate-600">{line.supplierName || '—'}</td>
                <td className="px-3 py-2 text-right text-slate-700">{costLabel(line)}</td>
                <td className="px-3 py-2 text-right">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-24 text-right border border-slate-200 rounded px-2 py-1 text-sm"
                    value={suggestedEdits[line.lineIndex] ?? ''}
                    onChange={(e) =>
                      setSuggestedEdits((prev) => ({ ...prev, [line.lineIndex]: e.target.value }))
                    }
                    disabled={line.costSource === 'excluded_tiles' && !line.suggestedUnitPriceGross}
                  />
                </td>
                <td className="px-3 py-2 text-right font-medium">
                  {line.lineStatus === 'tbd' ? (
                    <span className="text-amber-600">TBD</span>
                  ) : (
                    formatEuro(line.orderUnitPrice)
                  )}
                </td>
                <td className="px-3 py-2 text-right text-emerald-700">
                  {line.marginNet != null ? formatEuro(line.marginNet) : '—'}
                </td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    disabled={applyingIndex === line.lineIndex || getSuggestedValue(line) == null}
                    onClick={() => applySuggestedToLine(line)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-40"
                    title="Applica prezzo suggerito alla riga ordine"
                  >
                    {applyingIndex === line.lineIndex ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                    Applica
                  </button>
                </td>
              </tr>
            ))}
        </tbody>
      </DataTable>
    </div>
  );
};
