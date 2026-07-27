import type { CatalogProduct, CollectionType } from '../types/catalog';
import {
  AVAILABILITY_LABELS,
  type AvailabilityStatus,
  categoryLabel,
  groupProductsByCategory,
  PRICING_CATEGORY_ORDER,
  resolveCatalogProductCategory,
} from './catalogCategory';
import { computePricing, pricingFromProduct, resolveInternalRealCost } from './catalogPricing';

/** Filtro categoria listino: una categoria o tutti i prodotti */
export type ListinoCategoryFilter = CollectionType | 'ALL';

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

function formatLeadDays(product: CatalogProduct): string {
  const days = product.pricing?.deliveryLeadDays;
  const note = product.pricing?.deliveryNote?.trim();
  if (days != null && days > 0) return note ? `${days} gg — ${note}` : `${days} gg`;
  return note || '';
}

function customerPriceGross(product: CatalogProduct): number | null {
  const computed = computePricing(pricingFromProduct(product));
  const gross = computed.effectiveCustomerPriceGross;
  return gross > 0 ? gross : null;
}

function internalCost(product: CatalogProduct): number | null {
  return resolveInternalRealCost(product);
}

export function exportCategoryClientListinoCsv(
  products: CatalogProduct[],
  category: ListinoCategoryFilter,
  filename?: string,
) {
  const catSlug = category === 'ALL' ? 'tutti' : category.toLowerCase().replace(/_/g, '-');
  const headers = [
    'Categoria',
    'Fornitore',
    'Codice',
    'Descrizione',
    'Collezione',
    'Prezzo cliente (lordo)',
    'Giorni consegna',
    'Note consegna',
    'Disponibilità',
    'Da verificare',
  ];

  const rows = products.map((p) => [
    categoryLabelForExport(p, category),
    p.supplier?.name || '',
    p.supplierCode,
    p.name,
    p.collection || '',
    formatMoney(customerPriceGross(p)),
    p.pricing?.deliveryLeadDays ?? '',
    p.pricing?.deliveryNote || '',
    AVAILABILITY_LABELS[(p.pricing?.availabilityStatus as AvailabilityStatus) || 'UNKNOWN'],
    p.pricing?.needsSupplierVerification ? 'Sì' : 'No',
  ]);

  downloadCsv(filename || `listino_cliente_${catSlug}.csv`, headers, rows);
}

export function exportCategoryInternalPricingCsv(
  products: CatalogProduct[],
  category: ListinoCategoryFilter,
  filename?: string,
) {
  const catSlug = category === 'ALL' ? 'tutti' : category.toLowerCase().replace(/_/g, '-');
  const headers = [
    'Categoria',
    'Fornitore',
    'Codice',
    'Descrizione',
    'Collezione',
    'Costo acquisto netto',
    'Prezzo vendita lordo',
    'Margine netto',
    'Giorni consegna',
    'Disponibilità',
    'Fonte',
  ];

  const rows = products.map((p) => {
    const computed = computePricing(pricingFromProduct(p));
    const cost = internalCost(p);
    return [
      categoryLabelForExport(p, category),
      p.supplier?.name || '',
      p.supplierCode,
      p.name,
      p.collection || '',
      formatMoney(cost),
      formatMoney(computed.effectiveCustomerPriceGross),
      formatMoney(computed.estimatedMargin),
      formatLeadDays(p),
      AVAILABILITY_LABELS[(p.pricing?.availabilityStatus as AvailabilityStatus) || 'UNKNOWN'],
      p.pricing?.source || '',
    ];
  });

  downloadCsv(filename || `prezzi_nostri_${catSlug}.csv`, headers, rows);
}

export function productsForCategory(
  allProducts: CatalogProduct[],
  category: ListinoCategoryFilter,
  searchTerm = '',
): CatalogProduct[] {
  let list =
    category === 'ALL'
      ? [...allProducts]
      : groupProductsByCategory(allProducts).get(category) || [];
  const q = searchTerm.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (p) =>
        p.supplierCode.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.collection || '').toLowerCase().includes(q) ||
        (p.supplier?.name || '').toLowerCase().includes(q),
    );
  }
  return list;
}

function categoryLabelForExport(
  product: CatalogProduct,
  filter: ListinoCategoryFilter,
): string {
  if (filter !== 'ALL') return categoryLabel(filter);
  return categoryLabel(resolveCatalogProductCategory(product));
}

export function categoryCounts(allProducts: CatalogProduct[]): Record<string, number> {
  const grouped = groupProductsByCategory(allProducts);
  const counts: Record<string, number> = {};
  for (const cat of PRICING_CATEGORY_ORDER) {
    counts[cat] = grouped.get(cat)?.length ?? 0;
  }
  return counts;
}

export function defaultCategory(allProducts: CatalogProduct[]): ListinoCategoryFilter {
  if (allProducts.length > 0) return 'ALL';
  const grouped = groupProductsByCategory(allProducts);
  for (const cat of PRICING_CATEGORY_ORDER) {
    if ((grouped.get(cat)?.length ?? 0) > 0) return cat;
  }
  return 'SANITARI';
}

export function filterNonTileProducts(products: CatalogProduct[]): CatalogProduct[] {
  return products.filter((p) => resolveCatalogProductCategory(p) !== 'PIASTRELLE_GRES');
}
