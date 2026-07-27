import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { OrderQuantityInput } from '@cms/components/OrderQuantityInput';

interface MobileQuantityStepperProps {
  value: number | string;
  onChange: (value: string) => void;
  onCommit?: (value: number) => void;
  onDecrement: () => void;
  onIncrement: () => void;
  incrementDisabled?: boolean;
  isMaxed?: boolean;
  unitSelect?: React.ReactNode;
  label?: string;
  fractionDigits?: number;
  conversionHint?: string;
}

export const MobileQuantityStepper: React.FC<MobileQuantityStepperProps> = ({
  value,
  onChange,
  onCommit,
  onDecrement,
  onIncrement,
  incrementDisabled,
  isMaxed,
  unitSelect,
  label = 'Quantità',
  fractionDigits = 4,
  conversionHint,
}) => {
  const numericValue = typeof value === 'number' ? value : (Number(String(value).replace(',', '.')) || 0);

  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">{label}</p>
      <div className="flex items-stretch gap-2">
        <div
          className={`flex items-center flex-1 border-2 rounded-xl bg-white overflow-hidden min-h-[48px]
          ${isMaxed ? 'border-red-300 ring-2 ring-red-100' : 'border-emerald-200'}`}
        >
          <button
            type="button"
            onClick={onDecrement}
            className="w-12 shrink-0 flex items-center justify-center text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100 transition-colors border-r border-emerald-100 min-h-[48px]"
            aria-label="Diminuisci quantità"
          >
            <Minus size={18} strokeWidth={3} />
          </button>
          <div className="relative flex-1 min-w-0">
            <OrderQuantityInput
              value={numericValue}
              onChange={(v) => {
                onCommit?.(v);
                onChange(String(v));
              }}
              className={`w-full h-12 text-center text-base font-extrabold outline-none bg-white ${isMaxed ? 'text-red-600' : 'text-emerald-700'}`}
              fractionDigits={fractionDigits}
            />
            {isMaxed && (
              <span className="absolute -top-1 right-1 bg-red-500 text-white text-[8px] px-1.5 py-0.5 rounded font-bold shadow-sm">
                MAX
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onIncrement}
            disabled={incrementDisabled}
            className={`w-12 shrink-0 flex items-center justify-center transition-colors border-l border-emerald-100 min-h-[48px]
            ${incrementDisabled
              ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
              : 'text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'}`}
            aria-label="Aumenta quantità"
          >
            <Plus size={18} strokeWidth={3} />
          </button>
        </div>
        {unitSelect}
      </div>
      {conversionHint && (
        <p className="text-xs font-bold text-blue-600 mt-2 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
          {conversionHint}
        </p>
      )}
    </div>
  );
};
