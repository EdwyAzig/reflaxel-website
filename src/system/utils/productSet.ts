import type { Product } from '../types';

/** Stock effettivo: per i set calcola dal minimo dei componenti. */
export function getEffectiveProductStock(
  product: Product,
  products?: Product[],
): number {
  if (product.unitType !== 'SET') return product.boxesInStock;

  const components = product.setComponents;
  if (!components?.length) return 0;

  const byId = new Map((products || []).map((p) => [p.id, p]));
  let min = Infinity;

  for (const row of components) {
    const qty = Math.max(1, Number(row.quantity) || 1);
    const comp =
      row.component ||
      byId.get(row.componentProductId) ||
      null;
    const stock = comp?.boxesInStock ?? 0;
    if (stock <= 0) return 0;
    min = Math.min(min, Math.floor(stock / qty));
  }

  return min === Infinity ? 0 : min;
}

export function getOrderStockLimit(product: Product, products?: Product[]): number {
  if (product.unitType === 'SET') {
    return getEffectiveProductStock(product, products);
  }
  return product.boxesInStock;
}

/** true se l'articolo può essere ordinato senza limite di stock (backorder). */
export function isUnlimitedOrderStock(product: Product): boolean {
  return product.unitType !== 'SET' && product.boxesInStock <= 0;
}

export function formatSetComponentSummary(product: Product): string {
  if (!product.setComponents?.length) return '';
  return product.setComponents
    .map((row) => {
      const label = row.component?.code || row.component?.description || row.componentProductId;
      const qty = Math.max(1, Number(row.quantity) || 1);
      return qty > 1 ? `${qty}× ${label}` : label;
    })
    .join(', ');
}

export function suggestSetCode(name: string, existingCodes: string[] = []): string {
  const slug = name
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const base = `SET-${slug || 'BUNDLE'}`;
  if (!existingCodes.includes(base)) return base;
  let n = 2;
  while (existingCodes.includes(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export function inferSupplierFromItems(
  items: Array<{ componentProductId: string }>,
  products: Product[],
): string | null {
  const byId = new Map(products.map((p) => [p.id, p]));
  const suppliers = new Set<string>();
  for (const row of items) {
    const s = byId.get(row.componentProductId)?.supplier?.trim();
    if (s) suppliers.add(s);
  }
  if (suppliers.size === 1) return [...suppliers][0];
  return null;
}

export function computeDraftSetAvailability(
  items: Array<{ componentProductId: string; quantity: number; component?: Product }>,
  products: Product[],
): number {
  if (!items.length) return 0;
  const byId = new Map(products.map((p) => [p.id, p]));
  let min = Infinity;
  for (const row of items) {
    const qty = Math.max(1, Number(row.quantity) || 1);
    const comp = row.component || byId.get(row.componentProductId);
    const stock = comp?.boxesInStock ?? 0;
    if (stock <= 0) return 0;
    min = Math.min(min, Math.floor(stock / qty));
  }
  return min === Infinity ? 0 : min;
}

export function formatEuro(value: number): string {
  return value.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

export function sumComponentPrices(
  items: Array<{ componentProductId: string; quantity: number }>,
  products: Product[],
): { net: number; gross: number } {
  const byId = new Map(products.map((p) => [p.id, p]));
  let net = 0;
  let gross = 0;
  for (const row of items) {
    const p = byId.get(row.componentProductId);
    if (!p) continue;
    const qty = Math.max(1, Number(row.quantity) || 1);
    net += (p.priceNet || 0) * qty;
    gross += (p.priceGross || 0) * qty;
  }
  return { net, gross };
}
