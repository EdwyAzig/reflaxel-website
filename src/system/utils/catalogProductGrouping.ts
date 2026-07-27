/** Minimal product shape for grouping catalog variants by product type. */
export interface GroupableCatalogProduct {
  id: string;
  name: string;
  format?: string | null;
  supplierCode?: string;
  typeAttributes?: Record<string, unknown>;
}

export interface CatalogProductTypeGroup<T extends GroupableCatalogProduct = GroupableCatalogProduct> {
  productType: string;
  variants: T[];
}

/** Product type from import (typeAttributes.productType) or name minus format suffix. */
export function getCatalogProductType(product: {
  name: string;
  format?: string | null;
  typeAttributes?: Record<string, unknown>;
}): string {
  const fromAttrs = product.typeAttributes?.productType;
  if (typeof fromAttrs === 'string' && fromAttrs.trim()) return fromAttrs.trim();

  const format = product.format?.trim();
  if (format && product.name.endsWith(format)) {
    const base = product.name.slice(0, -format.length).trim();
    if (base) return base;
  }

  return product.name.trim();
}

export function groupCatalogProductsByType<T extends GroupableCatalogProduct>(
  products: T[],
): CatalogProductTypeGroup<T>[] {
  const map = new Map<string, T[]>();

  for (const product of products) {
    const type = getCatalogProductType(product);
    if (!map.has(type)) map.set(type, []);
    map.get(type)!.push(product);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'it'))
    .map(([productType, variants]) => ({
      productType,
      variants: variants.sort((a, b) =>
        (a.format || a.name).localeCompare(b.format || b.name, 'it', { numeric: true }),
      ),
    }));
}

export function catalogProductSummary(products: GroupableCatalogProduct[]) {
  const groups = groupCatalogProductsByType(products);
  return {
    typeCount: groups.length,
    variantCount: products.length,
    groups,
  };
}
