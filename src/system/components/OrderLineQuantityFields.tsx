import React from 'react';
import { Product } from '@cms/types';
import { OrderQuantityInput } from '@cms/components/OrderQuantityInput';
import {
  applyLinePricingChanges,
  getM2PerBox,
  syncOrderLineQuantities,
} from '@cms/utils/orderUtils';
import { formatItalianDecimal } from '@cms/utils/italianNumbers';

export interface OrderLineQuantityValues {
  productId?: string;
  quantityBoxes?: number;
  quantitySqm?: number;
  priceType?: string;
  billingSqm?: number;
}

interface OrderLineQuantityFieldsProps {
  line: OrderLineQuantityValues;
  product?: Product | null;
  usesSqm?: boolean;
  onChange: (line: OrderLineQuantityValues & { totalPrice?: number }) => void;
  compact?: boolean;
}

export const OrderLineQuantityFields: React.FC<OrderLineQuantityFieldsProps> = ({
  line,
  product,
  usesSqm = true,
  onChange,
  compact = false,
}) => {
  const m2PerBox = getM2PerBox(product);
  const showConversion = usesSqm && m2PerBox > 0;
  const boxes = line.quantityBoxes ?? 0;
  const sqm = line.quantitySqm ?? 0;

  const handleBoxesChange = (value: number) => {
    onChange(
      applyLinePricingChanges(line, syncOrderLineQuantities(line, 'boxes', value, m2PerBox, usesSqm)),
    );
  };

  const handleSqmChange = (value: number) => {
    onChange(
      applyLinePricingChanges(line, syncOrderLineQuantities(line, 'sqm', value, m2PerBox, usesSqm)),
    );
  };

  const labelClass = compact
    ? 'text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block'
    : 'text-xs font-bold text-slate-500 uppercase mb-1 block';
  const inputClass = compact
    ? 'w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-right outline-none focus:border-emerald-400 min-h-[48px]'
    : 'w-full border border-slate-300 rounded px-2 py-1 text-sm text-right font-bold';

  return (
    <div className="space-y-2">
      {showConversion && (
        <p className="text-xs font-bold text-blue-600 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
          {formatItalianDecimal(m2PerBox, 2, false)} mq/collo
          {boxes > 0 && (
            <span className="text-slate-600 font-medium">
              {' '}· {boxes} colli = {formatItalianDecimal(sqm, 2, false)} mq
            </span>
          )}
        </p>
      )}

      <div className={compact ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-2 items-end'}>
        <div className={compact ? '' : 'w-full max-w-[140px]'}>
          <label className={labelClass}>Colli</label>
          <OrderQuantityInput
            value={boxes}
            onChange={handleBoxesChange}
            className={inputClass}
            fractionDigits={0}
            inputMode="numeric"
            placeholder="0"
          />
          {showConversion && boxes > 0 && (
            <p className="text-[10px] text-slate-500 mt-1 text-right">
              → {formatItalianDecimal(sqm, 2, false)} mq
            </p>
          )}
        </div>

        <div className={compact ? '' : 'w-full max-w-[140px]'}>
          <label className={labelClass}>{usesSqm ? 'Mq' : 'Pz'}</label>
          <OrderQuantityInput
            value={sqm}
            onChange={handleSqmChange}
            className={inputClass}
            fractionDigits={2}
            placeholder="0"
          />
          {showConversion && sqm > 0 && (
            <p className="text-[10px] text-slate-500 mt-1 text-right">
              → {boxes} colli
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
