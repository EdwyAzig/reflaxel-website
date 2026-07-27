import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, PlusCircle, Truck } from 'lucide-react';
import { api } from '@cms/services/api';
import type { Order } from '@cms/types';
import type { DashboardStats } from '@cms/types/dashboard';
import type { ActionItem } from '@cms/components/dashboard/dashboardUtils';
import { buildActionItems, formatUpdatedAt, isDashboardNavTargetAvailable } from '@cms/components/dashboard/dashboardUtils';
import { useDemoPlanRevision } from '@cms/hooks/useDemoPlanRevision';
import { DashboardSkeleton, PanelSkeleton } from '@cms/components/dashboard/DashboardSkeleton';
import { DashboardKpiRow } from '@cms/components/dashboard/DashboardKpiRow';
import { DashboardActionQueue } from '@cms/components/dashboard/DashboardActionQueue';
import { DashboardSalesChart } from '@cms/components/dashboard/DashboardSalesChart';
import { DashboardOrderPipeline } from '@cms/components/dashboard/DashboardOrderPipeline';
import { DashboardDeliveriesWidget } from '@cms/components/dashboard/DashboardDeliveriesWidget';
import { DashboardRecentOrders } from '@cms/components/dashboard/DashboardRecentOrders';
import { DashboardWarehousePanel } from '@cms/components/dashboard/DashboardWarehousePanel';
import { DashboardEmailOps } from '@cms/components/dashboard/DashboardEmailOps';
import { MobileDashboard } from '@cms/components/dashboard/MobileDashboard';

interface DashboardProps {
  onNavigate: (tab: string, view?: string) => void;
  onOpenOrder: (order: Order) => void;
  isMobileLayout?: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  onOpenOrder,
  isMobileLayout = false,
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [extrasLoading, setExtrasLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback((refresh = false) => {
    if (!refresh) setLoading(true);
    if (refresh) setExtrasLoading(true);

    api
      .getDashboardStats(refresh)
      .then((core) => {
        setStats((prev) => ({
          ...core,
          catalog: refresh ? core.catalog : (prev?.catalog ?? core.catalog),
          email: refresh ? core.email : (prev?.email ?? core.email),
          purchases: {
            ...core.purchases,
            supplierFollowUps: refresh
              ? core.purchases.supplierFollowUps
              : (prev?.purchases.supplierFollowUps ?? 0),
          },
        }));
        setError(null);
      })
      .catch((e) => setError(e?.message || 'Errore caricamento dashboard'))
      .finally(() => setLoading(false));

    api
      .getDashboardExtras(refresh)
      .then((extras) => {
        setStats((prev) =>
          prev
            ? {
                ...prev,
                catalog: extras.catalog,
                email: extras.email,
                purchases: {
                  ...prev.purchases,
                  supplierFollowUps: extras.email.supplierFollowUps,
                },
              }
            : null,
        );
      })
      .catch(() => {
        // extras non bloccanti
      })
      .finally(() => setExtrasLoading(false));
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
    () => (stats ? buildActionItems(stats) : []),
    [stats, demoPlanRevision],
  );

  const handleActionClick = (item: ActionItem) => {
    onNavigate(item.filter ? `${item.tab}?filter=${item.filter}` : item.tab);
  };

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

  if (isMobileLayout) {
    return (
      <MobileDashboard
        stats={stats}
        extrasLoading={extrasLoading}
        onNavigate={onNavigate}
        onOpenOrder={onOpenOrder}
      />
    );
  }

  return (
    <div className="page-container space-y-6 md:space-y-8 page-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4">
        <div>
          <h1 className="text-2xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
            Panoramica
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
          <button type="button" onClick={() => onNavigate('orders', 'NEW_ORDER')} className="btn-primary">
            <PlusCircle size={16} />
            <span className="hidden sm:inline">Nuova Vendita</span>
            <span className="sm:hidden">+</span>
          </button>
          <button type="button" onClick={() => onNavigate('inventory')} className="btn-secondary">
            <Truck size={16} />
            <span className="hidden sm:inline">Carico DDT</span>
            <span className="sm:hidden">DDT</span>
          </button>
        </div>
      </div>

      <DashboardKpiRow stats={stats} />

      <DashboardActionQueue items={actionItems} onItemClick={handleActionClick} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="lg:col-span-2">
          <DashboardSalesChart sales={stats.sales} />
        </div>
        <DashboardOrderPipeline pipeline={stats.orders.pipeline} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <DashboardDeliveriesWidget deliveries={stats.deliveries} onNavigate={onNavigate} />
        <DashboardWarehousePanel inventory={stats.inventory} onNavigate={onNavigate} />
      </div>

      <DashboardRecentOrders
        orders={stats.orders.recent as Order[]}
        onOpenOrder={onOpenOrder}
        onViewAll={() => onNavigate('orders')}
      />

      <div className="grid grid-cols-1 gap-4 md:gap-6">
        {isDashboardNavTargetAvailable('inbox') && (
          extrasLoading ? (
            <PanelSkeleton className="h-64" />
          ) : (
            <DashboardEmailOps email={stats.email} onNavigate={onNavigate} />
          )
        )}
      </div>
    </div>
  );
};
