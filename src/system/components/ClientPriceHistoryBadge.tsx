import React from 'react';
import { Wand2, History } from 'lucide-react';
import {
  ClientPriceSuggestion,
  formatPriceHistoryBadge,
  priceTypeUnitLabel,
} from '@cms/utils/clientPriceHistory';

type Props = {
  hint: ClientPriceSuggestion;
  currentUnitPrice: number;
  priceType?: string;
  onApply: () => void;
  compact?: boolean;
};

export const ClientPriceHistoryBadge: React.FC<Props> = ({
  hint,
  currentUnitPrice,
  priceType,
  onApply,
  compact = false,
}) => {
  const unitLabel = priceTypeUnitLabel(priceType || hint.priceType);
  const differs = Math.abs((hint.unitPrice || 0) - (currentUnitPrice || 0)) > 0.01;
  const badgeText = formatPriceHistoryBadge(hint, unitLabel);

  if (differs) {
    return (
      <button
        type="button"
        onClick={onApply}
        className={`text-[10px] text-amber-700 font-bold bg-amber-50 border border-amber-200 rounded cursor-pointer hover:bg-amber-100 transition-colors flex items-center gap-1 ${
          compact ? 'px-2 py-1 w-full justify-center min-h-[36px]' : 'px-2 py-1'
        }`}
      >
        <Wand2 size={10} />
        Ripristina storico: {badgeText}
      </button>
    );
  }

  return (
    <div
      className={`text-[10px] text-emerald-700 font-medium bg-emerald-50 border border-emerald-100 rounded flex items-center gap-1 ${
        compact ? 'px-2 py-1.5 w-full justify-center' : 'px-2 py-1'
      }`}
      title="Prezzo applicato dallo storico cliente"
    >
      <History size={10} className="shrink-0" />
      <span>Storico: {badgeText}</span>
    </div>
  );
};
