import React from 'react';
import { ChevronRight, ShoppingCart } from 'lucide-react';
import { DataTable } from '@cms/components/DataTable';
import type { Order } from '@cms/types';
import { ORDER_STATUS_MAP } from './dashboardUtils';
import { formatEuro } from './dashboardUtils';

interface Props {
  orders: Order[];
  onOpenOrder: (order: Order) => void;
  onViewAll: () => void;
  limit?: number;
}

export function DashboardRecentOrders({ orders, onOpenOrder, onViewAll, limit = 5 }: Props) {
  const recent = orders.slice(0, limit);

  return (
    <div className="card card-table overflow-hidden">
      <div className="px-5 py-4 flex justify-between items-center" style={{ borderBottom: '1px solid #f1f5f9' }}>
        <div className="flex items-center gap-2">
          <ShoppingCart size={18} className="text-blue-500" />
          <h3 className="font-bold text-slate-800 text-base">Ultimi ordini</h3>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs font-bold transition-colors"
        >
          Vedi tutti <ChevronRight size={13} />
        </button>
      </div>

      <div className="md:hidden divide-y divide-slate-100">
        {recent.map((order) => {
          const st = ORDER_STATUS_MAP[order.status] || {
            label: order.status,
            color: 'bg-slate-100 text-slate-600',
          };
          return (
            <button
              key={order.id}
              type="button"
              onClick={() => onOpenOrder(order)}
              className="w-full text-left px-4 py-4 active:bg-slate-50 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 text-sm">{order.orderNumber}</p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{order.clientName}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{order.date}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-slate-900 text-sm">
                    {formatEuro(order.payment?.totalAmount ?? 0)}
                  </p>
                  <span className={`inline-block mt-1.5 badge ${st.color}`}>{st.label}</span>
                </div>
              </div>
            </button>
          );
        })}
        {recent.length === 0 && (
          <div className="px-4 py-12 text-center text-slate-400 text-sm">
            <ShoppingCart size={32} className="mx-auto mb-2 opacity-30" />
            Nessun ordine recente.
          </div>
        )}
      </div>

      <div className="hidden md:block">
        <DataTable flat>
          <thead>
            <tr style={{ background: '#f8fafc' }}>
              <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ordine</th>
              <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Cliente</th>
              <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden md:table-cell">Data</th>
              <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Totale</th>
              <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">Stato</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((order) => {
              const st = ORDER_STATUS_MAP[order.status] || {
                label: order.status,
                color: 'bg-slate-100 text-slate-600',
              };
              return (
                <tr
                  key={order.id}
                  className="table-row-hover border-b border-slate-50 last:border-0 cursor-pointer"
                  onClick={() => onOpenOrder(order)}
                >
                  <td className="px-5 py-3.5">
                    <span className="font-bold text-slate-800 text-xs">{order.orderNumber}</span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 text-xs hidden sm:table-cell">{order.clientName}</td>
                  <td className="px-5 py-3.5 text-slate-400 text-xs hidden md:table-cell">{order.date}</td>
                  <td className="px-5 py-3.5 text-right font-bold text-slate-900 text-xs">
                    {formatEuro(order.payment?.totalAmount ?? 0)}
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <span className={`badge ${st.color}`}>{st.label}</span>
                  </td>
                </tr>
              );
            })}
            {recent.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-slate-400 text-sm">
                  <ShoppingCart size={32} className="mx-auto mb-2 opacity-30" />
                  Nessun ordine recente.
                </td>
              </tr>
            )}
          </tbody>
        </DataTable>
      </div>
    </div>
  );
}
