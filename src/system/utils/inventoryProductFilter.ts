import type { Product } from '@cms/types';
import { matchesProductSearch } from './entitySearch';
import {
  extractFormatFromQuery,
  formatMatchesQuery,
  stripFormatFromQuery,
} from './formatSearch';
import {
  detectSupplierInQuery,
  matchesSupplierFilter,
} from './supplierSearch';
import { isProductBelowMin, isProductLowStock } from './inventoryHelpers';

export type InventoryStockStatusFilter =
  | 'ALL'
  | 'IN_STOCK'
  | 'OUT_OF_STOCK'
  | 'LOW_STOCK'
  | 'BELOW_MIN';

export interface InventoryProductFilters {
  format: string;
  category: string;
  supplier: string;
  stockStatus: InventoryStockStatusFilter;
}

export interface InventoryProductFilterOptions {
  searchTerm: string;
  filters: InventoryProductFilters;
  similarSizeSearch: boolean;
  knownSuppliers: string[];
}

export interface InventorySearchAnalysis {
  detectedSupplier: string | null;
  hasFormatInQuery: boolean;
}

export function analyzeInventorySearch(
  searchTerm: string,
  knownSuppliers: string[],
): InventorySearchAnalysis {
  const { supplier } = detectSupplierInQuery(searchTerm, knownSuppliers);
  const hasFormatInQuery = extractFormatFromQuery(searchTerm) != null;
  return { detectedSupplier: supplier, hasFormatInQuery };
}

function matchesStockStatus(product: Product, stockStatus: InventoryStockStatusFilter): boolean {
  if (stockStatus === 'IN_STOCK') return product.boxesInStock > 0;
  if (stockStatus === 'OUT_OF_STOCK') return product.boxesInStock === 0;
  if (stockStatus === 'LOW_STOCK') return isProductLowStock(product);
  if (stockStatus === 'BELOW_MIN') return isProductBelowMin(product);
  return true;
}

function matchesInventoryTextSearch(
  product: Product,
  searchTerm: string,
  knownSuppliers: string[],
  similarSizeSearch: boolean,
): boolean {
  const trimmed = searchTerm.trim();
  if (!trimmed) return true;

  const { supplier: detectedSupplier, remainingQuery: afterSupplier } = detectSupplierInQuery(
    trimmed,
    knownSuppliers,
  );

  if (detectedSupplier && !matchesSupplierFilter(product.supplier, detectedSupplier)) {
    return false;
  }

  const extractedFormat = extractFormatFromQuery(afterSupplier);
  const textQuery = extractedFormat ? stripFormatFromQuery(afterSupplier) : afterSupplier;

  if (extractedFormat) {
    if (!product.format) return false;
    if (!formatMatchesQuery(product.format, extractedFormat, similarSizeSearch)) {
      return false;
    }
    if (!textQuery.trim()) return true;
    return matchesProductSearch(product, textQuery);
  }

  return matchesProductSearch(product, afterSupplier);
}

export function filterInventoryProducts(
  products: Product[],
  options: InventoryProductFilterOptions,
): Product[] {
  const { searchTerm, filters, similarSizeSearch, knownSuppliers } = options;

  return products.filter((product) => {
    if (filters.category && product.category !== filters.category) return false;
    if (filters.format && product.format !== filters.format) return false;
    if (!matchesSupplierFilter(product.supplier, filters.supplier)) return false;
    if (!matchesStockStatus(product, filters.stockStatus)) return false;
    return matchesInventoryTextSearch(product, searchTerm, knownSuppliers, similarSizeSearch);
  });
}
