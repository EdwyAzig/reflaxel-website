import React from 'react';
import { Order } from '@cms/types';
import { formatDisplayDate } from '@cms/utils/orderUtils';
import { ChevronRight, Calendar, Package } from 'lucide-react';
import { getOrderBalance, getOrderStatusStyle, MobileStatusPill, orderFulfillmentNote } from './mobileOrderUi';

interface MobileOrderCardProps {
  order: Order;
  onClick: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const MobileOrderCard: React.FC<MobileOrderCardProps> = ({ order, onClick, onEdit, onDelete }) => {
  const { balance, isPaid } = getOrderBalance(order);
  const status = getOrderStatusStyle(order, isPaid);
  const fulfillmentNote = orderFulfillmentNote(order);
  const pickupNote = order.delivery.method === 'PICKUP' && order.delivery.date
    ? `Ritiro entro ${formatDisplayDate(order.delivery.date)}`
    : undefined;

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-white rounded-2xl border border-slate-100 shadow-sm shadow-slate-200/40 overflow-hidden active:scale-[0.99] transition-all hover:shadow-md"
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-extrabold text-slate-900 text-base">{order.orderNumber}</span>
              <MobileStatusPill style={status} />
            </div>
            <p className="font-semibold text-slate-700 text-sm truncate">{order.clientName}</p>
            <p className="text-xs text-slate-400 mt-0.5">{order.date}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xl font-extrabold text-slate-900">€{order.payment.totalAmount.toFixed(2)}</p>
            <p className={`text-xs font-bold mt-0.5 ${isPaid ? 'text-emerald-600' : 'text-amber-600'}`}>
              {isPaid ? '✓ Saldato' : `€${balance.toFixed(2)} dovuto`}
            </p>
          </div>
        </div>

        {(pickupNote || fulfillmentNote) && (
          <div className="flex flex-wrap gap-2 mb-3">
            {pickupNote && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg">
                <Calendar size={12} /> {pickupNote}
              </span>
            )}
            {fulfillmentNote && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-lg">
                <Package size={12} /> {fulfillmentNote}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-50">
          <span className="text-xs text-slate-400 font-medium">
            {order.items.length} articol{order.items.length === 1 ? 'o' : 'i'}
          </span>
          <div className="flex items-center gap-2">
            {onEdit && (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                onKeyDown={(e) => e.key === 'Enter' && (e.stopPropagation(), onEdit())}
                className="text-xs font-bold text-blue-600 px-3 py-1.5 rounded-lg bg-blue-50"
              >
                Modifica n°
              </span>
            )}
            {onDelete && ['DRAFT', 'PENDING'].includes(order.status) && (
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                onKeyDown={(e) => e.key === 'Enter' && (e.stopPropagation(), onDelete())}
                className="text-xs font-bold text-red-600 px-3 py-1.5 rounded-lg bg-red-50"
              >
                Elimina
              </span>
            )}
            <ChevronRight size={18} className="text-slate-300" />
          </div>
        </div>
      </div>
    </button>
  );
};
