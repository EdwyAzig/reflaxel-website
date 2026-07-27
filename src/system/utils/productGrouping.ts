import { Product } from '@cms/types';
import { getPreferencesCache } from './settings';

/**
 * Estrae il codice base dal codice del prodotto
 * Es: "XYZ123" → "xyz123"
 */
export function extractBaseCode(code: string): string {
  return code.toLowerCase();
}

/**
 * Raggruppa i prodotti per codice base
 * Ritorna un array di oggetti { baseCode, variants: Product[] }
 */
export interface ProductGroup {
  baseCode: string;
  displayCode: string; // La variante di codice maiuscola (da primo prodotto)
  variants: Product[];
}

export function groupProductsByBaseCode(products: Product[]): ProductGroup[] {
  const groupMap = new Map<string, ProductGroup>();

  for (const product of products) {
    const baseCode = extractBaseCode(product.code);

    if (!groupMap.has(baseCode)) {
      groupMap.set(baseCode, {
        baseCode,
        displayCode: product.code,
        variants: [],
      });
    }

    groupMap.get(baseCode)!.variants.push(product);
  }

  return Array.from(groupMap.values())
    .sort((a, b) => a.baseCode.localeCompare(b.baseCode))
    .map((group) => ({
      ...group,
      variants: group.variants.sort((a, b) => a.code.localeCompare(b.code)),
    }));
}

/**
 * Legge la preferenza di raggruppamento dalle preferenze utente (server) o localStorage legacy.
 */
export function isGroupingEnabled(): boolean {
  const cache = getPreferencesCache();
  if (cache) return cache.productGrouping;

  try {
    const stored = localStorage.getItem('aldem-product-grouping');
    return stored === 'true';
  } catch {
    return false;
  }
}

/** @deprecated Use preferences context updatePreferences({ productGrouping }) */
export function setGroupingEnabled(enabled: boolean): void {
  try {
    localStorage.setItem('aldem-product-grouping', String(enabled));
  } catch {
    // ignore
  }
}
