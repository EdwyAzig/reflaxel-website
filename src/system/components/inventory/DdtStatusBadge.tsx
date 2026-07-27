import React from 'react';
import type { Shipment } from '@cms/types';

const STATUS_STYLES: Record<string, string> = {
  PROVISIONAL: 'bg-amber-100 text-amber-700',
  CONFIRMED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-slate-200 text-slate-600',
};

const STATUS_LABELS: Record<string, string> = {
  PROVISIONAL: 'Provvisorio',
  CONFIRMED: 'Confermato',
  CANCELLED: 'Annullato',
};

export const DdtStatusBadge: React.FC<{ status?: Shipment['status']; size?: 'sm' | 'md' }> = ({
  status = 'PROVISIONAL',
  size = 'sm',
}) => {
  const cls = STATUS_STYLES[status] || STATUS_STYLES.PROVISIONAL;
  const label = STATUS_LABELS[status] || status;
  const sizeCls = size === 'md' ? 'text-xs px-2.5 py-1' : 'text-[10px] px-2 py-0.5';

  return (
    <span className={`${cls} ${sizeCls} font-bold rounded-full uppercase tracking-wide`}>
      {label}
    </span>
  );
};
