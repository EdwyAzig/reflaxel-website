import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface CardItem {
  id: string;
  primary: string; // main label (e.g., "Order #2024-0001")
  secondary?: string; // e.g., "Giovanni Rossi"
  tertiary?: string; // e.g., "CONFIRMED"
  meta?: Record<string, string | number | React.ReactNode>; // hidden details
  badgeColor?: string; // color class for status
  onClick?: () => void;
  actions?: React.ReactNode;
}

interface MobileCardListProps {
  items: CardItem[];
  isLoading?: boolean;
  emptyMessage?: string;
  listTitle?: string;
}

/**
 * Responsive Card List Component
 * - Mobile: Expandable cards with essential info
 * - Desktop: Table layout (parent component should handle)
 * 
 * Usage:
 * <MobileCardList 
 *   items={[{id: '1', primary: 'Order #1', secondary: 'John', meta: {date: '2024-01-01'}}]}
 *   listTitle="Orders"
 * />
 */
export const MobileCardList: React.FC<MobileCardListProps> = ({
  items,
  isLoading = false,
  emptyMessage = 'No items found',
  listTitle,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="p-4 text-center text-slate-400">
        <div className="animate-spin inline-block">⟳</div>
        <p className="mt-2 text-sm">Loading...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="p-6 md:p-12 text-center text-slate-400">
        <p className="text-base">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 md:space-y-0">
      {/* Mobile Only: Card Layout */}
      <div className="md:hidden space-y-2">
        {items.map((item) => {
          const isExpanded = expandedId === item.id;
          const hasDetails = item.meta && Object.keys(item.meta).length > 0;

          return (
            <button
              key={item.id}
              onClick={() => {
                setExpandedId(isExpanded ? null : item.id);
                item.onClick?.();
              }}
              className="w-full text-left bg-white border border-slate-200 rounded-xl overflow-hidden transition-all hover:shadow-sm hover:border-slate-300"
            >
              {/* Main Card Content */}
              <div className="p-3 flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 text-sm truncate">
                    {item.primary}
                  </p>
                  <div className="flex gap-2 items-center mt-1 flex-wrap">
                    {item.secondary && (
                      <p className="text-xs text-slate-500">{item.secondary}</p>
                    )}
                    {item.tertiary && (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.badgeColor || 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {item.tertiary}
                      </span>
                    )}
                  </div>
                </div>
                {(hasDetails || item.actions) && (
                  <ChevronDown
                    size={18}
                    className={`flex-shrink-0 text-slate-400 transition-transform ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </div>

              {/* Expanded Details */}
              {isExpanded && (hasDetails || item.actions) && (
                <div className="border-t border-slate-100 bg-slate-50 p-3 space-y-2">
                  {hasDetails && Object.entries(item.meta || {}).map(([key, value]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-slate-600 font-medium capitalize">
                        {key}:
                      </span>
                      <span className="text-slate-800 font-bold text-right">
                        {value}
                      </span>
                    </div>
                  ))}
                  {item.actions && (
                    <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-2 justify-end">
                      {item.actions}
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop: Table Layout (hidden on mobile) - rendered via renderTable prop */}
      <div className="hidden md:block">
        {/* Parent component should handle desktop table rendering */}
        <p className="text-xs text-slate-400 p-4">
          (Desktop view handled by parent component)
        </p>
      </div>
    </div>
  );
};

export default MobileCardList;
