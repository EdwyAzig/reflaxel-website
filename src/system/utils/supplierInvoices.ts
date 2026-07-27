import type { SupplierInvoice, SupplierInvoicePayment } from '../services/api';

export type SupplierInvoiceStatusFilter = 'THIS_MONTH' | 'NEXT_MONTH' | 'UPCOMING_3_MONTHS' | 'ALL' | 'UNPAID' | 'PAID' | 'OVERDUE' | 'DUE_SOON';
export type SupplierInvoiceSortKey = 'dueDate' | 'amount' | 'supplier';
export type PaymentPlanPreset = '30_60_90' | '30' | '60' | '90' | 'single' | 'custom';

export interface PaymentDraft {
  id?: string;
  label: string;
  dueDate: string;
  amount: number;
  isPaid: boolean;
  sortOrder: number;
}

export interface SupplierPaymentRow {
  paymentId: string;
  invoiceId: string;
  label: string;
  dueDate: string;
  amount: number;
  isPaid: boolean;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  notes?: string;
  installmentIndex: number;
  totalInstallments: number;
  invoiceTotal: number;
}

const CACHE_KEY = 'aldem-supplier-invoices-v2';

export const PAYMENT_PLAN_OPTIONS: { value: PaymentPlanPreset; label: string; description: string }[] = [
  { value: '30_60_90', label: '30 + 60 + 90 gg', description: 'Tre rate uguali' },
  { value: '30', label: '30 gg', description: 'Pagamento unico a 30 giorni' },
  { value: '60', label: '60 gg', description: 'Pagamento unico a 60 giorni' },
  { value: '90', label: '90 gg', description: 'Pagamento unico a 90 giorni' },
  { value: 'single', label: 'Immediato', description: 'Una rata alla data fattura' },
  { value: 'custom', label: 'Personalizzato', description: 'Aggiungi le rate manualmente' },
];

export function toDateInputValue(value: string | Date | null | undefined, fallback = ''): string {
  if (value == null || value === '') return fallback;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toISOString().split('T')[0];
}

export function startOfDay(value: Date | string): Date {
  const normalized = toDateInputValue(value);
  const d = normalized ? new Date(`${normalized}T12:00:00`) : new Date(NaN);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function startOfMonth(value: Date | string = new Date()): Date {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = new Date(`${value}T12:00:00`);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  const d = value instanceof Date
    ? new Date(value.getTime())
    : new Date(`${toDateInputValue(value)}T12:00:00`);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addCalendarMonths(base: Date | string, months: number): Date {
  const d = startOfMonth(base);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function monthDateRange(ref: Date | string): { from: string; to: string } {
  const start = startOfMonth(ref);
  const end = endOfMonth(ref);
  return { from: toDateInputValue(start), to: toDateInputValue(end) };
}

export function isPaymentDueInMonth(row: SupplierPaymentRow, ref: Date | string): boolean {
  return !row.isPaid && isSameMonth(row.dueDate, ref);
}

export function isPaymentDueNextMonth(row: SupplierPaymentRow, ref = new Date()): boolean {
  return isPaymentDueInMonth(row, addCalendarMonths(ref, 1));
}

export function isPaymentDueInUpcomingMonths(
  row: SupplierPaymentRow,
  monthCount: number,
  ref = new Date(),
): boolean {
  if (row.isPaid) return false;
  for (let i = 0; i < monthCount; i += 1) {
    if (isPaymentDueInMonth(row, addCalendarMonths(ref, i))) return true;
  }
  return false;
}

export interface MonthlyOutlookBucket {
  monthRef: string;
  label: string;
  count: number;
  amount: number;
}

/** Uscite previste per mese (solo rate non saldate), dal mese corrente in avanti. */
export function computeMonthlyOutlook(
  rows: SupplierPaymentRow[],
  monthCount = 4,
  ref = new Date(),
): MonthlyOutlookBucket[] {
  const buckets: MonthlyOutlookBucket[] = [];
  for (let i = 0; i < monthCount; i += 1) {
    const monthDate = addCalendarMonths(ref, i);
    const matched = rows.filter((row) => isPaymentDueInMonth(row, monthDate));
    buckets.push({
      monthRef: toDateInputValue(monthDate),
      label: getMonthLabel(monthDate),
      count: matched.length,
      amount: matched.reduce((sum, row) => sum + row.amount, 0),
    });
  }
  return buckets;
}

export function getReportReferenceDate(opts: {
  statusFilter: SupplierInvoiceStatusFilter;
  dueFrom?: string;
  dueTo?: string;
  now?: Date;
}): Date {
  const { statusFilter, dueFrom, dueTo, now = new Date() } = opts;
  if (dueFrom && dueTo && dueFrom.slice(0, 7) === dueTo.slice(0, 7)) {
    return startOfMonth(new Date(`${dueFrom}T12:00:00`));
  }
  if (statusFilter === 'THIS_MONTH') return startOfMonth(now);
  if (statusFilter === 'NEXT_MONTH') return addCalendarMonths(now, 1);
  return startOfMonth(now);
}

export function getReportPeriodLabel(opts: {
  statusFilter: SupplierInvoiceStatusFilter;
  dueFrom?: string;
  dueTo?: string;
}): string {
  const { statusFilter, dueFrom, dueTo } = opts;
  if (dueFrom && dueTo && dueFrom.slice(0, 7) === dueTo.slice(0, 7)) {
    return getMonthLabel(new Date(`${dueFrom}T12:00:00`));
  }
  if (statusFilter === 'THIS_MONTH') return getMonthLabel();
  if (statusFilter === 'NEXT_MONTH') return getMonthLabel(addCalendarMonths(new Date(), 1));
  if (statusFilter === 'UPCOMING_3_MONTHS') return 'Prossimi 3 mesi';
  return getMonthLabel();
}

export function computeMonthPaymentTotals(
  rows: SupplierPaymentRow[],
  ref: Date | string,
): { label: string; count: number; amount: number } {
  const monthDate = startOfMonth(ref);
  const matched = rows.filter((row) => !row.isPaid && isPaymentDueInMonth(row, monthDate));
  return {
    label: getMonthLabel(monthDate),
    count: matched.length,
    amount: matched.reduce((sum, row) => sum + row.amount, 0),
  };
}

export function endOfMonth(value: Date | string = new Date()): Date {
  const d = startOfDay(value);
  d.setMonth(d.getMonth() + 1, 0);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function isSameMonth(a: Date | string, b: Date | string = new Date()): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth();
}

export function addDays(base: string | Date, days: number, fallbackBase?: string): string {
  const normalized = toDateInputValue(base, toDateInputValue(fallbackBase || new Date()));
  if (!normalized) return toDateInputValue(new Date());
  const d = startOfDay(normalized);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function splitAmount(total: number, parts: number): number[] {
  if (parts <= 0) return [];
  const base = Math.floor((total / parts) * 100) / 100;
  const amounts = Array.from({ length: parts }, () => base);
  const assigned = amounts.reduce((sum, value) => sum + value, 0);
  amounts[parts - 1] = Math.round((total - assigned + base) * 100) / 100;
  return amounts;
}

export function buildPaymentSchedule(
  totalAmount: number,
  invoiceDate: string,
  preset: PaymentPlanPreset,
): PaymentDraft[] {
  if (!totalAmount || totalAmount <= 0) return [];

  const baseDate = toDateInputValue(invoiceDate, toDateInputValue(new Date()));
  if (!baseDate) return [];

  if (preset === 'custom') {
    return [{
      label: 'Rata 1',
      dueDate: baseDate,
      amount: totalAmount,
      isPaid: false,
      sortOrder: 0,
    }];
  }

  if (preset === 'single') {
    return [{
      label: 'Immediato',
      dueDate: baseDate,
      amount: totalAmount,
      isPaid: false,
      sortOrder: 0,
    }];
  }

  if (preset === '30' || preset === '60' || preset === '90') {
    const days = Number(preset);
    return [{
      label: `${days} gg`,
      dueDate: addDays(baseDate, days),
      amount: totalAmount,
      isPaid: false,
      sortOrder: 0,
    }];
  }

  const daysList = [30, 60, 90];
  const amounts = splitAmount(totalAmount, daysList.length);
  return daysList.map((days, index) => ({
    label: `${days} gg`,
    dueDate: addDays(baseDate, days),
    amount: amounts[index],
    isPaid: false,
    sortOrder: index,
  }));
}

export function getInvoicePayments(inv: SupplierInvoice): SupplierInvoicePayment[] {
  if (inv.payments?.length) {
    return [...inv.payments].sort((a, b) => a.sortOrder - b.sortOrder || startOfDay(a.dueDate).getTime() - startOfDay(b.dueDate).getTime());
  }
  return [{
    id: `${inv.id}-legacy`,
    invoiceId: inv.id,
    label: 'Unica rata',
    dueDate: inv.dueDate,
    amount: Number(inv.amount),
    isPaid: inv.isPaid,
    sortOrder: 0,
  }];
}

export function flattenInvoicesToPaymentRows(invoices: SupplierInvoice[]): SupplierPaymentRow[] {
  const rows: SupplierPaymentRow[] = [];

  for (const inv of invoices) {
    const payments = getInvoicePayments(inv);
    payments.forEach((payment, index) => {
      rows.push({
        paymentId: payment.id,
        invoiceId: inv.id,
        label: payment.label || `Rata ${index + 1}`,
        dueDate: payment.dueDate,
        amount: Number(payment.amount),
        isPaid: payment.isPaid,
        invoiceNumber: inv.invoiceNumber,
        supplierId: inv.supplierId,
        supplierName: inv.supplier?.name || 'Fornitore',
        notes: inv.notes,
        installmentIndex: index + 1,
        totalInstallments: payments.length,
        invoiceTotal: Number(inv.amount),
      });
    });
  }

  return rows;
}

export function isPaymentOverdue(row: SupplierPaymentRow, now = startOfDay(new Date())): boolean {
  return !row.isPaid && startOfDay(row.dueDate) < now;
}

export function isPaymentDueSoon(row: SupplierPaymentRow, now = startOfDay(new Date()), days = 7): boolean {
  if (row.isPaid) return false;
  const due = startOfDay(row.dueDate);
  const horizon = new Date(now);
  horizon.setDate(horizon.getDate() + days);
  return due >= now && due <= horizon;
}

export function isPaymentDueThisMonth(row: SupplierPaymentRow, ref = new Date()): boolean {
  return !row.isPaid && isSameMonth(row.dueDate, ref);
}

export function daysUntilDue(dueDate: string | Date, now = startOfDay(new Date())): number {
  const due = startOfDay(dueDate);
  return Math.round((due.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
}

export function formatInvoiceDate(value: string | Date): string {
  const normalized = toDateInputValue(value);
  if (!normalized) return '—';
  return new Date(`${normalized}T12:00:00`).toLocaleDateString('it-IT');
}

export function formatInvoiceAmount(amount: number): string {
  return Number(amount).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

export function getMonthLabel(ref = new Date()): string {
  return ref.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
}

export function getPaymentRowStatusLabel(row: SupplierPaymentRow, now = startOfDay(new Date())): string {
  if (row.isPaid) return 'Saldata';
  if (isPaymentOverdue(row, now)) return 'Scaduta';
  if (isPaymentDueThisMonth(row)) return 'Questo mese';
  if (isPaymentDueNextMonth(row)) return 'Prossimo mese';
  if (isPaymentDueSoon(row, now)) return 'Entro 7 gg';
  const due = startOfDay(row.dueDate);
  if (due > endOfMonth(now)) {
    return due.toLocaleDateString('it-IT', { month: 'short', year: '2-digit' });
  }
  return 'Da pagare';
}

export interface PaymentCashFlowBucket {
  label: string;
  count: number;
  amount: number;
}

export interface SupplierPaymentGroup {
  supplierName: string;
  count: number;
  amount: number;
}

export interface PaymentDueDateGroup {
  dueDate: string;
  rows: SupplierPaymentRow[];
  subtotal: number;
}

/** Prospetto uscite per il report PDF: scadute + mesi calendario (no fasce a 7 giorni). */
export function computeReportOutlookBuckets(
  rows: SupplierPaymentRow[],
  monthCount = 4,
  ref = new Date(),
  asOf = startOfDay(new Date()),
): PaymentCashFlowBucket[] {
  const anchor = startOfMonth(ref);
  const unpaid = rows.filter((row) => !row.isPaid);
  const buckets: PaymentCashFlowBucket[] = [];

  const overdue = unpaid.filter((row) => isPaymentOverdue(row, asOf));
  if (overdue.length > 0) {
    buckets.push({
      label: 'Scadute',
      count: overdue.length,
      amount: overdue.reduce((sum, row) => sum + row.amount, 0),
    });
  }

  for (let i = 0; i < monthCount; i += 1) {
    const monthDate = addCalendarMonths(anchor, i);
    const matched = unpaid.filter(
      (row) => isPaymentDueInMonth(row, monthDate) && !isPaymentOverdue(row, asOf),
    );
    if (matched.length > 0) {
      buckets.push({
        label: getMonthLabel(monthDate),
        count: matched.length,
        amount: matched.reduce((sum, row) => sum + row.amount, 0),
      });
    }
  }

  return buckets;
}

/** Raggruppa le rate non saldate per fascia temporale rispetto a oggi. */
export function computeCashFlowBuckets(
  rows: SupplierPaymentRow[],
  now = startOfDay(new Date()),
): PaymentCashFlowBucket[] {
  const unpaid = rows.filter((row) => !row.isPaid);
  const ranges: Array<{ label: string; min: number; max: number }> = [
    { label: 'Scadute', min: -9999, max: -1 },
    { label: 'Entro 7 giorni', min: 0, max: 7 },
    { label: '8 – 30 giorni', min: 8, max: 30 },
    { label: '31 – 90 giorni', min: 31, max: 90 },
    { label: 'Oltre 90 giorni', min: 91, max: 9999 },
  ];

  return ranges.map(({ label, min, max }) => {
    const matched = unpaid.filter((row) => {
      const days = daysUntilDue(row.dueDate, now);
      return days >= min && days <= max;
    });
    return {
      label,
      count: matched.length,
      amount: matched.reduce((sum, row) => sum + row.amount, 0),
    };
  }).filter((bucket) => bucket.count > 0);
}

/** Top fornitori per importo (rate non saldate). */
export function groupPaymentsBySupplier(rows: SupplierPaymentRow[], limit = 6): SupplierPaymentGroup[] {
  const map = new Map<string, { count: number; amount: number }>();
  for (const row of rows.filter((r) => !r.isPaid)) {
    const prev = map.get(row.supplierName) ?? { count: 0, amount: 0 };
    map.set(row.supplierName, { count: prev.count + 1, amount: prev.amount + row.amount });
  }
  return Array.from(map.entries())
    .map(([supplierName, data]) => ({ supplierName, ...data }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}

/** Raggruppa le rate per data di scadenza (ordine cronologico). */
export function groupPaymentsByDueDate(rows: SupplierPaymentRow[]): PaymentDueDateGroup[] {
  const groups = new Map<string, SupplierPaymentRow[]>();
  for (const row of rows) {
    const key = toDateInputValue(row.dueDate) || 'unknown';
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }
  return Array.from(groups.entries())
    .sort(([a], [b]) => startOfDay(a).getTime() - startOfDay(b).getTime())
    .map(([dueDate, groupRows]) => ({
      dueDate,
      rows: groupRows,
      subtotal: groupRows.reduce((sum, row) => sum + (row.isPaid ? 0 : row.amount), 0),
    }));
}

export function formatDaysUntilDue(dueDate: string | Date, now = startOfDay(new Date())): string {
  const days = daysUntilDue(dueDate, now);
  if (days < 0) return `${Math.abs(days)} gg fa`;
  if (days === 0) return 'Oggi';
  if (days === 1) return 'Domani';
  return `Tra ${days} gg`;
}

export function buildFilterSummaryText(opts: {
  statusFilter: SupplierInvoiceStatusFilter;
  supplierName?: string;
  dueFrom?: string;
  dueTo?: string;
  searchTerm?: string;
}): string {
  const parts: string[] = [];
  const { statusFilter, supplierName, dueFrom, dueTo, searchTerm } = opts;

  const sameMonthRange = dueFrom && dueTo && dueFrom.slice(0, 7) === dueTo.slice(0, 7);
  if (sameMonthRange) {
    parts.push(`Mese di ${getMonthLabel(new Date(`${dueFrom}T12:00:00`))}`);
  } else if (statusFilter === 'THIS_MONTH') {
    parts.push(`Mese di ${getMonthLabel()}`);
  } else if (statusFilter === 'NEXT_MONTH') {
    parts.push(`Mese di ${getMonthLabel(addCalendarMonths(new Date(), 1))}`);
  } else {
    parts.push(
      {
        THIS_MONTH: 'Rate in scadenza questo mese',
        NEXT_MONTH: 'Rate in scadenza il prossimo mese',
        UPCOMING_3_MONTHS: 'Rate nei prossimi 3 mesi',
        UNPAID: 'Tutte le rate da pagare',
        OVERDUE: 'Rate scadute',
        DUE_SOON: 'Rate in scadenza entro 7 giorni',
        ALL: 'Tutte le rate',
        PAID: 'Rate già saldate',
      }[statusFilter],
    );
    if (dueFrom) parts.push(`dal ${formatInvoiceDate(dueFrom)}`);
    if (dueTo) parts.push(`al ${formatInvoiceDate(dueTo)}`);
  }

  if (supplierName) parts.push(`Fornitore: ${supplierName}`);
  if (searchTerm?.trim()) parts.push(`Ricerca: “${searchTerm.trim()}”`);

  return parts.join(' · ');
}

export function buildPaymentReportSummary(
  rows: SupplierPaymentRow[],
  stats: {
    totalUnpaid: number;
    overdueCount: number;
    overdueAmount: number;
    nextMonthCount: number;
    nextMonthAmount: number;
  },
  reportTotal: number,
  periodLabel: string,
  now = startOfDay(new Date()),
  followingMonth?: { label: string; count: number; amount: number },
): string {
  const unpaidInReport = rows.filter((row) => !row.isPaid);
  if (unpaidInReport.length === 0) {
    return rows.length > 0
      ? 'Tutte le rate incluse nel report risultano già saldate.'
      : 'Nessuna rata corrisponde ai filtri selezionati.';
  }

  const supplierCount = new Set(unpaidInReport.map((row) => row.supplierName)).size;
  const rateLabel = unpaidInReport.length === 1 ? 'rata' : 'rate';
  const supplierLabel = supplierCount === 1 ? 'fornitore' : 'fornitori';

  const parts = [
    `Alla data del ${now.toLocaleDateString('it-IT')}, il report relativo a ${periodLabel} include ${unpaidInReport.length} ${rateLabel} da pagare, per un totale di ${formatInvoiceAmount(reportTotal)}, verso ${supplierCount} ${supplierLabel}.`,
  ];

  if (stats.overdueCount > 0) {
    parts.push(
      `Attenzione: nel portafoglio complessivo risultano ancora ${stats.overdueCount} rate scadute (${formatInvoiceAmount(stats.overdueAmount)}).`,
    );
  } else {
    parts.push('Non risultano rate scadute nel portafoglio complessivo.');
  }

  const nextOutlook = followingMonth ?? {
    label: getMonthLabel(addCalendarMonths(now, 1)),
    count: stats.nextMonthCount,
    amount: stats.nextMonthAmount,
  };
  const periodIsFollowingMonth = periodLabel.toLowerCase() === nextOutlook.label.toLowerCase();
  if (nextOutlook.count > 0 && !periodIsFollowingMonth) {
    parts.push(
      `Per ${nextOutlook.label} sono previste ${nextOutlook.count} rate per ${formatInvoiceAmount(nextOutlook.amount)}.`,
    );
  }

  return parts.join(' ');
}

export function computePaymentStats(invoices: SupplierInvoice[]) {
  const now = startOfDay(new Date());
  const rows = flattenInvoicesToPaymentRows(invoices);
  let totalUnpaid = 0;
  let totalPaid = 0;
  let overdueCount = 0;
  let overdueAmount = 0;
  let dueSoonCount = 0;
  let dueSoonAmount = 0;
  let thisMonthCount = 0;
  let thisMonthAmount = 0;
  let nextMonthCount = 0;
  let nextMonthAmount = 0;
  let upcoming3MonthsCount = 0;
  let upcoming3MonthsAmount = 0;
  let unpaidCount = 0;

  for (const row of rows) {
    if (row.isPaid) {
      totalPaid += row.amount;
      continue;
    }
    unpaidCount += 1;
    totalUnpaid += row.amount;
    if (isPaymentOverdue(row, now)) {
      overdueCount += 1;
      overdueAmount += row.amount;
    }
    if (isPaymentDueSoon(row, now)) {
      dueSoonCount += 1;
      dueSoonAmount += row.amount;
    }
    if (isPaymentDueThisMonth(row)) {
      thisMonthCount += 1;
      thisMonthAmount += row.amount;
    }
    if (isPaymentDueNextMonth(row)) {
      nextMonthCount += 1;
      nextMonthAmount += row.amount;
    }
    if (isPaymentDueInUpcomingMonths(row, 3)) {
      upcoming3MonthsCount += 1;
      upcoming3MonthsAmount += row.amount;
    }
  }

  return {
    totalUnpaid,
    totalPaid,
    overdueCount,
    overdueAmount,
    dueSoonCount,
    dueSoonAmount,
    thisMonthCount,
    thisMonthAmount,
    nextMonthCount,
    nextMonthAmount,
    upcoming3MonthsCount,
    upcoming3MonthsAmount,
    unpaidCount,
  };
}

export function filterPaymentRows(
  rows: SupplierPaymentRow[],
  opts: {
    statusFilter: SupplierInvoiceStatusFilter;
    searchTerm?: string;
    supplierFilter?: string;
    dueFrom?: string;
    dueTo?: string;
  },
): SupplierPaymentRow[] {
  const now = startOfDay(new Date());
  const { statusFilter, searchTerm = '', supplierFilter = '', dueFrom = '', dueTo = '' } = opts;

  return rows.filter((row) => {
    const overdue = isPaymentOverdue(row, now);
    const dueSoon = isPaymentDueSoon(row, now);
    const thisMonth = isPaymentDueThisMonth(row);
    const nextMonth = isPaymentDueNextMonth(row);
    const upcoming3 = isPaymentDueInUpcomingMonths(row, 3);

    if (statusFilter === 'THIS_MONTH' && !thisMonth) return false;
    if (statusFilter === 'NEXT_MONTH' && !nextMonth) return false;
    if (statusFilter === 'UPCOMING_3_MONTHS' && !upcoming3) return false;
    if (statusFilter === 'UNPAID' && row.isPaid) return false;
    if (statusFilter === 'PAID' && !row.isPaid) return false;
    if (statusFilter === 'OVERDUE' && !overdue) return false;
    if (statusFilter === 'DUE_SOON' && !dueSoon) return false;

    if (supplierFilter && row.supplierId !== supplierFilter) return false;

    if (dueFrom && startOfDay(row.dueDate) < startOfDay(dueFrom)) return false;
    if (dueTo && startOfDay(row.dueDate) > startOfDay(dueTo)) return false;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return row.invoiceNumber.toLowerCase().includes(term)
        || row.supplierName.toLowerCase().includes(term)
        || row.label.toLowerCase().includes(term)
        || row.notes?.toLowerCase().includes(term);
    }

    return true;
  });
}

export function sortPaymentRows(
  rows: SupplierPaymentRow[],
  sortKey: SupplierInvoiceSortKey,
  sortDir: 'asc' | 'desc',
): SupplierPaymentRow[] {
  const dir = sortDir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (sortKey === 'amount') return (a.amount - b.amount) * dir;
    if (sortKey === 'supplier') return a.supplierName.localeCompare(b.supplierName, 'it') * dir;
    return (startOfDay(a.dueDate).getTime() - startOfDay(b.dueDate).getTime()) * dir;
  });
}

export function paymentsDraftFromInvoice(inv: SupplierInvoice): PaymentDraft[] {
  const fallbackDate = toDateInputValue(inv.invoiceDate || inv.dueDate, toDateInputValue(new Date()));
  return getInvoicePayments(inv).map((payment, index) => ({
    id: payment.id,
    label: payment.label || `Rata ${index + 1}`,
    dueDate: toDateInputValue(payment.dueDate, fallbackDate),
    amount: Number(payment.amount),
    isPaid: payment.isPaid,
    sortOrder: payment.sortOrder ?? index,
  }));
}

export function readInvoiceCache(): SupplierInvoice[] | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY) || sessionStorage.getItem('aldem-supplier-invoices-v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeInvoiceCache(invoices: SupplierInvoice[]) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(invoices));
  } catch {
    // ignore quota errors
  }
}

export function exportPaymentRowsCsv(rows: SupplierPaymentRow[], filenamePrefix = 'scadenze_fornitori') {
  const headers = ['Stato', 'Scadenza', 'Rata', 'Fornitore', 'N. Fattura', 'Importo rata', 'Totale fattura', 'Note'];
  const now = startOfDay(new Date());
  const csvRows = rows.map((row) => {
    const overdue = isPaymentOverdue(row, now);
    const status = row.isPaid ? 'Saldata' : overdue ? 'Scaduta' : 'Da pagare';
    return [
      status,
      formatInvoiceDate(row.dueDate),
      row.label,
      row.supplierName,
      row.invoiceNumber,
      row.amount.toFixed(2),
      row.invoiceTotal.toFixed(2),
      `"${(row.notes || '').replace(/"/g, '""')}"`,
    ];
  });

  const csvContent = 'data:text/csv;charset=utf-8,'
    + headers.join(',') + '\n'
    + csvRows.map((row) => row.join(',')).join('\n');

  const link = document.createElement('a');
  link.setAttribute('href', encodeURI(csvContent));
  link.setAttribute('download', `${filenamePrefix}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Backward-compatible helpers
export function computeInvoiceStats(invoices: SupplierInvoice[]) {
  return computePaymentStats(invoices);
}

export function isInvoiceOverdue(inv: SupplierInvoice, now = startOfDay(new Date())): boolean {
  return getInvoicePayments(inv).some((payment) => !payment.isPaid && startOfDay(payment.dueDate) < now);
}

export function isInvoiceDueSoon(inv: SupplierInvoice, now = startOfDay(new Date()), days = 7): boolean {
  return getInvoicePayments(inv).some((payment) => {
    if (payment.isPaid) return false;
    const due = startOfDay(payment.dueDate);
    const horizon = new Date(now);
    horizon.setDate(horizon.getDate() + days);
    return due >= now && due <= horizon;
  });
}

export function sortInvoices(
  invoices: SupplierInvoice[],
  sortKey: SupplierInvoiceSortKey,
  sortDir: 'asc' | 'desc',
): SupplierInvoice[] {
  const dir = sortDir === 'asc' ? 1 : -1;
  return [...invoices].sort((a, b) => {
    if (sortKey === 'amount') return (Number(a.amount) - Number(b.amount)) * dir;
    if (sortKey === 'supplier') {
      return (a.supplier?.name || '').localeCompare(b.supplier?.name || '', 'it') * dir;
    }
    return (startOfDay(a.dueDate).getTime() - startOfDay(b.dueDate).getTime()) * dir;
  });
}

export function exportInvoicesCsv(invoices: SupplierInvoice[], filenamePrefix = 'scadenze_fornitori') {
  exportPaymentRowsCsv(flattenInvoicesToPaymentRows(invoices), filenamePrefix);
}
