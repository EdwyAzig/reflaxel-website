import type { DashboardStats } from '@cms/types/dashboard';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle, CreditCard, FileText, Layers, Mail, Package, Truck,
} from 'lucide-react';
import { IS_WEBSITE_DEMO } from '@cms/demo/demoConfig';
import { isDemoTabHidden } from '@cms/demo/demoNavFilter';

export const ORDER_STATUS_MAP: Record<string, { label: string; color: string }> = {
  DRAFT:     { label: 'Bozza',       color: 'bg-slate-100 text-slate-600' },
  PENDING:   { label: 'In attesa',   color: 'bg-slate-100 text-slate-600' },
  CONFIRMED: { label: 'Confermato',  color: 'bg-blue-100 text-blue-700' },
  READY:     { label: 'Pronto',      color: 'bg-indigo-100 text-indigo-700' },
  SCHEDULED: { label: 'Programmato', color: 'bg-violet-100 text-violet-700' },
  DELIVERED: { label: 'Consegnato',  color: 'bg-green-100 text-green-700' },
  CLOSED:    { label: 'Chiuso',      color: 'bg-emerald-100 text-emerald-700' },
  CANCELLED: { label: 'Annullato',   color: 'bg-red-100 text-red-600' },
};

export const PIPELINE_STATUSES = [
  'CONFIRMED', 'READY', 'SCHEDULED', 'DELIVERED', 'PENDING', 'DRAFT',
] as const;

export const PIPELINE_COLORS: Record<string, string> = {
  CONFIRMED: '#3b82f6',
  READY: '#6366f1',
  SCHEDULED: '#8b5cf6',
  DELIVERED: '#22c55e',
  PENDING: '#94a3b8',
  DRAFT: '#cbd5e1',
};

export function formatEuro(value: number, opts?: { decimals?: number; compact?: boolean }) {
  const decimals = opts?.decimals ?? 2;
  if (opts?.compact && value >= 1000) {
    return `€ ${(value / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })}k`;
  }
  return `€ ${value.toLocaleString('it-IT', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatStockBoxes(boxes: number) {
  return `${boxes.toLocaleString('it-IT')} colli`;
}

export function formatStockSqm(sqm: number, compact = false) {
  if (compact && sqm >= 1000) {
    return `${(sqm / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })}k m²`;
  }
  return `${sqm.toLocaleString('it-IT', { maximumFractionDigits: 0 })} m²`;
}

export function formatMonthLabel(monthKey: string) {
  // Demo datasets can already contain localized month names.
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [year, month] = monthKey.split('-').map(Number);
  if (month < 1 || month > 12) return monthKey;
  const d = new Date(year, month - 1, 1);
  return d.toLocaleDateString('it-IT', { month: 'short', year: '2-digit' });
}

export function formatUpdatedAt(iso: string) {
  return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

/** Hide dashboard shortcuts to tabs blocked by the active demo plan. */
export function isDashboardNavTargetAvailable(tab: string): boolean {
  if (!IS_WEBSITE_DEMO) return true;
  const tabBase = tab.split('?')[0];
  return !isDemoTabHidden(tabBase);
}

export interface ActionItem {
  label: string;
  count: number;
  icon: LucideIcon;
  color: string;
  bg: string;
  tab: string;
  filter?: string;
}

export function buildActionItems(stats: DashboardStats): ActionItem[] {
  const pipeline = stats.orders.pipeline;
  const ordersToPrep = (pipeline.CONFIRMED || 0) + (pipeline.READY || 0);

  const items: ActionItem[] = [
    {
      label: 'DDT da confermare',
      count: stats.inventory.provisionalDdtCount,
      icon: Truck,
      color: 'text-amber-600',
      bg: 'bg-amber-100',
      tab: 'inventory',
    },
    {
      label: 'Ordini da preparare',
      count: ordersToPrep,
      icon: Package,
      color: 'text-blue-600',
      bg: 'bg-blue-100',
      tab: 'orders',
    },
    {
      label: 'Consegne oggi',
      count: stats.deliveries.today,
      icon: Truck,
      color: 'text-violet-600',
      bg: 'bg-violet-100',
      tab: 'logistics',
    },
    {
      label: 'Stock basso',
      count: stats.inventory.lowStockCount,
      icon: AlertTriangle,
      color: 'text-red-600',
      bg: 'bg-red-100',
      tab: 'inventory',
    },
    {
      label: 'Bancali senza pos.',
      count: stats.wms.palletsWithoutLocation,
      icon: Layers,
      color: 'text-orange-600',
      bg: 'bg-orange-100',
      tab: 'warehouse',
    },
    {
      label: 'Email da lavorare',
      count: stats.email.toWork,
      icon: Mail,
      color: 'text-purple-600',
      bg: 'bg-purple-100',
      tab: 'inbox',
    },
    {
      label: 'Documenti da import.',
      count: stats.email.documents,
      icon: FileText,
      color: 'text-indigo-600',
      bg: 'bg-indigo-100',
      tab: 'inbox',
    },
    {
      label: 'Email da classif.',
      count: stats.email.unclassified,
      icon: Mail,
      color: 'text-fuchsia-600',
      bg: 'bg-fuchsia-100',
      tab: 'inbox',
    },
    {
      label: 'Solleciti fornitore',
      count: stats.purchases.supplierFollowUps,
      icon: AlertTriangle,
      color: 'text-rose-600',
      bg: 'bg-rose-100',
      tab: 'inbox',
    },
    {
      label: 'Rate scadute',
      count: stats.payables.overdueCount,
      icon: CreditCard,
      color: 'text-red-700',
      bg: 'bg-red-100',
      tab: 'supplierinvoices',
    },
    {
      label: 'Rate mese corrente',
      count: stats.payables.thisMonthCount,
      icon: CreditCard,
      color: 'text-rose-600',
      bg: 'bg-rose-100',
      tab: 'supplierinvoices',
    },
  ];

  return items.filter((item) => item.count > 0);
}

/** Azioni operative per magazziniere/venditore (niente email, fatturato, fornitori, DDT). */
export function buildWorkerActionItems(stats: DashboardStats): ActionItem[] {
  const workerTabs = new Set(['orders', 'mobile-orders', 'logistics', 'warehouse', 'pallets']);
  return buildActionItems(stats).filter((item) => {
    const tab = item.tab.split('?')[0];
    if (tab === 'inventory') return item.label === 'Stock basso';
    return workerTabs.has(tab);
  });
}

export function countUrgentActions(stats: DashboardStats): number {
  const pipeline = stats.orders.pipeline;
  return (
    stats.inventory.provisionalDdtCount +
    (pipeline.CONFIRMED || 0) +
    (pipeline.READY || 0) +
    stats.deliveries.today +
    stats.inventory.lowStockCount +
    stats.wms.palletsWithoutLocation +
    stats.email.toWork +
    stats.email.documents +
    stats.payables.overdueCount
  );
}
