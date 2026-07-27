import type { CatalogProductImage, PublicCatalogProduct } from '../types/catalog';

export function getPrimaryImageUrl(product: {
  images?: CatalogProductImage[];
  imageUrl?: string | null;
  collection?: PublicCatalogProduct['collection'];
  collectionRef?: { coverImageUrl?: string | null };
}): string | null {
  const sorted = [...(product.images || [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
  const primary = sorted.find((img) => img.isPrimary) || sorted[0];
  if (primary?.url) return primary.url;
  if (product.imageUrl) return product.imageUrl;
  if ('collectionRef' in product && product.collectionRef?.coverImageUrl) {
    return product.collectionRef.coverImageUrl;
  }
  if (product.collection?.coverImageUrl) return product.collection.coverImageUrl;
  return null;
}
