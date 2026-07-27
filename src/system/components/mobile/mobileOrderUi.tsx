import React from 'react';
import { useBodyScrollLock } from '@cms/hooks/useBodyScrollLock';
import { Order } from '@cms/types';
import { getOrderFulfillment } from '@cms/utils/orderUtils';
import {
  ArrowLeft, Check, FileText, Loader2, X,
} from 'lucide-react';

export type OrderStatusKey = 'DRAFT' | 'PENDING' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED' | string;

export interface OrderStatusStyle {
  label: string;
  bg: string;
  text: string;
  dot: string;
}

export function getOrderStatusStyle(order: Order, isPaid = false): OrderStatusStyle {
  if (order.status === 'DRAFT') {
    return { label: 'PREVENTIVO', bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-400' };
  }
  if (order.status === 'PENDING') {
    return { label: 'CREATO', bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500' };
  }
  if (order.status === 'CONFIRMED') {
    if (isPaid) return { label: 'SALDATO', bg: 'bg-indigo-50', text: 'text-indigo-700', dot: 'bg-indigo-500' };
    return { label: 'CONFERMATO', bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' };
  }
  if (order.status === 'DELIVERED') {
    return { label: 'CONSEGNATO', bg: 'bg-teal-50', text: 'text-teal-700', dot: 'bg-teal-500' };
  }
  if (order.status === 'CANCELLED') {
    return { label: 'ANNULLATO', bg: 'bg-red-50', text: 'text-red-600', dot: 'bg-red-500' };
  }
  return { label: order.status, bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400' };
}

export function getOrderBalance(order: Order) {
  const totalPaid = order.payment.history?.reduce((acc, t) => acc + t.amount, 0) ?? order.payment.deposit ?? 0;
  const balance = Math.max(0, order.payment.totalAmount - totalPaid);
  const isPaid = balance <= 0.05;
  return { totalPaid, balance, isPaid };
}

export const MOBILE_ORDER_GRADIENT = 'linear-gradient(135deg, #059669 0%, #0d9488 50%, #0891b2 100%)';

interface MobilePageHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
}

export const MobilePageHeader: React.FC<MobilePageHeaderProps> = ({
  title,
  subtitle,
  onBack,
  backLabel = 'Indietro',
  rightSlot,
  children,
}) => (
  <div
    className="relative overflow-hidden shrink-0"
    style={{
      background: MOBILE_ORDER_GRADIENT,
      paddingTop: 'max(0px, env(safe-area-inset-top))',
    }}
  >
    <div className="absolute inset-0 opacity-20 pointer-events-none">
      <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/30 blur-2xl" />
      <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-white/20 blur-xl" />
    </div>
    <div className="relative px-4 pt-3 pb-5">
      {onBack && (
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-white/90 hover:text-white text-sm font-semibold mb-3 min-h-[44px] -ml-1 px-1 active:opacity-70 transition-opacity"
        >
          <ArrowLeft size={18} />
          {backLabel}
        </button>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold text-white tracking-tight leading-tight">{title}</h1>
          {subtitle && <p className="text-white/75 text-sm mt-1 font-medium">{subtitle}</p>}
        </div>
        {rightSlot}
      </div>
      {children}
    </div>
  </div>
);

interface MobileStepProgressProps {
  steps: { label: string; completed?: boolean; active?: boolean }[];
  currentLabel?: string;
}

export const MobileStepProgress: React.FC<MobileStepProgressProps> = ({ steps, currentLabel }) => (
  <div className="p-4">
    {currentLabel && (
      <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-3">{currentLabel}</p>
    )}
    <div className="flex items-start gap-0">
      {steps.map((step, idx) => (
        <React.Fragment key={idx}>
          <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all border-2 shrink-0
                ${step.completed ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-200' :
                  step.active ? 'bg-white border-emerald-500 text-emerald-600 ring-4 ring-emerald-100' :
                  'bg-slate-50 border-slate-200 text-slate-300'}`}
            >
              {step.completed ? <Check size={15} strokeWidth={3} /> : idx + 1}
            </div>
            <span className={`text-[9px] font-bold truncate w-full text-center leading-tight
              ${step.active ? 'text-emerald-700' : step.completed ? 'text-emerald-600' : 'text-slate-400'}`}>
              {step.label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div className={`h-0.5 flex-1 rounded-full mt-[1.125rem] max-w-[1.75rem] min-w-[0.5rem] ${step.completed ? 'bg-emerald-400' : 'bg-slate-200'}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  </div>
);

interface MobileBottomBarProps {
  children: React.ReactNode;
  className?: string;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({ children, className = '' }) => (
  <div
    className={`fixed left-0 right-0 z-40 bg-white/95 border-t border-slate-200 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] ${className}`}
    style={{
      bottom: 'max(var(--mobile-tab-bar-height, 0px), var(--mobile-keyboard-inset, 0px))',
      paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      WebkitBackdropFilter: 'blur(12px)',
      backdropFilter: 'blur(12px)',
      transform: 'translateZ(0)',
    }}
  >
    {children}
  </div>
);

export const MobileStatusPill: React.FC<{ style: OrderStatusStyle }> = ({ style }) => (
  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${style.bg} ${style.text}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
    {style.label}
  </span>
);

interface MobileFilterChipsProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function MobileFilterChips<T extends string>({ options, value, onChange }: MobileFilterChipsProps<T>) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
      {options.map((opt) => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all min-h-[40px] active:scale-95
            ${value === opt.value
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200'
              : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

interface MobileDetailTabsProps {
  tabs: { id: string; label: string; badge?: string; badgeColor?: string }[];
  active: string;
  onChange: (id: string) => void;
}

export const MobileDetailTabs: React.FC<MobileDetailTabsProps> = ({ tabs, active, onChange }) => (
  <div className="px-3 py-2.5 bg-white border border-slate-100 rounded-2xl shadow-sm shadow-slate-200/40 mx-1">
    <div className="flex gap-1.5 overflow-x-auto scrollbar-none" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={`shrink-0 flex-1 min-w-[4.5rem] px-3 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 min-h-[44px] active:scale-[0.98]
            ${active === tab.id
              ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-200/80'
              : 'text-slate-500 bg-slate-50 hover:bg-slate-100'}`}
        >
          {tab.label}
          {tab.badge && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${active === tab.id ? 'bg-white/25 text-white' : (tab.badgeColor || 'bg-red-100 text-red-600')}`}>
              {tab.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  </div>
);

export const MobileCard: React.FC<{ children: React.ReactNode; className?: string; onClick?: () => void }> = ({
  children,
  className = '',
  onClick,
}) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={`bg-white rounded-2xl border border-slate-100/80 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_8px_24px_rgba(15,23,42,0.04)] overflow-hidden text-left w-full ${onClick ? 'active:scale-[0.99] transition-transform' : ''} ${className}`}
    >
      {children}
    </Tag>
  );
};

export const MobileEmptyState: React.FC<{ icon?: React.ReactNode; title: string; subtitle?: string; action?: React.ReactNode }> = ({
  icon,
  title,
  subtitle,
  action,
}) => (
  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
    <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4 text-emerald-400">
      {icon || <FileText size={28} />}
    </div>
    <p className="text-lg font-bold text-slate-800">{title}</p>
    {subtitle && <p className="text-sm text-slate-500 mt-1 max-w-xs">{subtitle}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const MobilePrimaryButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'danger' | 'ghost';
  className?: string;
}> = ({ onClick, children, disabled, loading, variant = 'primary', className = '' }) => {
  const variants = {
    primary: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-200',
    danger: 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-200',
    ghost: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`w-full py-3.5 px-5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 min-h-[52px] active:scale-[0.98] transition-all disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {loading && <Loader2 size={18} className="animate-spin" />}
      {children}
    </button>
  );
};

export function orderFulfillmentNote(order: Order): string | undefined {
  const fulfillment = getOrderFulfillment(order.items);
  if (fulfillment.isPartial) {
    if ('usesSqm' in fulfillment && fulfillment.usesSqm) {
      return `${fulfillment.deliveredSqm?.toFixed(2)} mq ritirati · ${fulfillment.remainingSqm?.toFixed(2)} mq rimasti`;
    }
    return `${fulfillment.deliveredBoxes} ritirati · ${fulfillment.remainingBoxes} rimasti`;
  }
  return undefined;
}

interface MobileBottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  useBodyScrollLock(open);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-label="Chiudi"
      />
      <div
        className="relative bg-white rounded-t-3xl shadow-2xl max-h-[92dvh] flex flex-col animate-in slide-in-from-bottom duration-300"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-200" />
        </div>
        <div className="px-5 pt-2 pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
              {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-xl min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {footer && (
          <div className="shrink-0 px-5 pt-3 pb-2 border-t border-slate-100 bg-white">{footer}</div>
        )}
      </div>
    </div>
  );
};
