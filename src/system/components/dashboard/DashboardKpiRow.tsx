import React from 'react';
import { ArrowDownRight, ArrowUpRight, Package, ShoppingCart, TrendingDown, Users } from 'lucide-react';
import type { DashboardStats } from '@cms/types/dashboard';
import { formatEuro, formatStockBoxes, formatStockSqm, isDashboardNavTargetAvailable } from './dashboardUtils';
import { useDemoPlanRevision } from '@cms/hooks/useDemoPlanRevision';

interface Props {
  stats: DashboardStats;
}

export function DashboardKpiRow({ stats }: Props) {
  useDemoPlanRevision();
  const { sales, receivables, inventory, payables } = stats;

  const trendBadge =
    sales.trendPct !== null
      ? {
          label: `${sales.trendPct >= 0 ? '+' : ''}${sales.trendPct.toFixed(1)}%`,
          positive: sales.trendPct >= 0,
        }
      : null;

  const payablesBadge =
    payables.overdueCount > 0
      ? { label: `${payables.overdueCount} scadute`, positive: false }
      : payables.dueSoonCount > 0
        ? { label: `${payables.dueSoonCount} in scadenza`, positive: false }
        : null;

  const receivablesBadge =
    receivables.overdueCount > 0
      ? { label: `${receivables.overdueCount} in ritardo`, positive: false }
      : null;

  const stockBadge =
    inventory.lowStockCount > 0
      ? { label: `${inventory.lowStockCount} sotto scorta`, positive: false }
      : null;

  const cards = [
    {
      label: 'Fatturato mese',
      sub: `${sales.ordersThisMonth} ordini · media ${formatEuro(sales.avgOrderValue)}`,
      value: formatEuro(sales.thisMonthRevenue),
      icon: ShoppingCart,
      accent: 'kpi-blue',
      iconBg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      badge: trendBadge,
    },
    {
      label: 'Crediti clienti',
      sub: receivables.overdueCount > 0 ? 'Saldo aperto su ordini' : 'Incassi pendenti',
      value: formatEuro(receivables.totalOpen),
      icon: Users,
      accent: receivables.totalOpen > 0 ? 'kpi-amber' : 'kpi-green',
      iconBg: receivables.totalOpen > 0 ? 'bg-amber-50' : 'bg-green-50',
      iconColor: receivables.totalOpen > 0 ? 'text-amber-600' : 'text-green-600',
      badge: receivablesBadge,
    },
    {
      label: 'Stock magazzino',
      sub: `${formatStockSqm(inventory.totalSqm)} · ${inventory.productsInStock} referenze`,
      value: formatStockBoxes(inventory.totalBoxes),
      icon: Package,
      accent: inventory.lowStockCount > 0 ? 'kpi-amber' : 'kpi-teal',
      iconBg: inventory.lowStockCount > 0 ? 'bg-amber-50' : 'bg-teal-50',
      iconColor: inventory.lowStockCount > 0 ? 'text-amber-600' : 'text-teal-600',
      badge: stockBadge,
    },
    {
      label: 'Debiti fornitori',
      sub: `${payables.unpaidCount} rate aperte`,
      value: formatEuro(payables.totalUnpaid),
      icon: TrendingDown,
      accent: payables.totalUnpaid > 0 ? 'kpi-red' : 'kpi-green',
      iconBg: payables.totalUnpaid > 0 ? 'bg-red-50' : 'bg-green-50',
      iconColor: payables.totalUnpaid > 0 ? 'text-red-600' : 'text-green-600',
      badge: payablesBadge,
      tab: 'supplierinvoices',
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
                <span
                  className={`flex items-center gap-0.5 text-xs font-bold px-2 py-1 rounded-full ${
                    kpi.badge.positive ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                  }`}
                >
                  {kpi.badge.positive ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                  {kpi.badge.label}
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
