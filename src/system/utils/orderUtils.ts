import { Order, OrderItem } from '../types';

/** Taglia i centesimi — tronca all'euro intero (160,16 → 160) */
export const truncateCents = (amount: number, enabled: boolean): number =>
  enabled ? Math.floor(Math.max(0, amount) + 1e-9) : amount;

/** @deprecated Usa truncateCents */
export const applyRoundUpTotal = truncateCents;

export const itemUsesSqmFulfillment = (item: OrderItem): boolean =>
  (item.quantitySqm || 0) > 0 && Math.abs((item.quantitySqm || 0) - (item.quantityBoxes || 0)) > 0.01;

/** m² da usare per il calcolo €/mq (richiesti, non arrotondati dai colli) */
export const getBillingSqm = (item: any): number => {
  if (item.priceType === 'MQ' && item.billingSqm != null && !isNaN(Number(item.billingSqm))) {
    return Number(item.billingSqm);
  }
  return parseFloat((item.quantitySqm ?? item.sqm ?? item.totalSquareMeters ?? 0).toString());
};

export const getOrderFulfillment = (items: OrderItem[] = []) => {
  const usesSqm = items.some(itemUsesSqmFulfillment);

  if (usesSqm) {
    const totalSqm = items.reduce((sum, item) => sum + (item.quantitySqm || 0), 0);
    const deliveredSqm = items.reduce((sum, item) => sum + (item.deliveredSqm || 0), 0);
    const remainingSqm = Math.max(0, totalSqm - deliveredSqm);
    const totalBoxes = items.reduce((sum, item) => sum + (item.quantityBoxes || 0), 0);
    const deliveredBoxes = items.reduce((sum, item) => sum + (item.deliveredBoxes || 0), 0);
    const remainingBoxes = Math.max(0, totalBoxes - deliveredBoxes);
    return {
      totalBoxes,
      deliveredBoxes,
      remainingBoxes,
      totalSqm,
      deliveredSqm,
      remainingSqm,
      usesSqm: true as const,
      isPartial: deliveredSqm > 0 && remainingSqm > 0.01,
      isComplete: totalSqm > 0 && remainingSqm <= 0.01,
      hasStarted: deliveredSqm > 0,
    };
  }

  const totalBoxes = items.reduce((sum, item) => sum + (item.quantityBoxes || 0), 0);
  const deliveredBoxes = items.reduce((sum, item) => sum + (item.deliveredBoxes || 0), 0);
  const remainingBoxes = Math.max(0, totalBoxes - deliveredBoxes);
  return {
    totalBoxes,
    deliveredBoxes,
    remainingBoxes,
    usesSqm: false as const,
    isPartial: deliveredBoxes > 0 && remainingBoxes > 0,
    isComplete: totalBoxes > 0 && remainingBoxes === 0,
    hasStarted: deliveredBoxes > 0,
  };
};

export const formatDisplayDate = (dateStr?: string): string => {
  if (!dateStr) return '';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
  if (isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const isPickupOverdue = (dateStr?: string): boolean => {
  if (!dateStr) return false;
  const deadline = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T23:59:59`);
  if (isNaN(deadline.getTime())) return false;
  return deadline < new Date();
};

/** Ricalcola il totale riga dal tipo prezzo e dalle quantità (ignora totalPrice salvato) */
export const recalculateItemLineTotal = (item: any): number => {
  const price = parseFloat((item.unitPrice ?? item.priceGross ?? item.priceNet ?? item.price ?? 0).toString());
  const sqm = getBillingSqm(item);
  const boxes = parseInt((item.quantityBoxes ?? item.boxes ?? item.totalBoxes ?? 0).toString(), 10);

  switch (item.priceType) {
    case 'MQ':
      return sqm * price;
    case 'PZ':
    case 'COLLO':
    case 'BOX':
      return boxes * price;
    case 'MANUAL':
      return price;
    case 'OMAGGIO':
    case 'TBD':
      return 0;
    default:
      return sqm * price;
  }
};

export const getM2PerBox = (product?: { m2PerBox?: number } | null): number =>
  Number(product?.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;

export const sqmFromBoxes = (boxes: number, m2PerBox: number): number =>
  Number((Math.max(0, boxes) * m2PerBox).toFixed(2));

export const boxesFromSqm = (sqm: number, m2PerBox: number): number =>
  Math.max(0, Math.ceil(sqm / m2PerBox));

export type OrderQuantityField = 'boxes' | 'sqm';

/** Sincronizza colli ↔ mq in base a mq/collo */
export const syncOrderLineQuantities = (
  line: any,
  field: OrderQuantityField,
  value: number,
  m2PerBox: number,
  usesSqm = true,
): Record<string, number | undefined> => {
  if (field === 'boxes') {
    const boxes = Math.max(0, Math.ceil(value));
    const sqm = usesSqm ? sqmFromBoxes(boxes, m2PerBox) : boxes;
    return {
      quantityBoxes: boxes,
      quantitySqm: sqm,
      ...(line.priceType === 'MQ' ? { billingSqm: sqm } : {}),
    };
  }

  const sqm = Math.max(0, value);
  const boxes = usesSqm ? boxesFromSqm(sqm, m2PerBox) : Math.ceil(sqm);
  const actualSqm = usesSqm ? sqmFromBoxes(boxes, m2PerBox) : sqm;
  return {
    quantityBoxes: boxes,
    quantitySqm: actualSqm,
    ...(line.priceType === 'MQ' ? { billingSqm: sqm } : {}),
  };
};

/** Valore parziale durante la digitazione — non forzare 0 */
export const isDraftQuantityValue = (raw: string): boolean => {
  const t = raw.trim();
  return t === '' || t === '-' || t === ',' || t === '.' || t.endsWith('.') || t.endsWith(',');
};

export const reorderListItems = <T,>(items: T[], fromIndex: number, toIndex: number): T[] => {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return items;
  if (fromIndex >= items.length || toIndex >= items.length) return items;
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
};

/** Applica modifiche a una riga e ricalcola totalPrice (salvo override manuale del totale) */
export const applyLinePricingChanges = (line: any, changes: Partial<any>): any => {
  const next = { ...line, ...changes };
  if ('totalPrice' in changes && changes.priceType === 'MANUAL' && !('unitPrice' in changes)) {
    return next;
  }
  next.totalPrice = recalculateItemLineTotal(next);
  return next;
};

/** Calcola il totale riga allineato alla logica del wizard (MQ, COLLO, PZ, ecc.) */
export const calculateItemLineTotal = (item: any): number => {
  if (item.totalPrice !== undefined && item.totalPrice !== null) {
    const stored = Number(item.totalPrice);
    if (!isNaN(stored)) return stored;
  }

  return recalculateItemLineTotal(item);
};

export const calculateOrderTotals = (
  orderOrItems: any, 
  additionalAmounts: { discountPercent?: number, discountFixed?: number, shippingAmount?: string | number, taxMode?: string } = {}
) => {
  const items = Array.isArray(orderOrItems) ? orderOrItems : (orderOrItems?.items || []);
  const discountPercent = additionalAmounts.discountPercent ?? Number(orderOrItems?.payment?.discountPercent || 0);
  const discountFixed = additionalAmounts.discountFixed ?? Number(orderOrItems?.payment?.discountFixed || 0);
  const shippingAmount = Number(additionalAmounts.shippingAmount ?? (orderOrItems?.delivery?.price || 0));
  const taxMode = additionalAmounts.taxMode ?? (orderOrItems?.payment?.taxMode || 'INCLUDED');
  const vatRate = 0.22;

  let totalItemsGross = 0;
  
  items.forEach((item: any) => {
    const amount = calculateItemLineTotal(item);
    if (!isNaN(amount)) {
      totalItemsGross += amount;
    }
  });

  // Decide if totalItemsGross is actually net or true gross depending on taxMode
  let rawTotal = totalItemsGross;
  let baseGrossTotal = taxMode === 'EXCLUDED' ? rawTotal * (1 + vatRate) : rawTotal;

  // Calculate discounts based on baseGrossTotal
  const discountPercentVal = (baseGrossTotal * discountPercent) / 100;
  const totalDiscount = discountPercentVal + discountFixed;

  const subtotalAmountGross = Math.max(0, baseGrossTotal - totalDiscount);
  const finalTotalAmount = subtotalAmountGross + shippingAmount;

  const taxableAmount = finalTotalAmount / (1 + vatRate);
  const vatAmount = finalTotalAmount - taxableAmount;

  return {
    rawItemsTotal: rawTotal,
    baseGrossTotal,
    totalDiscount,
    subtotalAmount: subtotalAmountGross,
    shippingCost: shippingAmount,
    taxableAmount,
    vatAmount,
    finalTotalAmount
  };
};
