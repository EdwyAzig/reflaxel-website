import type { OrderPricingBreakdown, OrderPricingLine } from '../types/orderPricing';
import { isClientExportableLine } from './orderPricingAnalysis';

function csvEscape(value: string | number | null | undefined): string {
  if (value == null) return '';
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const csvContent =
    'data:text/csv;charset=utf-8,\uFEFF' +
    headers.join(',') +
    '\n' +
    rows.map((row) => row.map(csvEscape).join(',')).join('\n');

  const link = document.createElement('a');
  link.setAttribute('href', encodeURI(csvContent));
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function formatMoney(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '';
  return v.toFixed(2);
}

function formatPercent(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return '';
  return `${v.toFixed(1)}%`;
}

export function exportClientPricingCsv(breakdowns: OrderPricingBreakdown[], filename = 'prezzi_cliente.csv') {
  const headers = [
    'Ordine',
    'Data',
    'Cliente',
    'Codice',
    'Descrizione',
    'Formato',
    'Quantità',
    'Tipo prezzo',
    'Prezzo unitario',
    'Totale riga',
  ];

  const rows: (string | number | null | undefined)[][] = [];
  for (const bd of breakdowns) {
    for (const line of bd.lines) {
      if (!isClientExportableLine(line)) continue;
      rows.push([
        bd.orderNumber,
        bd.date,
        bd.clientName,
        line.productCode,
        line.description,
        line.format,
        line.quantityLabel,
        line.priceType,
        formatMoney(line.orderUnitPrice),
        formatMoney(line.orderTotalPrice),
      ]);
    }
  }

  downloadCsv(filename, headers, rows);
}

export function exportInternalPricingCsv(breakdowns: OrderPricingBreakdown[], filename = 'prezzi_interni.csv') {
  const headers = [
    'Ordine',
    'Data',
    'Cliente',
    'Codice',
    'Descrizione',
    'Fornitore',
    'Quantità',
    'Tipo prezzo',
    'Costo unit. netto',
    'Costo tot. netto',
    'Suggerito lordo',
    'Prezzo ordine',
    'Totale riga',
    'Margine netto',
    'Margine %',
    'Note',
  ];

  const rows: (string | number | null | undefined)[][] = [];
  for (const bd of breakdowns) {
    for (const line of bd.lines) {
      rows.push([
        bd.orderNumber,
        bd.date,
        bd.clientName,
        line.productCode,
        line.description,
        line.supplierName || '',
        line.quantityLabel,
        line.priceType,
        formatMoney(line.costUnitNet),
        formatMoney(line.costTotalNet),
        formatMoney(line.suggestedUnitPriceGross),
        formatMoney(line.orderUnitPrice),
        formatMoney(line.orderTotalPrice),
        formatMoney(line.marginNet),
        formatPercent(line.marginPercent),
        internalLineNote(line),
      ]);
    }
  }

  downloadCsv(filename, headers, rows);
}

function internalLineNote(line: OrderPricingLine): string {
  if (line.costSource === 'excluded_tiles') return 'Piastrelle — costo N/D';
  if (line.lineStatus === 'tbd') return 'Prezzo da confermare';
  if (line.lineStatus === 'omaggio') return 'Omaggio';
  if (line.lineStatus === 'hidden') return 'Prezzo nascosto al cliente';
  if (line.costSource === 'missing') return 'Costo fornitore non disponibile';
  if (line.costSource === 'inventory_only') return 'Solo inventario — senza listino fornitore';
  return '';
}

export function exportClientPricingCsvSingle(breakdown: OrderPricingBreakdown) {
  const safeNum = breakdown.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
  exportClientPricingCsv([breakdown], `prezzi_cliente_${safeNum}.csv`);
}

export function exportInternalPricingCsvSingle(breakdown: OrderPricingBreakdown) {
  const safeNum = breakdown.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
  exportInternalPricingCsv([breakdown], `prezzi_interni_${safeNum}.csv`);
}
