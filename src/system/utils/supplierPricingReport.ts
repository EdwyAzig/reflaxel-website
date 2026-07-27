import type { CatalogProduct } from '../types/catalog';
import {
  AVAILABILITY_LABELS,
  type AvailabilityStatus,
  categoryLabel,
  groupProductsByCategory,
  PRICING_CATEGORY_ORDER,
  resolveCatalogProductCategory,
} from './catalogCategory';
import {
  computePricing,
  formatEuro,
  pricingFromProduct,
  resolveInternalRealCost,
} from './catalogPricing';
import type { ListinoCategoryFilter } from './supplierPricingCategoryExport';

export type SupplierPricingReportVariant = 'boss_worksheet' | 'internal_comparison' | 'client_listino';

export interface PricingReportRow {
  code: string;
  name: string;
  collection: string;
  supplier: string;
  category: string;
  internalCost: number | null;
  suggestedGross: number | null;
  clientGross: number | null;
  margin: number | null;
  delivery: string;
  availability: string;
}

export type PricingReportItem =
  | { kind: 'section'; label: string; count: number }
  | { kind: 'row'; row: PricingReportRow };

export const REPORT_VARIANT_LABELS: Record<SupplierPricingReportVariant, string> = {
  boss_worksheet: 'Costo nostro + prezzo capo',
  internal_comparison: 'Costo e prezzo suggerito',
  client_listino: 'Solo prezzi clienti',
};

export const REPORT_VARIANT_DESCRIPTIONS: Record<SupplierPricingReportVariant, string> = {
  boss_worksheet:
    'Solo il nostro costo netto, con colonna vuota per annotare il prezzo di vendita a mano.',
  internal_comparison:
    'Confronto tra costo interno, prezzo cliente suggerito (da ricarico) e margine stimato.',
  client_listino:
    'Listino commerciale per i clienti: codice, descrizione e prezzo lordo, senza costi interni.',
};

/** Righe tabella — prima pagina (ha anche il riepilogo). */
export const PRICING_REPORT_FIRST_PAGE_ROWS = 20;
/** Righe tabella — pagine successive (solo intestazione compatta). */
export const PRICING_REPORT_CONTINUATION_ROWS = 32;
/** Se la coda del report ha così poche righe prodotto, resta sulla pagina precedente. */
export const PRICING_REPORT_MIN_ORPHAN_ROWS = 3;

/** @deprecated Usa paginatePricingReportRows */
export const PRICING_REPORT_ROWS_PER_PAGE = PRICING_REPORT_CONTINUATION_ROWS;

function formatDelivery(product: CatalogProduct): string {
  const days = product.pricing?.deliveryLeadDays;
  const note = product.pricing?.deliveryNote?.trim();
  if (days != null && days > 0) return note ? `${days} gg — ${note}` : `${days} gg`;
  return note || '—';
}

function categoryLabelForProduct(
  product: CatalogProduct,
  filter: ListinoCategoryFilter,
): string {
  if (filter !== 'ALL') return categoryLabel(filter);
  return categoryLabel(resolveCatalogProductCategory(product));
}

export function buildPricingReportRows(
  products: CatalogProduct[],
  categoryFilter: ListinoCategoryFilter,
): PricingReportRow[] {
  return products.map((p) => buildPricingReportRow(p, categoryFilter));
}

function buildPricingReportRow(
  product: CatalogProduct,
  categoryFilter: ListinoCategoryFilter,
): PricingReportRow {
  const p = product;
  const computed = computePricing(pricingFromProduct(p));
  const cost = resolveInternalRealCost(p);
  const clientGross =
    computed.effectiveCustomerPriceGross > 0 ? computed.effectiveCustomerPriceGross : null;
  const suggestedGross =
    computed.roundedCustomerPriceGross > 0 ? computed.roundedCustomerPriceGross : null;
  const margin =
    cost != null && clientGross != null
      ? computed.estimatedMargin
      : null;

  return {
    code: p.supplierCode,
    name: p.name,
    collection: p.collection || '—',
    supplier: p.supplier?.name || '—',
    category: categoryLabelForProduct(p, categoryFilter),
    internalCost: cost,
    suggestedGross,
    clientGross,
    margin,
    delivery: formatDelivery(p),
    availability:
      AVAILABILITY_LABELS[(p.pricing?.availabilityStatus as AvailabilityStatus) || 'UNKNOWN'],
  };
}

/** Raggruppa per categoria quando il filtro è «tutti i prodotti». */
export function buildPricingReportItems(
  products: CatalogProduct[],
  categoryFilter: ListinoCategoryFilter,
): PricingReportItem[] {
  if (categoryFilter !== 'ALL') {
    return buildPricingReportRows(products, categoryFilter).map((row) => ({ kind: 'row', row }));
  }

  const grouped = groupProductsByCategory(products);
  const items: PricingReportItem[] = [];

  for (const cat of PRICING_CATEGORY_ORDER) {
    const prods = grouped.get(cat);
    if (!prods?.length) continue;
    items.push({ kind: 'section', label: categoryLabel(cat), count: prods.length });
    for (const p of prods) {
      items.push({ kind: 'row', row: buildPricingReportRow(p, 'ALL') });
    }
  }

  return items;
}

export function countPricingReportRows(items: PricingReportItem[]): number {
  return items.filter((item) => item.kind === 'row').length;
}

export function paginateReportRows<T>(rows: T[], pageSize = PRICING_REPORT_CONTINUATION_ROWS): T[][] {
  if (!rows.length) return [[]];
  const pages: T[][] = [];
  for (let i = 0; i < rows.length; i += pageSize) {
    pages.push(rows.slice(i, i + pageSize));
  }
  return pages;
}

function pricingReportPageSize(pageIndex: number): number {
  return pageIndex === 0 ? PRICING_REPORT_FIRST_PAGE_ROWS : PRICING_REPORT_CONTINUATION_ROWS;
}

function countReportDataRows(items: PricingReportItem[]): number {
  return items.filter((item) => item.kind === 'row').length;
}

/** Evita pagine quasi vuote (1–3 righe prodotto) unite alla pagina precedente. */
function absorbTinyTailPages(pages: PricingReportItem[][]): PricingReportItem[][] {
  const result = pages.map((page) => [...page]);
  while (result.length > 1) {
    const last = result[result.length - 1];
    const tailRows = countReportDataRows(last);
    if (tailRows > 0 && tailRows <= PRICING_REPORT_MIN_ORPHAN_ROWS) {
      result[result.length - 2] = [...result[result.length - 2], ...last];
      result.pop();
    } else {
      break;
    }
  }
  return result.length ? result : [[]];
}

function paginateWithOrphanGuard<T>(
  items: T[],
  countTailUnits: (slice: T[]) => number,
): T[][] {
  if (!items.length) return [[]];

  const pages: T[][] = [];
  let offset = 0;
  let pageIndex = 0;

  while (offset < items.length) {
    const remaining = items.length - offset;
    const size = pricingReportPageSize(pageIndex);

    if (remaining <= size) {
      pages.push(items.slice(offset));
      break;
    }

    const tail = items.slice(offset + size);
    const tailUnits = countTailUnits(tail);
    if (tailUnits > 0 && tailUnits <= PRICING_REPORT_MIN_ORPHAN_ROWS) {
      pages.push(items.slice(offset));
      break;
    }

    pages.push(items.slice(offset, offset + size));
    offset += size;
    pageIndex += 1;
  }

  return pages.length ? pages : [[]];
}

/** Paginazione listino: meno righe sulla prima pagina (riepilogo + logo). */
export function paginatePricingReportRows<T>(rows: T[]): T[][] {
  return paginateWithOrphanGuard(rows, (tail) => tail.length);
}

/** Paginazione con intestazioni di categoria (ogni item = 1 riga visiva). */
export function paginatePricingReportItems(items: PricingReportItem[]): PricingReportItem[][] {
  const pages = paginateWithOrphanGuard(items, countReportDataRows);
  return absorbTinyTailPages(pages);
}

export function formatReportMoney(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return '—';
  return formatEuro(value);
}

export function buildReportFilterSummary(options: {
  category: ListinoCategoryFilter;
  supplierNames?: string[];
  searchTerm?: string;
  missingCostOnly?: boolean;
  needsVerifyOnly?: boolean;
}): string {
  const parts: string[] = [];
  parts.push(
    options.category === 'ALL'
      ? 'Tutte le categorie'
      : categoryLabel(options.category),
  );
  if (options.supplierNames?.length) {
    parts.push(
      options.supplierNames.length === 1
        ? `Fornitore: ${options.supplierNames[0]}`
        : `Fornitori: ${options.supplierNames.join(', ')}`,
    );
  }
  if (options.searchTerm?.trim()) {
    parts.push(`Ricerca: «${options.searchTerm.trim()}»`);
  }
  if (options.missingCostOnly) parts.push('Solo senza costo');
  if (options.needsVerifyOnly) parts.push('Solo da verificare');
  return parts.join(' · ');
}

export function reportPdfFilename(
  variant: SupplierPricingReportVariant,
  category: ListinoCategoryFilter,
): string {
  const stamp = new Date().toISOString().split('T')[0];
  const catSlug =
    category === 'ALL' ? 'tutti' : category.toLowerCase().replace(/_/g, '-');
  if (variant === 'boss_worksheet') {
    return `Listino_Costo_Capo_${catSlug}_${stamp}.pdf`;
  }
  if (variant === 'internal_comparison') {
    return `Listino_Costo_Suggerito_${catSlug}_${stamp}.pdf`;
  }
  return `Listino_Clienti_${catSlug}_${stamp}.pdf`;
}
