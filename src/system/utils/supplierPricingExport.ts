import type { SupplierPricingBreakdown, SupplierPricingLine } from '../types/supplierPricing';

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

function docTypeLabel(docType: string): string {
  if (docType === 'purchase_request') return 'Ordine fornitore';
  if (docType === 'shipment') return 'DDT';
  return 'Fattura';
}

export function exportClientSellPricingCsv(breakdowns: SupplierPricingBreakdown[], filename = 'listino_cliente_fornitori.csv') {
  const headers = [
    'Tipo',
    'Riferimento',
    'Fornitore',
    'Data',
    'Codice',
    'Descrizione',
    'Quantità',
    'Prezzo vendita suggerito (lordo)',
    'Totale vendita (lordo)',
  ];

  const rows: (string | number | null | undefined)[][] = [];
  for (const bd of breakdowns) {
    for (const line of bd.lines) {
      if (line.isTile || line.suggestedSellUnitGross == null) continue;
      const total = line.suggestedSellUnitGross * line.quantity;
      rows.push([
        docTypeLabel(bd.docType),
        bd.ref,
        bd.supplierName,
        bd.date,
        line.productCode,
        line.description,
        line.quantityLabel,
        formatMoney(line.suggestedSellUnitGross),
        formatMoney(total),
      ]);
    }
  }

  downloadCsv(filename, headers, rows);
}

export function exportInternalSupplierPricingCsv(
  breakdowns: SupplierPricingBreakdown[],
  filename = 'prezzi_interni_fornitori.csv',
) {
  const headers = [
    'Tipo',
    'Riferimento',
    'Fornitore',
    'Data',
    'Codice',
    'Descrizione',
    'Quantità',
    'Costo atteso netto',
    'Costo confermato netto',
    'Costo usato netto',
    'Vendita suggerita lorda',
    'Margine netto',
    'Margine %',
    'Fonte costo',
  ];

  const rows: (string | number | null | undefined)[][] = [];
  for (const bd of breakdowns) {
    for (const line of bd.lines) {
      rows.push([
        docTypeLabel(bd.docType),
        bd.ref,
        bd.supplierName,
        bd.date,
        line.productCode,
        line.description,
        line.quantityLabel,
        formatMoney(line.expectedCostUnitNet),
        formatMoney(line.confirmedCostUnitNet),
        formatMoney(line.costUnitNet),
        formatMoney(line.suggestedSellUnitGross),
        formatMoney(line.marginNet),
        formatPercent(line.marginPercent),
        costSourceLabel(line),
      ]);
    }
  }

  downloadCsv(filename, headers, rows);
}

function costSourceLabel(line: SupplierPricingLine): string {
  switch (line.costSource) {
    case 'confirmed':
      return 'Confermato fornitore';
    case 'expected':
      return 'Listino catalogo';
    case 'catalog':
      return 'Catalogo';
    case 'excluded_tiles':
      return 'Piastrelle N/D';
    case 'invoice_header':
      return 'Totale fattura';
    default:
      return 'Mancante';
  }
}

export function exportClientSellCsvSingle(bd: SupplierPricingBreakdown) {
  const safe = bd.ref.replace(/[^a-zA-Z0-9_-]/g, '_');
  exportClientSellPricingCsv([bd], `listino_cliente_${safe}.csv`);
}

export function exportInternalSupplierCsvSingle(bd: SupplierPricingBreakdown) {
  const safe = bd.ref.replace(/[^a-zA-Z0-9_-]/g, '_');
  exportInternalSupplierPricingCsv([bd], `prezzi_interni_${safe}.csv`);
}
