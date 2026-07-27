import { Order, OrderItem } from '../types';
import { formatDisplayDate } from './orderUtils';

export type SuggestablePriceType = 'MQ' | 'PZ' | 'COLLO';

export type ClientPriceSuggestion = {
  unitPrice: number;
  priceType: SuggestablePriceType;
  sourceOrderId: string;
  sourceOrderNumber: string;
  sourceDate: string;
  sourceQuantitySqm?: number;
  sourceQuantityBoxes?: number;
  matchKind: 'exact_qty' | 'last_order';
};

export type ClientPriceHistoryIndex = Record<string, ClientPriceSuggestion>;

const SUGGESTABLE_PRICE_TYPES = new Set<string>(['MQ', 'PZ', 'COLLO']);
const EXCLUDED_ORDER_STATUSES = new Set(['CANCELLED', 'DRAFT']);

export const priceHistoryKey = (productCode: string, priceType: string): string =>
  `${productCode}|${priceType}`;

export const isSuggestablePriceType = (priceType?: string): priceType is SuggestablePriceType =>
  !!priceType && SUGGESTABLE_PRICE_TYPES.has(priceType);

const getOrderTimestamp = (order: Order): number => {
  const raw = order.createdAt || order.date;
  if (!raw) return 0;
  const parsed = new Date(raw.includes('T') ? raw : `${raw}T12:00:00`);
  return isNaN(parsed.getTime()) ? 0 : parsed.getTime();
};

const itemMatchesProduct = (item: OrderItem, productCode: string, productId?: string): boolean =>
  item.productCode === productCode || (!!productId && item.productId === productId);

const qtyMatches = (
  item: OrderItem,
  priceType: string,
  targetSqm?: number,
  targetBoxes?: number,
): boolean => {
  if (priceType === 'MQ') {
    const sqm = item.billingSqm ?? item.quantitySqm ?? 0;
    const target = targetSqm ?? sqm;
    return Math.abs(sqm - target) <= 1;
  }
  const boxes = item.quantityBoxes ?? 0;
  const target = targetBoxes ?? boxes;
  return Math.abs(boxes - target) <= 1;
};

type HistoricalLine = {
  order: Order;
  item: OrderItem;
};

const collectHistoricalLines = (
  orders: Order[],
  clientId: string,
  productCode: string,
  productId: string | undefined,
  priceType: string,
  excludeOrderId?: string,
): HistoricalLine[] => {
  if (!isSuggestablePriceType(priceType)) return [];

  const lines: HistoricalLine[] = [];
  for (const order of orders) {
    if (order.clientId !== clientId) continue;
    if (excludeOrderId && order.id === excludeOrderId) continue;
    if (EXCLUDED_ORDER_STATUSES.has(order.status)) continue;

    for (const item of order.items || []) {
      if (!itemMatchesProduct(item, productCode, productId)) continue;
      if ((item.priceType || 'MQ') !== priceType) continue;
      if (typeof item.unitPrice !== 'number' || item.unitPrice <= 0) continue;
      lines.push({ order, item });
    }
  }

  lines.sort((a, b) => getOrderTimestamp(b.order) - getOrderTimestamp(a.order));
  return lines;
};

const toSuggestion = (
  order: Order,
  item: OrderItem,
  matchKind: ClientPriceSuggestion['matchKind'],
): ClientPriceSuggestion => ({
  unitPrice: Math.round((item.unitPrice || 0) * 100) / 100,
  priceType: (item.priceType || 'MQ') as SuggestablePriceType,
  sourceOrderId: order.id,
  sourceOrderNumber: order.orderNumber,
  sourceDate: order.date || order.createdAt || '',
  sourceQuantitySqm: item.billingSqm ?? item.quantitySqm,
  sourceQuantityBoxes: item.quantityBoxes,
  matchKind,
});

export function lookupClientPriceSuggestion(
  orders: Order[],
  opts: {
    clientId: string;
    productCode: string;
    productId?: string;
    priceType: string;
    targetSqm?: number;
    targetBoxes?: number;
    excludeOrderId?: string;
  },
): ClientPriceSuggestion | null {
  const lines = collectHistoricalLines(
    orders,
    opts.clientId,
    opts.productCode,
    opts.productId,
    opts.priceType,
    opts.excludeOrderId,
  );
  if (lines.length === 0) return null;

  const exactMatch = lines.find(({ item }) =>
    qtyMatches(item, opts.priceType, opts.targetSqm, opts.targetBoxes),
  );
  if (exactMatch) {
    return toSuggestion(exactMatch.order, exactMatch.item, 'exact_qty');
  }

  const latest = lines[0];
  return toSuggestion(latest.order, latest.item, 'last_order');
}

/** Last-used price per productCode|priceType (for fast wizard lookups). */
export function buildClientPriceHistoryIndex(
  orders: Order[],
  clientId: string,
  excludeOrderId?: string,
): ClientPriceHistoryIndex {
  const index: ClientPriceHistoryIndex = {};

  const clientOrders = orders
    .filter(
      (o) =>
        o.clientId === clientId &&
        (!excludeOrderId || o.id !== excludeOrderId) &&
        !EXCLUDED_ORDER_STATUSES.has(o.status),
    )
    .sort((a, b) => getOrderTimestamp(b) - getOrderTimestamp(a));

  for (const order of clientOrders) {
    for (const item of order.items || []) {
      const priceType = item.priceType || 'MQ';
      if (!isSuggestablePriceType(priceType)) continue;
      if (typeof item.unitPrice !== 'number' || item.unitPrice <= 0) continue;
      const key = priceHistoryKey(item.productCode, priceType);
      if (!index[key]) {
        index[key] = toSuggestion(order, item, 'last_order');
      }
    }
  }

  return index;
}

export function lookupFromPriceHistoryIndex(
  index: ClientPriceHistoryIndex,
  productCode: string,
  priceType: string,
  orders: Order[],
  opts: {
    clientId: string;
    productId?: string;
    targetSqm?: number;
    targetBoxes?: number;
    excludeOrderId?: string;
  },
): ClientPriceSuggestion | null {
  const indexed = index[priceHistoryKey(productCode, priceType)];
  if (indexed) {
    const refined = lookupClientPriceSuggestion(orders, {
      clientId: opts.clientId,
      productCode,
      productId: opts.productId,
      priceType,
      targetSqm: opts.targetSqm,
      targetBoxes: opts.targetBoxes,
      excludeOrderId: opts.excludeOrderId,
    });
    return refined ?? indexed;
  }

  return lookupClientPriceSuggestion(orders, {
    clientId: opts.clientId,
    productCode,
    productId: opts.productId,
    priceType,
    targetSqm: opts.targetSqm,
    targetBoxes: opts.targetBoxes,
    excludeOrderId: opts.excludeOrderId,
  });
}

export function formatPriceHistoryBadge(
  suggestion: ClientPriceSuggestion,
  priceTypeLabel = 'mq',
): string {
  const dateLabel = suggestion.sourceDate ? formatDisplayDate(suggestion.sourceDate) : '';
  const orderRef = suggestion.sourceOrderNumber ? `ord. ${suggestion.sourceOrderNumber}` : '';
  const parts = [
    `€ ${suggestion.unitPrice.toFixed(2)}/${priceTypeLabel}`,
    orderRef,
    dateLabel,
  ].filter(Boolean);
  return parts.join(' — ');
}

export const priceTypeUnitLabel = (priceType?: string): string => {
  if (priceType === 'PZ') return 'pz';
  if (priceType === 'COLLO') return 'collo';
  return 'mq';
};
