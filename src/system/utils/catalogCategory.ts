import type { CatalogProduct, CollectionType } from '../types/catalog';
import { COLLECTION_TYPE_LABELS } from '../types/catalog';

/** Categorie listino accessori/complementi (escluso gres). */
export const PRICING_CATEGORY_ORDER: CollectionType[] = [
  'SANITARI',
  'MOBILI_BAGNO',
  'BOX_DOCCIA',
  'PIATTI_DOCCIA',
  'RUBINETTERIA',
  'ACCESSORI_BAGNO',
  'PROFILI',
  'MATERIALI_TECNICI',
  'ARREDO_COMPLEMENTI',
];

export type AvailabilityStatus = 'IN_STOCK' | 'ON_ORDER' | 'MADE_TO_ORDER' | 'UNKNOWN';

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  IN_STOCK: 'A magazzino',
  ON_ORDER: 'Su ordinazione',
  MADE_TO_ORDER: 'Produzione su misura',
  UNKNOWN: 'Da verificare',
};

function guessCollectionTypeFromText(text: string): CollectionType {
  const hay = text.toLowerCase();
  if (/piastrel|gres|porcellan|ceramic/.test(hay)) return 'PIASTRELLE_GRES';
  if (/sanitar|wc|bidet/.test(hay)) return 'SANITARI';
  if (/mobile|bagno/.test(hay)) return 'MOBILI_BAGNO';
  if (/box doccia|cabina/.test(hay)) return 'BOX_DOCCIA';
  if (/piatto doccia/.test(hay)) return 'PIATTI_DOCCIA';
  if (/rubinet|miscelator/.test(hay)) return 'RUBINETTERIA';
  if (/accessori/.test(hay)) return 'ACCESSORI_BAGNO';
  if (/profil|jolly/.test(hay)) return 'PROFILI';
  if (/tecnico|isolante/.test(hay)) return 'MATERIALI_TECNICI';
  return 'ARREDO_COMPLEMENTI';
}

export function resolveCatalogProductCategory(product: CatalogProduct): CollectionType {
  if (product.collectionRef?.type) return product.collectionRef.type;
  const hay = `${product.name} ${product.collection || ''} ${product.description || ''}`;
  return guessCollectionTypeFromText(hay);
}

export function isPricingCategory(type: CollectionType): boolean {
  return type !== 'PIASTRELLE_GRES';
}

export function categoryLabel(type: CollectionType): string {
  return COLLECTION_TYPE_LABELS[type] || type;
}

export function groupProductsByCategory<T extends CatalogProduct>(
  products: T[],
): Map<CollectionType, T[]> {
  const map = new Map<CollectionType, T[]>();
  for (const p of products) {
    const cat = resolveCatalogProductCategory(p);
    if (!isPricingCategory(cat)) continue;
    const list = map.get(cat) || [];
    list.push(p);
    map.set(cat, list);
  }
  for (const [, list] of map) {
    list.sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }
  return map;
}

export function countByCategory(products: CatalogProduct[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const p of products) {
    const cat = resolveCatalogProductCategory(p);
    if (!isPricingCategory(cat)) continue;
    counts[cat] = (counts[cat] || 0) + 1;
  }
  return counts;
}
