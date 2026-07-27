import React, { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Check } from 'lucide-react';
import { SupplierPricingBreakdown, SupplierPricingLine } from '@cms/types/supplierPricing';
import { api } from '@cms/services/api';
import { DataTable } from '@cms/components/DataTable';
import {
  exportClientSellCsvSingle,
  exportInternalSupplierCsvSingle,
} from '@cms/utils/supplierPricingExport';

interface SupplierPricingPanelProps {
  breakdown: SupplierPricingBreakdown | null;
  loading?: boolean;
  onBreakdownChange?: (bd: SupplierPricingBreakdown) => void;
  compact?: boolean;
}

function formatEuro(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  return `€ ${value.toFixed(2)}`;
}

function costLabel(line: SupplierPricingLine): string {
  if (line.costSource === 'excluded_tiles') return 'N/D (piastrelle)';
  if (line.costSource === 'internal_real') return `${formatEuro(line.costUnitNet)} (manuale)`;
  if (line.costSource === 'ddt_line') return `${formatEuro(line.costUnitNet)} (DDT)`;
  if (line.costUnitNet == null) return '—';
  return formatEuro(line.costUnitNet);
}

export const SupplierPricingPanel: React.FC<SupplierPricingPanelProps> = ({
  breakdown,
  loading,
  onBreakdownChange,
  compact = false,
}) => {
  const [confirmedEdits, setConfirmedEdits] = useState<Record<number, string>>({});
  const [applyingIndex, setApplyingIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!breakdown) return;
    const next: Record<number, string> = {};
    for (const line of breakdown.lines) {
      if (line.confirmedCostUnitNet != null) {
        next[line.lineIndex] = line.confirmedCostUnitNet.toFixed(2);
      } else if (line.expectedCostUnitNet != null) {
        next[line.lineIndex] = line.expectedCostUnitNet.toFixed(2);
      }
    }
    setConfirmedEdits(next);
  }, [breakdown?.id, breakdown?.lines]);

  const canEditLine = breakdown?.docType === 'purchase_request';

  const applyConfirmed = async (line: SupplierPricingLine) => {
    if (!breakdown || !line.purchaseRequestItemId) return;
    const raw = confirmedEdits[line.lineIndex];
    const value = raw != null && raw.trim() !== '' ? Number(raw.replace(',', '.')) : null;
    if (value != null && (!Number.isFinite(value) || value < 0)) return;

    setApplyingIndex(line.lineIndex);
    setError(null);
    try {
      const data = await api.updateSupplierPricingPurchaseItem(
        breakdown.id,
        line.purchaseRequestItemId,
        value,
      );
      const { commercial: _c, ...bd } = data;
      onBreakdownChange?.(bd);
    } catch (e: any) {
      setError(e?.message || 'Errore salvataggio prezzo');
    } finally {
      setApplyingIndex(null);
    }
  };

  if (loading && !breakdown) {
    return (
      <div className="flex items-center justify-center py-10 text-slate-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        Caricamento prezzi fornitore…
      </div>
    );
  }

  if (!breakdown) return null;

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs text-slate-500">Costo (netto)</p>
            <p className="text-lg font-bold text-slate-900">{formatEuro(breakdown.costTotalNet)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xs text-slate-500">Vendita suggerita (lordo)</p>
            <p className="text-lg font-bold text-slate-900">{formatEuro(breakdown.sellTotalGross)}</p>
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
          onClick={() => exportClientSellCsvSingle(breakdown)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="w-4 h-4" />
          Listino cliente
        </button>
        <button
          type="button"
          onClick={() => exportInternalSupplierCsvSingle(breakdown)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="w-4 h-4" />
          Prezzi nostri
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>
      )}

      <DataTable variant="bordered" stickyHeader className="w-full text-sm">
        <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2">Codice</th>
              <th className="px-3 py-2">Descrizione</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2 text-right">Costo netto</th>
              {canEditLine && <th className="px-3 py-2 text-right">Confermato</th>}
              <th className="px-3 py-2 text-right">Vendita sug.</th>
              <th className="px-3 py-2 text-right">Margine</th>
              {canEditLine && <th className="px-3 py-2 w-24" />}
            </tr>
          </thead>
          <tbody>
            {breakdown.lines.map((line) => (
              <tr key={line.lineIndex} className="border-t border-slate-100 hover:bg-slate-50/50">
                <td className="px-3 py-2 font-mono text-xs">{line.productCode}</td>
                <td className="px-3 py-2">
                  <div className="font-medium text-slate-800">{line.description}</div>
                  {line.isTile && <span className="text-[10px] text-amber-600 font-medium">Piastrelle</span>}
                </td>
                <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{line.quantityLabel}</td>
                <td className="px-3 py-2 text-right">{costLabel(line)}</td>
                {canEditLine && (
                  <td className="px-3 py-2 text-right">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      className="w-24 text-right border border-slate-200 rounded px-2 py-1 text-sm"
                      value={confirmedEdits[line.lineIndex] ?? ''}
                      onChange={(e) =>
                        setConfirmedEdits((prev) => ({ ...prev, [line.lineIndex]: e.target.value }))
                      }
                      disabled={line.isTile}
                    />
                  </td>
                )}
                <td className="px-3 py-2 text-right text-violet-700 font-medium">
                  {line.suggestedSellUnitGross != null ? formatEuro(line.suggestedSellUnitGross) : '—'}
                </td>
                <td className="px-3 py-2 text-right text-emerald-700">
                  {line.marginNet != null ? formatEuro(line.marginNet) : '—'}
                </td>
                {canEditLine && (
                  <td className="px-3 py-2">
                    {line.purchaseRequestItemId && (
                      <button
                        type="button"
                        disabled={applyingIndex === line.lineIndex}
                        onClick={() => applyConfirmed(line)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-40"
                      >
                        {applyingIndex === line.lineIndex ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Check className="w-3 h-3" />
                        )}
                        Salva
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
        </tbody>
      </DataTable>
    </div>
  );
};
