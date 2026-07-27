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

export function formatStockSqm(sqm: number) {
  return `${sqm.toLocaleString('it-IT', { maximumFractionDigits: 0 })} m²`;
}

export function formatUpdatedAt(iso: string) {
  return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

export const PIPELINE_STATUSES = [
  'CONFIRMED',
  'READY',
  'SCHEDULED',
  'DELIVERED',
  'PENDING',
  'DRAFT',
] as const;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Bozza',
  PENDING: 'In attesa',
  CONFIRMED: 'Confermato',
  READY: 'Pronto',
  SCHEDULED: 'Programmato',
  DELIVERED: 'Consegnato',
  CLOSED: 'Chiuso',
  CANCELLED: 'Annullato',
};

export const PIPELINE_COLORS: Record<string, string> = {
  CONFIRMED: '#3b82f6',
  READY: '#6366f1',
  SCHEDULED: '#8b5cf6',
  DELIVERED: '#22c55e',
  PENDING: '#94a3b8',
  DRAFT: '#cbd5e1',
};
