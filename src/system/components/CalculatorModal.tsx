import React, { useCallback, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { useOrganization } from '@cms/contexts/OrganizationContext';
import { usePreferences } from '@cms/contexts/PreferencesContext';
import { useBodyScrollLock } from '@cms/hooks/useBodyScrollLock';
import { Product } from '@cms/types';
import { CalculatorApplyPayload } from '@cms/utils/showroomCalculators';
import { SqmCalculatorPanel } from './calculator/SqmCalculatorPanel';
import { LinearMeterCalculatorPanel } from './calculator/LinearMeterCalculatorPanel';
import {
  CalculatorFooterState,
  CalculatorResultsFooter,
} from './calculator/CalculatorResultsFooter';

interface CalculatorModalProps {
  onClose: () => void;
  onApply?: (result: CalculatorApplyPayload) => void;
  initialProduct?: Product | null;
  applyLabel?: string;
}

type CalculatorTab = 'sqm' | 'linear';

export const CalculatorModal: React.FC<CalculatorModalProps> = ({
  onClose,
  onApply,
  initialProduct,
  applyLabel,
}) => {
  const { preferences } = usePreferences();
  const { commercial } = useOrganization();
  const [activeTab, setActiveTab] = useState<CalculatorTab>('sqm');
  const [footerState, setFooterState] = useState<CalculatorFooterState>({
    mode: 'sqm',
    vatRate: commercial.defaultVat,
    discountPercent: 0,
  });
  const [applyPayload, setApplyPayload] = useState<CalculatorApplyPayload | null>(null);

  const defaultVat = commercial.defaultVat;
  const defaultSqmWastePercent = commercial.defaultSqmTolerance;
  const defaultMlWastePercent = commercial.defaultMlTolerance;

  useBodyScrollLock(true);

  const handleFooterChange = useCallback((state: CalculatorFooterState, payload?: CalculatorApplyPayload) => {
    setFooterState(state);
    if (payload) setApplyPayload(payload);
  }, []);

  const handleApply = () => {
    if (applyPayload && onApply) {
      onApply(applyPayload);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end md:justify-center p-0 md:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
      <button
        type="button"
        className="absolute inset-0 md:hidden"
        onClick={onClose}
        aria-label="Chiudi calcolatore"
      />
      <div
        className="relative bg-white w-full md:max-w-2xl md:mx-auto max-h-[92dvh] md:max-h-[90dvh] shadow-2xl flex flex-col overflow-hidden rounded-t-3xl md:rounded-2xl ring-1 ring-slate-900/5 animate-in slide-in-from-bottom md:slide-in-from-bottom-0 duration-300"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        {/* Mobile drag handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0 md:hidden">
          <div className="w-10 h-1 rounded-full bg-slate-200" />
        </div>

        <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-3 text-slate-800 min-w-0">
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg shrink-0">
              <Calculator size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-lg leading-tight truncate">Calcolatore Showroom</h3>
              <p className="text-[11px] text-slate-500 font-medium">Preventivo rapido m² e metri lineari</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
            aria-label="Chiudi calcolatore"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-4 md:px-6 pt-3 shrink-0">
          <div className="flex rounded-xl bg-slate-100 p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('sqm')}
              className={`flex-1 py-3 px-3 rounded-lg text-sm font-bold transition-colors min-h-[44px] active:scale-[0.98] ${
                activeTab === 'sqm'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Metri Quadri
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('linear')}
              className={`flex-1 py-3 px-3 rounded-lg text-sm font-bold transition-colors min-h-[44px] active:scale-[0.98] ${
                activeTab === 'linear'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Metri Lineari
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 md:px-6 py-4">
          {activeTab === 'sqm' ? (
            <SqmCalculatorPanel
              defaultVat={defaultVat}
              defaultWastePercent={defaultSqmWastePercent}
              initialProduct={initialProduct}
              onFooterChange={handleFooterChange}
              onApplyReady={onApply ? setApplyPayload : undefined}
            />
          ) : (
            <LinearMeterCalculatorPanel
              defaultVat={defaultVat}
              defaultWastePercent={defaultMlWastePercent}
              onFooterChange={handleFooterChange}
              onApplyReady={onApply ? setApplyPayload : undefined}
            />
          )}
        </div>

        <CalculatorResultsFooter
          state={footerState}
          onClose={onClose}
          onApply={onApply ? handleApply : undefined}
          applyLabel={applyLabel}
        />
      </div>
    </div>
  );
};
