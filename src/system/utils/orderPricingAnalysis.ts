import type { OrderItem } from '../types';
import type {
  OrderPricingBreakdown,
  OrderPricingCostSource,
  OrderPricingLine,
  OrderPricingLineStatus,
  OrderPricingSummaryRow,
} from '../types/orderPricing';
import type { CollectionType } from '../types/catalog';
import { computeNetPurchase, computeSuggestedCustomerPrice, applyVat, type PricingInput } from './catalogPricing';
import { getBillingSqm, recalculateItemLineTotal } from './orderUtils';
import { categoryUsesSqm } from './materialCategories';

export interface CatalogPricingContext {
  id: string;
  supplierCode: string;
  supplierId?: string;
  supplierName?: string | null;
  collectionType?: CollectionType | string | null;
  inventoryProductId?: string | null;
  inventoryCategory?: string | null;
  inventoryPriceGross?: number | null;
  pricingInput: PricingInput;
  markupPercent: number;
  vatRate: number;
}

export interface OrderPricingCommercial {
  defaultMarkup: number;
  defaultVat: number;
}

export interface InventoryProductContext {
  id: string;
  category?: string | null;
  priceGross?: number | null;
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function getLineQuantity(item: OrderItem): number {
  const priceType = item.priceType || 'MQ';
  if (priceType === 'MQ') return getBillingSqm(item);
  if (priceType === 'PZ' || priceType === 'COLLO' || (priceType as string) === 'BOX') {
    return num(item.quantityBoxes);
  }
  if (priceType === 'MANUAL') return 1;
  return 0;
}

export function formatLineQuantityLabel(item: OrderItem): string {
  const priceType = item.priceType || 'MQ';
  if (priceType === 'MQ') {
    const sqm = getBillingSqm(item);
    const boxes = num(item.quantityBoxes);
    return boxes > 0 ? `${sqm} m² (${boxes} colli)` : `${sqm} m²`;
  }
  if (priceType === 'PZ' || priceType === 'COLLO' || (priceType as string) === 'BOX') {
    return `${num(item.quantityBoxes)} pz`;
  }
  if (priceType === 'MANUAL') return 'Importo fisso';
  return '—';
}

export function getLineStatus(item: OrderItem): OrderPricingLineStatus {
  if (item.hidePrice) return 'hidden';
  if (item.priceType === 'OMAGGIO') return 'omaggio';
  if (item.priceType === 'TBD' || num(item.unitPrice) <= 0) return 'tbd';
  return 'confirmed';
}

export function isClientExportableLine(line: OrderPricingLine): boolean {
  return line.lineStatus === 'confirmed';
}

export function isClientExportableItem(item: OrderItem): boolean {
  return getLineStatus(item) === 'confirmed';
}

function isTileLine(
  item: OrderItem,
  catalog: CatalogPricingContext | null,
  inventory: InventoryProductContext | null,
): boolean {
  if (catalog?.collectionType === 'PIASTRELLE_GRES') return true;
  const category = inventory?.category ?? catalog?.inventoryCategory;
  if (category && categoryUsesSqm(category)) return true;
  if (!catalog && !inventory && item.priceType === 'MQ') return true;
  return false;
}

function computeCostUnitNet(catalog: CatalogPricingContext | null): number | null {
  if (!catalog) return null;
  const net = computeNetPurchase(catalog.pricingInput);
  const transport = num(catalog.pricingInput.transportCostEstimate);
  const internal = catalog.pricingInput.internalRealCost;
  const cost = internal != null && internal > 0 ? num(internal) : net + transport;
  return cost > 0 ? cost : null;
}

function computeSuggestedGross(catalog: CatalogPricingContext | null, commercial: OrderPricingCommercial): number | null {
  if (!catalog) return null;
  const input: PricingInput = {
    ...catalog.pricingInput,
    markupPercent: catalog.markupPercent ?? commercial.defaultMarkup,
    vatRate: catalog.vatRate ?? commercial.defaultVat,
  };
  const suggestedNet = computeSuggestedCustomerPrice(input);
  if (suggestedNet <= 0) return null;
  return applyVat(suggestedNet, catalog.vatRate ?? commercial.defaultVat);
}

function orderLineTotalNet(item: OrderItem, vatRate: number): number {
  const gross = recalculateItemLineTotal(item);
  if (gross <= 0) return 0;
  return gross / (1 + vatRate / 100);
}

export function analyzeOrderLine(
  item: OrderItem,
  lineIndex: number,
  catalog: CatalogPricingContext | null,
  inventory: InventoryProductContext | null,
  commercial: OrderPricingCommercial,
): OrderPricingLine {
  const lineStatus = getLineStatus(item);
  const isTile = isTileLine(item, catalog, inventory);
  const orderUnitPrice = num(item.unitPrice);
  const orderTotalPrice = recalculateItemLineTotal(item);
  const qty = getLineQuantity(item);

  let costSource: OrderPricingCostSource = 'missing';
  let costUnitNet: number | null = null;

  if (isTile) {
    costSource = 'excluded_tiles';
  } else if (catalog) {
    costUnitNet = computeCostUnitNet(catalog);
    costSource = costUnitNet != null ? 'catalog' : 'missing';
  } else if (inventory) {
    costSource = 'inventory_only';
  }

  const costTotalNet = costUnitNet != null && qty > 0 ? costUnitNet * qty : null;
  const suggestedUnitPriceGross = isTile
    ? (inventory?.priceGross && inventory.priceGross > 0 ? inventory.priceGross : null)
    : computeSuggestedGross(catalog, commercial);

  const orderNet = orderLineTotalNet(item, commercial.defaultVat);
  let marginNet: number | null = null;
  let marginPercent: number | null = null;
  if (costTotalNet != null && costTotalNet > 0 && orderNet > 0) {
    marginNet = orderNet - costTotalNet;
    marginPercent = (marginNet / orderNet) * 100;
  }

  return {
    lineIndex,
    productId: item.productId,
    productCode: item.productCode,
    description: item.description,
    format: item.format,
    quantityBoxes: num(item.quantityBoxes),
    quantitySqm: num(item.quantitySqm),
    billingSqm: item.billingSqm,
    priceType: item.priceType || 'MQ',
    lineStatus,
    costSource,
    isTile,
    collectionType: catalog?.collectionType ?? null,
    supplierId: catalog?.supplierId ?? null,
    supplierName: catalog?.supplierName ?? null,
    catalogProductId: catalog?.id ?? item.catalogProductId ?? null,
    costUnitNet,
    costTotalNet,
    suggestedUnitPriceGross,
    orderUnitPrice,
    orderTotalPrice,
    marginNet,
    marginPercent,
    inventoryPriceGross: inventory?.priceGross ?? null,
    quantityLabel: formatLineQuantityLabel(item),
  };
}

export function analyzeOrderPricing(
  order: {
    id: string;
    orderNumber: string;
    clientName: string;
    date: string;
    status: OrderPricingBreakdown['status'];
    items: OrderItem[];
    payment?: { totalAmount?: number };
  },
  resolveCatalog: (item: OrderItem) => CatalogPricingContext | null,
  resolveInventory: (item: OrderItem) => InventoryProductContext | null,
  commercial: OrderPricingCommercial,
): OrderPricingBreakdown {
  const lines = (order.items || []).map((item, index) =>
    analyzeOrderLine(item, index, resolveCatalog(item), resolveInventory(item), commercial),
  );

  const costTotalNet = lines.reduce((sum, l) => sum + (l.costTotalNet ?? 0), 0);
  const sellTotal = num(order.payment?.totalAmount) || lines.reduce((sum, l) => sum + l.orderTotalPrice, 0);
  const sellNet = lines.reduce((sum, l) => sum + orderLineTotalNet(order.items[l.lineIndex], commercial.defaultVat), 0);
  const marginNet = costTotalNet > 0 ? sellNet - costTotalNet : 0;
  const marginPercent = sellNet > 0 && costTotalNet > 0 ? (marginNet / sellNet) * 100 : null;

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    clientName: order.clientName,
    date: order.date,
    status: order.status,
    lines,
    sellTotal,
    costTotalNet,
    marginNet,
    marginPercent,
    linesWithCost: lines.filter((l) => l.costTotalNet != null && l.costTotalNet > 0).length,
    linesWithoutCost: lines.filter((l) => l.costSource === 'missing' || l.costSource === 'excluded_tiles' || l.costSource === 'inventory_only').length,
    linesTbd: lines.filter((l) => l.lineStatus === 'tbd').length,
  };
}

export function breakdownToSummaryRow(breakdown: OrderPricingBreakdown): OrderPricingSummaryRow {
  return {
    orderId: breakdown.orderId,
    orderNumber: breakdown.orderNumber,
    clientName: breakdown.clientName,
    date: breakdown.date,
    status: breakdown.status,
    sellTotal: breakdown.sellTotal,
    costTotalNet: breakdown.costTotalNet,
    marginNet: breakdown.marginNet,
    marginPercent: breakdown.marginPercent,
    lineCount: breakdown.lines.length,
    linesWithCost: breakdown.linesWithCost,
    linesWithoutCost: breakdown.linesWithoutCost,
    linesTbd: breakdown.linesTbd,
  };
}
