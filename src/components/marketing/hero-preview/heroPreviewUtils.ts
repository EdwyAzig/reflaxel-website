// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
export function formatEuro(value: number, opts?: { decimals?: number; compact?: boolean }) {
  const decimals = opts?.decimals ?? 2;
  if (opts?.compact && value >= 1000) {
    return `€ ${(value / 1000).toLocaleString(getIntlLocale(), { maximumFractionDigits: 1 })}k`;
  }
  return `€ ${value.toLocaleString(getIntlLocale(), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatStockBoxes(boxes: number) {
  return `${boxes.toLocaleString(getIntlLocale())} colli`;
}

export function formatStockSqm(sqm: number) {
  return `${sqm.toLocaleString(getIntlLocale(), { maximumFractionDigits: 0 })} m²`;
}

export function formatUpdatedAt(iso: string) {
  return new Date(iso).toLocaleTimeString(getIntlLocale(), { hour: '2-digit', minute: '2-digit' });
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
  DRAFT: tr("Bozza"),
  PENDING: tr("In attesa"),
  CONFIRMED: tr("Confermato"),
  READY: tr("Pronto"),
  SCHEDULED: tr("Programmato"),
  DELIVERED: tr("Consegnato"),
  CLOSED: tr("Chiuso"),
  CANCELLED: tr("Annullato"),
};

export const PIPELINE_COLORS: Record<string, string> = {
  CONFIRMED: '#3b82f6',
  READY: '#6366f1',
  SCHEDULED: '#8b5cf6',
  DELIVERED: '#22c55e',
  PENDING: '#94a3b8',
  DRAFT: '#cbd5e1',
};
