import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Clock, Layers, Package, PlusCircle, ScanLine, Truck,
} from 'lucide-react';
import { api } from '@cms/services/api';
import type { Order } from '@cms/types';
import type { DashboardStats } from '@cms/types/dashboard';
import type { ActionItem } from '@cms/components/dashboard/dashboardUtils';
import {
  buildWorkerActionItems,
  formatStockBoxes,
  formatStockSqm,
  formatUpdatedAt,
  isDashboardNavTargetAvailable,
} from '@cms/components/dashboard/dashboardUtils';
import { useDemoPlanRevision } from '@cms/hooks/useDemoPlanRevision';
import { DashboardSkeleton } from '@cms/components/dashboard/DashboardSkeleton';
import { DashboardActionQueue } from '@cms/components/dashboard/DashboardActionQueue';
import { DashboardOrderPipeline } from '@cms/components/dashboard/DashboardOrderPipeline';
import { DashboardDeliveriesWidget } from '@cms/components/dashboard/DashboardDeliveriesWidget';
import { DashboardWarehousePanel } from '@cms/components/dashboard/DashboardWarehousePanel';
import { DashboardRecentOrders } from '@cms/components/dashboard/DashboardRecentOrders';

interface WorkerDashboardProps {
  onNavigate: (tab: string, view?: string) => void;
  onOpenOrder: (order: Order) => void;
  isMobileLayout?: boolean;
}

function WorkerKpiRow({ stats }: { stats: DashboardStats }) {
  useDemoPlanRevision();
  const pipeline = stats.orders.pipeline;
  const ordersToPrep = (pipeline.CONFIRMED || 0) + (pipeline.READY || 0);

  const cards = [
    {
      label: 'Stock magazzino',
      value: formatStockBoxes(stats.inventory.totalBoxes),
      sub: `${formatStockSqm(stats.inventory.totalSqm)} · ${stats.inventory.productsInStock} referenze`,
      icon: Package,
      accent: stats.inventory.lowStockCount > 0 ? 'kpi-amber' : 'kpi-teal',
      iconBg: stats.inventory.lowStockCount > 0 ? 'bg-amber-50' : 'bg-teal-50',
      iconColor: stats.inventory.lowStockCount > 0 ? 'text-amber-600' : 'text-teal-600',
      badge: stats.inventory.lowStockCount > 0
        ? `${stats.inventory.lowStockCount} sotto scorta`
        : null,
    },
    {
      label: 'Ordini da preparare',
      value: String(ordersToPrep),
      sub: 'Confermati e pronti',
      icon: Layers,
      accent: ordersToPrep > 0 ? 'kpi-blue' : 'kpi-green',
      iconBg: ordersToPrep > 0 ? 'bg-blue-50' : 'bg-green-50',
      iconColor: ordersToPrep > 0 ? 'text-blue-600' : 'text-green-600',
      badge: null,
    },
    {
      label: 'Consegne oggi',
      value: String(stats.deliveries.today),
      sub: `${stats.deliveries.thisWeek} questa settimana`,
      icon: Truck,
      accent: stats.deliveries.today > 0 ? 'kpi-violet' : 'kpi-green',
      iconBg: stats.deliveries.today > 0 ? 'bg-violet-50' : 'bg-green-50',
      iconColor: stats.deliveries.today > 0 ? 'text-violet-600' : 'text-green-600',
      badge: null,
    },
    {
      label: 'Bancali senza pos.',
      value: String(stats.wms.palletsWithoutLocation),
      sub: 'Da posizionare in magazzino',
      icon: AlertTriangle,
      accent: stats.wms.palletsWithoutLocation > 0 ? 'kpi-amber' : 'kpi-green',
      iconBg: stats.wms.palletsWithoutLocation > 0 ? 'bg-amber-50' : 'bg-green-50',
      iconColor: stats.wms.palletsWithoutLocation > 0 ? 'text-amber-600' : 'text-green-600',
      badge: null,
      tab: 'warehouse',
    },
  ].filter((card) => !('tab' in card) || isDashboardNavTargetAvailable(card.tab));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
      {cards.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div key={kpi.label} className={`kpi-card ${kpi.accent} p-6 cursor-default`}>
            <div className="flex justify-between items-start mb-4">
              <div className={`p-2.5 ${kpi.iconBg} ${kpi.iconColor} rounded-xl`}>
                <Icon size={22} />
              </div>
              {kpi.badge && (
                <span className="text-xs font-bold px-2 py-1 rounded-full bg-amber-50 text-amber-600">
                  {kpi.badge}
                </span>
              )}
            </div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">{kpi.label}</p>
            <p className="text-2xl md:text-3xl font-black text-slate-900 mt-1 leading-tight">{kpi.value}</p>
            <p className="text-xs text-slate-400 mt-1 font-medium">{kpi.sub}</p>
          </div>
        );
      })}
    </div>
  );
}

export const WorkerDashboard: React.FC<WorkerDashboardProps> = ({
  onNavigate,
  onOpenOrder,
  isMobileLayout = false,
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback((refresh = false) => {
    if (!refresh) setLoading(true);
    api
      .getDashboardStats(refresh)
      .then((core) => {
        setStats(core);
        setError(null);
      })
      .catch((e) => setError(e?.message || 'Errore caricamento dashboard'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStats();
    const onVisible = () => {
      if (document.visibilityState === 'visible') loadStats(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [loadStats]);

  const demoPlanRevision = useDemoPlanRevision();

  const actionItems = useMemo(
    () => (stats ? buildWorkerActionItems(stats) : []),
    [stats, demoPlanRevision],
  );

  const handleActionClick = (item: ActionItem) => {
    onNavigate(item.filter ? `${item.tab}?filter=${item.filter}` : item.tab);
  };

  const orderTab = isMobileLayout ? 'mobile-orders' : 'orders';

  if (loading && !stats) return <DashboardSkeleton />;

  if (error || !stats) {
    return (
      <div className="page-container page-enter">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <p className="font-bold text-red-700">{error || 'Dati non disponibili'}</p>
          <button type="button" onClick={() => loadStats(true)} className="btn-secondary mt-4">
            Riprova
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container space-y-6 md:space-y-8 page-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4">
        <div>
          <h1 className="text-2xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
            Operativo
          </h1>
          <p className="text-slate-400 font-medium text-sm mt-0.5 flex items-center gap-2 flex-wrap">
            <span>
              {new Date().toLocaleDateString('it-IT', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-300">
              <Clock size={12} />
              agg. {formatUpdatedAt(stats.updatedAt)}
            </span>
          </p>
        </div>
        <div className="flex gap-2 md:gap-3 flex-wrap">
          <button type="button" onClick={() => onNavigate(orderTab, 'NEW_ORDER')} className="btn-primary">
            <PlusCircle size={16} />
            <span className="hidden sm:inline">Nuova Vendita</span>
            <span className="sm:hidden">Vendita</span>
          </button>
          {isDashboardNavTargetAvailable('warehouse') && (
          <button type="button" onClick={() => onNavigate('warehouse')} className="btn-secondary">
            <ScanLine size={16} />
            Scanner
          </button>
          )}
          <button type="button" onClick={() => onNavigate('logistics')} className="btn-secondary">
            <Truck size={16} />
            Logistica
          </button>
        </div>
      </div>

      <WorkerKpiRow stats={stats} />

      {actionItems.length > 0 && (
        <DashboardActionQueue items={actionItems} onItemClick={handleActionClick} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="lg:col-span-2">
          <DashboardDeliveriesWidget deliveries={stats.deliveries} onNavigate={onNavigate} />
        </div>
        <DashboardOrderPipeline pipeline={stats.orders.pipeline} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <DashboardWarehousePanel inventory={stats.inventory} onNavigate={onNavigate} />
        <DashboardRecentOrders
          orders={stats.orders.recent as Order[]}
          onOpenOrder={onOpenOrder}
          onViewAll={() => onNavigate(orderTab)}
        />
      </div>
    </div>
  );
};
