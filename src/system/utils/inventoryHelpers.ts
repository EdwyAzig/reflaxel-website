import type { Shipment, ShipmentItem, Product } from '@cms/types';
import { categoryUsesSqm } from '@cms/utils/materialCategories';
import type { MaterialCategory } from '@cms/types';
import { boxesFromSqm, normalizeM2PerBox } from '@cms/utils/quantityMath';
import { matchesShipmentSearch } from '@cms/utils/entitySearch';

/** Prisma Decimal / API values may arrive as strings at runtime. */
export function toInventoryNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function parseShipmentItems(items: Shipment['items'] | unknown): ShipmentItem[] {
  if (Array.isArray(items)) return items as ShipmentItem[];
  if (typeof items === 'string') {
    try {
      const parsed = JSON.parse(items);
      return Array.isArray(parsed) ? (parsed as ShipmentItem[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function aggregateShipmentItems(items: ShipmentItem[] | unknown): ShipmentItem[] {
  const list = Array.isArray(items) ? items : parseShipmentItems(items);
  const grouped: Record<string, ShipmentItem> = {};
  for (const item of list) {
    if (grouped[item.productCode]) {
      grouped[item.productCode].quantityBoxes =
        grouped[item.productCode].quantityBoxes === -1 || item.quantityBoxes === -1
          ? -1
          : Number(grouped[item.productCode].quantityBoxes ?? 0) + Number(item.quantityBoxes ?? 0);
      grouped[item.productCode].quantitySqm =
        grouped[item.productCode].quantitySqm === -1 || item.quantitySqm === -1
          ? -1
          : grouped[item.productCode].quantitySqm + item.quantitySqm;
      grouped[item.productCode].quantityPieces =
        (grouped[item.productCode].quantityPieces || 0) + (item.quantityPieces || 0);
    } else {
      grouped[item.productCode] = { ...item };
    }
  }
  return Object.values(grouped);
}

export function countShipmentPieces(items: ShipmentItem[], categories: MaterialCategory[]): number {
  return items.reduce((sum, item) => {
    const isPiece =
      item.unitType === 'PIECES' || !categoryUsesSqm(item.category, categories);
    if (!isPiece) return sum;
    return sum + Number(item.quantityPieces ?? item.quantityBoxes ?? 0);
  }, 0);
}

export function buildStornoSummary(
  items: ShipmentItem[],
  categories: MaterialCategory[],
): string {
  let boxes = 0;
  let sqm = 0;
  let pieces = 0;

  for (const item of items) {
    const isPiece =
      item.unitType === 'PIECES' || !categoryUsesSqm(item.category, categories);
    if (isPiece) {
      pieces += Number(item.quantityPieces ?? item.quantityBoxes ?? 0);
    } else {
      boxes += Number(item.quantityBoxes || 0);
      sqm += Number(item.quantitySqm || 0);
    }
  }

  const parts: string[] = [];
  if (boxes > 0) parts.push(`${boxes} colli`);
  if (sqm > 0) parts.push(`${sqm.toFixed(2)} mq`);
  if (pieces > 0) parts.push(`${pieces} pezzi`);
  return parts.length > 0 ? parts.join(', ') : 'nessuna quantità';
}

export function isProductLowStock(product: Product): boolean {
  const threshold = product.minStock != null ? product.minStock : 10;
  return product.boxesInStock > 0 && product.boxesInStock < threshold;
}

export function isProductBelowMin(product: Product): boolean {
  if (product.minStock == null) return false;
  return product.boxesInStock < product.minStock;
}

function itemUsesSqm(item: ShipmentItem, categories?: MaterialCategory[]): boolean {
  return item.unitType === 'SQM' || (categories ? categoryUsesSqm(item.category, categories) : item.unitType !== 'PIECES');
}

/** Riga gres con mq ma senza colli (da completare). */
export function isShipmentItemMissingColli(item: ShipmentItem, categories?: MaterialCategory[]): boolean {
  if (item.missingColli) return true;
  if (!itemUsesSqm(item, categories) || item.isND) return false;
  const sqm = Number(item.quantitySqm || 0);
  if (sqm <= 0 && item.quantitySqm !== -1) return false;
  if (item.quantityBoxes === -1) return false;
  const boxes = item.quantityBoxes;
  return boxes == null || Number(boxes) <= 0;
}

/** Serve mq/collo per ricavare i colli dal totale mq. */
export function shipmentItemNeedsM2PerBox(item: ShipmentItem, categories?: MaterialCategory[]): boolean {
  return isShipmentItemMissingColli(item, categories) && Number(item.m2PerBox || 0) <= 0;
}

export function getShipmentIncompleteIssues(items: ShipmentItem[], categories: MaterialCategory[] = []) {
  const missingColli = items.filter((i) => isShipmentItemMissingColli(i, categories));
  const needsM2PerBox = missingColli.filter((i) => shipmentItemNeedsM2PerBox(i, categories));
  return {
    missingColli,
    needsM2PerBox,
    hasIssues: missingColli.length > 0,
  };
}

/** Calcola colli da mq/collo prodotto quando mancanti (salvataggio o visualizzazione). */
export function enrichShipmentItemFromProduct(
  item: ShipmentItem,
  product?: Product | null,
  categories?: MaterialCategory[],
): ShipmentItem {
  if (!itemUsesSqm(item, categories) || item.isND) return item;
  const sqm = Number(item.quantitySqm || 0);
  if (sqm <= 0 && item.quantitySqm !== -1) return item;

  let m2PerBox = normalizeM2PerBox(item.m2PerBox);
  if (m2PerBox <= 0 && product?.m2PerBox) {
    m2PerBox = normalizeM2PerBox(product.m2PerBox);
  }

  const missingColli = isShipmentItemMissingColli(item, categories);
  if (missingColli && m2PerBox > 0 && sqm > 0) {
    return {
      ...item,
      m2PerBox,
      quantityBoxes: boxesFromSqm(sqm, m2PerBox),
      missingColli: undefined,
    };
  }

  if (m2PerBox > 0 && normalizeM2PerBox(item.m2PerBox) !== m2PerBox) {
    return { ...item, m2PerBox };
  }
  return item;
}

export function enrichShipmentItemsFromProducts(
  items: ShipmentItem[],
  products: Product[],
  categories?: MaterialCategory[],
): ShipmentItem[] {
  return items.map((item) => {
    const code = String(item.productCode || '').trim().toLowerCase();
    const product = products.find((p) => p.code?.toLowerCase() === code);
    return enrichShipmentItemFromProduct(item, product, categories);
  });
}

export function enrichShipmentFromProducts(
  shipment: Shipment,
  products: Product[],
  categories?: MaterialCategory[],
): Shipment {
  const items = enrichShipmentItemsFromProducts(shipment.items, products, categories);
  const totalBoxes = items.reduce((sum, i) => sum + Number(i.quantityBoxes || 0), 0);
  const totalSqm = items.reduce((sum, i) => sum + Number(i.quantitySqm || 0), 0);
  return { ...shipment, items, totalBoxes, totalSqm };
}

export function isDdtReadyToConfirm(items: ShipmentItem[], categories: MaterialCategory[] = []): boolean {
  if (!items.length) return false;
  return items.every((item) => {
    const hasCode = Boolean(item.productCode?.trim());
    const isPiece = item.unitType === 'PIECES' || !itemUsesSqm(item, categories);
    const hasQty = isPiece
      ? Number(item.quantityPieces ?? item.quantityBoxes ?? 0) > 0 || item.isND
      : Number(item.quantityBoxes || 0) > 0 ||
        Number(item.quantitySqm || 0) > 0 ||
        item.isND;
    return hasCode && hasQty;
  });
}

export function computeInventoryKpis(
  products: Product[],
  shipments: Shipment[],
): {
  provisionalDdt: number;
  lowStock: number;
  belowMin: number;
  pendingPalletDdts: number;
} {
  const provisionalDdt = shipments.filter((s) => s.status === 'PROVISIONAL').length;
  const lowStock = products.filter(isProductLowStock).length;
  const belowMin = products.filter(isProductBelowMin).length;
  const pendingPalletDdts = shipments.filter(
    (s) => s.status === 'CONFIRMED' || s.status === 'PROVISIONAL',
  ).length;

  return { provisionalDdt, lowStock, belowMin, pendingPalletDdts };
}

export type DdtStatusFilter = 'ALL' | 'PROVISIONAL' | 'CONFIRMED' | 'CANCELLED';

export function filterShipments(
  shipments: Shipment[],
  searchTerm: string,
  statusFilter: DdtStatusFilter,
  supplierFilter: string,
): Shipment[] {
  return shipments
    .filter((s) => {
      const matchesText = !searchTerm.trim() || matchesShipmentSearch(s, searchTerm);
      const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
      const matchesSupplier = !supplierFilter || s.supplier === supplierFilter;
      return matchesText && matchesStatus && matchesSupplier;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
