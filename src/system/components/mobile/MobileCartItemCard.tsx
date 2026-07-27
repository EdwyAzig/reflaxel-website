import React from 'react';
import { AlertTriangle, Calculator, Trash2 } from 'lucide-react';
import { Product } from '@cms/types';
import { MobileCard } from './mobileOrderUi';
import { MobileQuantityStepper } from './MobileQuantityStepper';
import { ClientPriceSuggestion, isSuggestablePriceType } from '@cms/utils/clientPriceHistory';
import { ClientPriceHistoryBadge } from '@cms/components/ClientPriceHistoryBadge';
import { OrderReorderHandle } from '@cms/components/OrderReorderHandle';
import { OrderQuantityInput } from '@cms/components/OrderQuantityInput';
import { formatItalianDecimal } from '@cms/utils/italianNumbers';
import { getM2PerBox } from '@cms/utils/orderUtils';

export interface MobileCartItem {
  productId: string;
  productCode: string;
  description: string;
  format?: string;
  quantityBoxes: number;
  quantitySqm: number;
  unitPrice: number;
  totalPrice?: number;
  priceType?: 'MQ' | 'PZ' | 'COLLO' | 'MANUAL' | 'OMAGGIO' | 'TBD';
  hidePrice?: boolean;
  inputMode: 'SQM' | 'BOXES' | 'MANUAL';
  inputValue: number | string;
}

interface MobileCartItemCardProps {
  index: number;
  item: MobileCartItem;
  product?: Product;
  error?: string;
  priceHistoryHint?: ClientPriceSuggestion;
  onUpdate: (changes: Partial<MobileCartItem>) => void;
  onAdjustQuantity: (delta: number) => void;
  onRemove: () => void;
  onOpenCalculator?: () => void;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  isDragOver?: boolean;
  dropTargetProps?: React.HTMLAttributes<HTMLDivElement>;
}

const priceTypeLabel: Record<string, string> = {
  MQ: '€/mq',
  PZ: '€/pz',
  COLLO: '€/collo',
  MANUAL: 'Tot. fisso',
  OMAGGIO: 'Omaggio',
  TBD: 'Da definire',
};

export const MobileCartItemCard: React.FC<MobileCartItemCardProps> = ({
  index,
  item,
  product,
  error,
  priceHistoryHint,
  onUpdate,
  onAdjustQuantity,
  onRemove,
  onOpenCalculator,
  dragHandleProps,
  isDragOver,
  dropTargetProps,
}) => {
  const isMaxed = Boolean(
    product && product.boxesInStock > 0 && item.quantityBoxes >= product.boxesInStock,
  );
  const stockLabel = product?.boxesInStock === 0 ? 'Nuovo' : `${product?.boxesInStock ?? '—'} colli`;
  const stockTone = product?.boxesInStock === 0 ? 'amber' : product && product.boxesInStock <= 3 ? 'amber' : 'slate';
  const m2PerBox = getM2PerBox(product);
  const usesSqm = item.inputMode === 'SQM' || item.quantitySqm !== item.quantityBoxes;
  const conversionHint = usesSqm && m2PerBox > 0
    ? item.inputMode === 'BOXES' && item.quantityBoxes > 0
      ? `${item.quantityBoxes} colli = ${formatItalianDecimal(item.quantitySqm, 2, false)} mq (${formatItalianDecimal(m2PerBox, 2, false)} mq/collo)`
      : `${formatItalianDecimal(m2PerBox, 2, false)} mq/collo`
    : undefined;

  const renderTotal = () => {
    if (item.priceType === 'OMAGGIO') {
      return <span className="text-green-600 font-extrabold text-sm">OMAGGIO</span>;
    }
    if (item.priceType === 'TBD') {
      return <span className="text-amber-600 font-extrabold text-sm">DA DEFINIRE</span>;
    }
    return (
      <span className="text-emerald-700 font-extrabold text-lg">
        € {typeof item.totalPrice === 'number' ? item.totalPrice.toFixed(2) : '0.00'}
      </span>
    );
  };

  return (
    <div
      className={`transition-all ${isDragOver ? 'ring-2 ring-blue-400 ring-offset-2 rounded-2xl' : ''}`}
      {...dropTargetProps}
    >
    <MobileCard className="p-4">
      <div className="flex items-start gap-3 mb-3">
        {dragHandleProps && <OrderReorderHandle className="mt-1" {...dragHandleProps} />}
        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-extrabold shrink-0">
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-extrabold text-slate-900 text-base">{item.productCode}</p>
            {item.format && (
              <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-lg border border-slate-200">
                {item.format}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600 leading-snug mt-0.5 line-clamp-2">{item.description}</p>
          {error && (
            <p className="flex items-center gap-1 text-red-500 text-xs font-bold mt-1.5">
              <AlertTriangle size={12} /> {error}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="p-2.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          aria-label="Rimuovi articolo"
        >
          <Trash2 size={18} />
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <span
          className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border
            ${stockTone === 'amber'
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-slate-50 text-slate-600 border-slate-100'}`}
        >
          Stock: {stockLabel}
        </span>
        <span className="text-xs font-bold text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
          {item.quantityBoxes} colli · {typeof item.quantitySqm === 'number' ? item.quantitySqm.toFixed(2) : item.quantitySqm} m²
        </span>
      </div>

      <div className="space-y-2">
        <MobileQuantityStepper
          value={item.inputValue}
          onChange={() => {}}
          onCommit={(v) => onUpdate({ inputValue: v })}
          onDecrement={() => onAdjustQuantity(-1)}
          onIncrement={() => onAdjustQuantity(1)}
          incrementDisabled={isMaxed}
          isMaxed={isMaxed}
          fractionDigits={item.inputMode === 'BOXES' ? 0 : 2}
          conversionHint={conversionHint}
          unitSelect={
            <select
              className="bg-white text-sm font-bold text-slate-700 py-3 px-3 border-2 border-slate-200 rounded-xl outline-none min-h-[48px] min-w-[88px] shadow-sm"
              value={item.inputMode}
              onChange={(e) => onUpdate({ inputMode: e.target.value as MobileCartItem['inputMode'] })}
              disabled={item.quantitySqm === item.quantityBoxes}
            >
              <option value="BOXES">Colli</option>
              {item.quantitySqm !== item.quantityBoxes && <option value="SQM">Mq</option>}
            </select>
          }
        />
        {onOpenCalculator && item.priceType === 'MQ' && (
          <button
            type="button"
            onClick={onOpenCalculator}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-emerald-200 bg-emerald-50 text-emerald-700 font-bold text-sm min-h-[48px] active:scale-[0.98] transition-transform"
          >
            <Calculator size={16} />
            Calcola mq e colli
          </button>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Prezzo</p>
        <div className="flex items-stretch gap-2">
          <div className="relative flex-1 min-w-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">€</span>
            <OrderQuantityInput
              value={item.unitPrice ?? 0}
              onChange={(v) => onUpdate({ unitPrice: v })}
              className={`w-full border-2 rounded-xl pl-8 pr-3 py-3 font-extrabold text-base outline-none min-h-[48px]
                ${item.priceType === 'MANUAL'
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-800 focus:border-emerald-400'}`}
              fractionDigits={2}
              placeholder="0.00"
            />
          </div>
          <select
            className="bg-slate-50 border-2 border-slate-200 rounded-xl py-3 px-2 text-sm font-bold text-slate-700 outline-none min-h-[48px] max-w-[120px]"
            value={item.priceType || 'MQ'}
            onChange={(e) => onUpdate({ priceType: e.target.value as MobileCartItem['priceType'] })}
          >
            <option value="MQ">€/mq</option>
            <option value="PZ">€/pz</option>
            <option value="COLLO">€/collo</option>
            <option value="MANUAL">Tot. fisso</option>
            <option value="OMAGGIO">Omaggio</option>
            <option value="TBD">Da definire</option>
          </select>
        </div>

        {priceHistoryHint && isSuggestablePriceType(item.priceType) && (
          <div className="mt-2">
            <ClientPriceHistoryBadge
              hint={priceHistoryHint}
              currentUnitPrice={item.unitPrice || 0}
              priceType={item.priceType}
              onApply={() => onUpdate({ unitPrice: priceHistoryHint.unitPrice })}
              compact
            />
          </div>
        )}

        <div className="flex items-center justify-between mt-3 gap-3">
          <label className="flex items-center gap-2 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              className="rounded text-emerald-600 focus:ring-emerald-500 w-5 h-5"
              checked={item.hidePrice || false}
              onChange={(e) => onUpdate({ hidePrice: e.target.checked })}
            />
            <span className="text-xs font-bold text-slate-500">Nascondi prezzo al cliente</span>
          </label>
          <div className="text-right shrink-0">
            {renderTotal()}
            <p className="text-[10px] text-slate-400 font-medium">{priceTypeLabel[item.priceType || 'MQ']}</p>
          </div>
        </div>
      </div>
    </MobileCard>
    </div>
  );
};
