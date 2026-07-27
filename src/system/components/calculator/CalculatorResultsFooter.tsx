import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import {
  LinearSaleTotals,
  SqmSaleTotals,
  buildLinearCopyText,
  buildSqmCopyText,
} from '@cms/utils/showroomCalculators';

export interface CalculatorFooterState {
  mode: 'sqm' | 'linear';
  sqm?: SqmSaleTotals;
  linear?: LinearSaleTotals;
  vatRate: number;
  discountPercent: number;
}

interface CalculatorResultsFooterProps {
  state: CalculatorFooterState;
  onClose: () => void;
  onApply?: () => void;
  applyLabel?: string;
}

export const CalculatorResultsFooter: React.FC<CalculatorResultsFooterProps> = ({
  state,
  onClose,
  onApply,
  applyLabel = 'Applica alla riga',
}) => {
  const [detailOpen, setDetailOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyText =
    state.mode === 'sqm' && state.sqm
      ? buildSqmCopyText(state.sqm, state.vatRate, state.discountPercent)
      : state.mode === 'linear' && state.linear
        ? buildLinearCopyText(state.linear, state.vatRate, state.discountPercent)
        : '';

  const handleCopy = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const billingTotal =
    state.mode === 'sqm'
      ? state.sqm?.pricing.billing.totalWithVat ?? 0
      : state.linear?.pricing.billing.totalWithVat ?? 0;

  const materialsTotal =
    state.mode === 'sqm'
      ? state.sqm?.pricing.materials.totalWithVat ?? 0
      : state.linear?.pricing.materials.totalWithVat ?? 0;

  const hasResults = billingTotal > 0 || materialsTotal > 0;

  return (
    <div
      className="shrink-0 border-t border-slate-200 bg-white"
      style={{
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        marginBottom: 'var(--mobile-keyboard-inset, 0px)',
      }}
    >
      <div className="px-4 md:px-6 pt-3 space-y-3">
        {hasResults ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Preventivo cliente</p>
                <p className="text-2xl font-black text-emerald-800 mt-0.5">
                  € {billingTotal.toFixed(2)}
                </p>
                <p className="text-[10px] text-emerald-600/80 mt-0.5">Su mq/ml richiesti</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Materiali da ordinare</p>
                <p className="text-2xl font-black text-slate-800 mt-0.5">
                  € {materialsTotal.toFixed(2)}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">Su colli/pezzi arrotondati</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDetailOpen((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-slate-500 py-1 min-h-[44px]"
            >
              <span>Dettaglio calcolo</span>
              {detailOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {detailOpen && state.mode === 'sqm' && state.sqm && (
              <div className="text-xs text-slate-600 space-y-1.5 pb-1">
                <div className="flex justify-between">
                  <span>Mq richiesti</span>
                  <span className="font-bold">{state.sqm.requestedSqm.toFixed(2)} m²</span>
                </div>
                <div className="flex justify-between">
                  <span>Mq con sfrido</span>
                  <span className="font-bold">{state.sqm.sqmWithWaste.toFixed(2)} m²</span>
                </div>
                <div className="flex justify-between">
                  <span>Colli necessari</span>
                  <span className="font-bold">{state.sqm.totalBoxes}</span>
                </div>
                <div className="flex justify-between">
                  <span>Mq effettivi</span>
                  <span className="font-bold">{state.sqm.actualSqm.toFixed(2)} m²</span>
                </div>
                <div className="flex justify-between border-t border-dashed border-slate-200 pt-1.5">
                  <span>Imponibile cliente</span>
                  <span className="font-bold">€ {state.sqm.pricing.billing.discountedGross.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Imponibile materiali</span>
                  <span className="font-bold">€ {state.sqm.pricing.materials.discountedGross.toFixed(2)}</span>
                </div>
              </div>
            )}

            {detailOpen && state.mode === 'linear' && state.linear && (
              <div className="text-xs text-slate-600 space-y-1.5 pb-1">
                <div className="flex justify-between">
                  <span>ML richiesti</span>
                  <span className="font-bold">{state.linear.ml.toFixed(2)} ml</span>
                </div>
                <div className="flex justify-between">
                  <span>ML con sfrido</span>
                  <span className="font-bold">{state.linear.mlWithWaste.toFixed(2)} ml</span>
                </div>
                <div className="flex justify-between">
                  <span>Aste arrotondate</span>
                  <span className="font-bold">{state.linear.piecesRounded}</span>
                </div>
                {state.linear.spareBars > 0 && (
                  <div className="flex justify-between">
                    <span>Scorta stanze</span>
                    <span className="font-bold">+{state.linear.spareBars} aste</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Pezzi totali</span>
                  <span className="font-bold">{state.linear.piecesNeeded}</span>
                </div>
                <div className="flex justify-between">
                  <span>ML effettivi</span>
                  <span className="font-bold">{state.linear.actualMl.toFixed(2)} ml</span>
                </div>
                <div className="flex justify-between border-t border-dashed border-slate-200 pt-1.5">
                  <span>Imponibile cliente</span>
                  <span className="font-bold">€ {state.linear.pricing.billing.discountedGross.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Imponibile materiali</span>
                  <span className="font-bold">€ {state.linear.pricing.materials.discountedGross.toFixed(2)}</span>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-400 text-center py-2">Inserisci i dati per vedere il preventivo</p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!copyText}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl border-2 border-slate-200 text-slate-700 font-bold min-h-[52px] active:scale-[0.98] transition-all disabled:opacity-40"
          >
            {copied ? <Check size={18} className="text-emerald-600" /> : <Copy size={18} />}
            {copied ? 'Copiato!' : 'Copia preventivo'}
          </button>
          {onApply ? (
            <button
              type="button"
              onClick={onApply}
              disabled={!hasResults}
              className="flex-1 py-3.5 rounded-xl bg-emerald-600 text-white font-bold min-h-[52px] active:scale-[0.98] transition-all disabled:opacity-40 shadow-lg shadow-emerald-600/20"
            >
              {applyLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 rounded-xl bg-slate-900 text-white font-bold min-h-[52px] active:scale-[0.98] transition-all"
            >
              Chiudi
            </button>
          )}
        </div>
        {onApply && (
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 text-sm font-bold text-slate-400 min-h-[44px]"
          >
            Annulla
          </button>
        )}
      </div>
    </div>
  );
};
