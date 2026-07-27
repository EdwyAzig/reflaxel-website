import React, { useMemo } from 'react';
import {
  ArrowDownRight, ArrowUpRight, ChevronRight, Mail, Package, PlusCircle, Truck,
} from 'lucide-react';
import type { DashboardStats } from '@cms/types/dashboard';
import type { Order } from '@cms/types';
import {
  buildActionItems,
  countUrgentActions,
  formatEuro,
  formatStockBoxes,
  formatStockSqm,
  formatUpdatedAt,
  isDashboardNavTargetAvailable,
  ORDER_STATUS_MAP,
} from './dashboardUtils';
import { useDemoPlanRevision } from '@cms/hooks/useDemoPlanRevision';
import { DashboardActionQueue } from './DashboardActionQueue';
import type { ActionItem } from './dashboardUtils';

interface Props {
  stats: DashboardStats;
  extrasLoading?: boolean;
  onNavigate: (tab: string, view?: string) => void;
  onOpenOrder: (order: Order) => void;
}

export function MobileDashboard({ stats, extrasLoading = false, onNavigate, onOpenOrder }: Props) {
  const demoPlanRevision = useDemoPlanRevision();
  const actionItems = useMemo(() => buildActionItems(stats), [stats, demoPlanRevision]);
  const urgentTotal = useMemo(() => countUrgentActions(stats), [stats, demoPlanRevision]);
  const showEmailShortcut = isDashboardNavTargetAvailable('inbox');
  const pipeline = stats.orders.pipeline;
  const todayReady = (pipeline.READY || 0) + (pipeline.SCHEDULED || 0);
  const recent = stats.orders.recent.slice(0, 3);

  const trendBadge =
    stats.sales.trendPct !== null ? (
      <span
        className={`inline-flex items-center gap-0.5 text-xs font-bold px-2 py-1 rounded-full ${
          stats.sales.trendPct >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
        }`}
      >
        {stats.sales.trendPct >= 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
        {stats.sales.trendPct >= 0 ? '+' : ''}
        {stats.sales.trendPct.toFixed(1)}%
      </span>
    ) : null;

  const handleActionClick = (item: ActionItem) => {
    onNavigate(item.filter ? `${item.tab}?filter=${item.filter}` : item.tab);
  };

  return (
    <div className="page-container space-y-5 page-enter pb-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Home</h1>
          <p className="text-slate-400 font-medium text-xs mt-0.5">
            Aggiornato alle {formatUpdatedAt(stats.updatedAt)}
          </p>
        </div>
        <button type="button" onClick={() => onNavigate('orders', 'NEW_ORDER')} className="btn-primary shrink-0">
          <PlusCircle size={16} />
          Vendita
        </button>
      </div>

      <div className="mobile-page-header rounded-2xl p-5 text-white shadow-lg">
        <p className="text-white/75 text-xs font-semibold uppercase tracking-wider">Fatturato mese</p>
        <div className="flex items-end justify-between gap-2 mt-1">
          <p className="text-3xl font-black">{formatEuro(stats.sales.thisMonthRevenue, { compact: true })}</p>
          {trendBadge}
        </div>
        <p className="text-white/75 text-xs mt-2 font-medium">
          {stats.sales.ordersThisMonth} ordini · {urgentTotal > 0 ? `${urgentTotal} azioni urgenti` : 'Tutto ok'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Crediti</p>
          <p className="text-lg font-black text-slate-900 mt-0.5">
            {formatEuro(stats.receivables.totalOpen, { compact: true })}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Stock</p>
          <p className="text-lg font-black text-slate-900 mt-0.5">
            {formatStockBoxes(stats.inventory.totalBoxes)}
          </p>
          <p className="text-[10px] text-slate-400 font-medium mt-0.5">
            {formatStockSqm(stats.inventory.totalSqm, true)}
          </p>
        </div>
      </div>

      {actionItems.length > 0 && (
        <div>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 px-0.5">Azioni urgenti</p>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x">
            {actionItems.slice(0, 8).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleActionClick(item)}
                  className={`snap-start shrink-0 flex flex-col items-center justify-center w-24 p-3 rounded-xl border border-slate-100 ${item.bg}`}
                >
                  <Icon size={18} className={item.color} />
                  <span className="text-lg font-black text-slate-900 mt-1">{item.count}</span>
                  <span className="text-[9px] font-semibold text-slate-600 text-center leading-tight mt-0.5">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Oggi</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-violet-50 rounded-xl p-3 text-center">
            <Truck size={18} className="text-violet-600 mx-auto mb-1" />
            <p className="text-xl font-black text-violet-700">{stats.deliveries.today}</p>
            <p className="text-[10px] text-violet-500 font-semibold">Consegne</p>
          </div>
          <div className="bg-indigo-50 rounded-xl p-3 text-center">
            <p className="text-xl font-black text-indigo-700">{todayReady}</p>
            <p className="text-[10px] text-indigo-500 font-semibold">Pronti / prog.</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 flex justify-between items-center border-b border-slate-100">
          <p className="font-bold text-slate-800 text-sm">Ultimi ordini</p>
          <button
            type="button"
            onClick={() => onNavigate('mobile-orders')}
            className="text-xs font-bold text-blue-600 flex items-center gap-0.5"
          >
            Tutti <ChevronRight size={12} />
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {recent.map((order) => {
            const st = ORDER_STATUS_MAP[order.status] || { label: order.status, color: '' };
            return (
              <button
                key={order.id}
                type="button"
                onClick={() => onOpenOrder(order as Order)}
                className="w-full text-left px-4 py-3 active:bg-slate-50"
              >
                <div className="flex justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900">{order.orderNumber}</p>
                    <p className="text-xs text-slate-500 truncate">{order.clientName}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-sm">{formatEuro(order.payment?.totalAmount ?? 0)}</p>
                    <span className={`text-[10px] font-bold ${st.color}`}>{st.label}</span>
                  </div>
                </div>
              </button>
            );
          })}
          {recent.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-8">Nessun ordine</p>
          )}
        </div>
      </div>

      <div className={`grid gap-3 ${showEmailShortcut ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="bg-white rounded-xl border border-slate-200 p-4 text-left active:bg-slate-50"
        >
          <Package size={20} className="text-teal-500 mb-2" />
          <p className="font-bold text-slate-900 text-sm">Inventario</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {extrasLoading
              ? 'Caricamento…'
              : stats.inventory.lowStockCount > 0
                ? `${stats.inventory.lowStockCount} stock basso`
                : `${stats.inventory.productsInStock} prodotti`}
          </p>
        </button>
        {showEmailShortcut && (
        <button
          type="button"
          onClick={() => onNavigate('inbox')}
          className="bg-white rounded-xl border border-slate-200 p-4 text-left active:bg-slate-50"
        >
          <Mail size={20} className="text-purple-500 mb-2" />
          <p className="font-bold text-slate-900 text-sm">Email</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {extrasLoading
              ? 'Caricamento…'
              : `${stats.email.toWork + stats.email.documents} da gestire`}
          </p>
        </button>
        )}
      </div>

      {actionItems.length > 4 && (
        <DashboardActionQueue items={actionItems} onItemClick={handleActionClick} />
      )}
    </div>
  );
}
