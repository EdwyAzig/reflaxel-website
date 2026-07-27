import type { CatalogProduct, CatalogProductPricing, CustomerPriceMode } from '../types/catalog';

export interface PricingInput {
  listPrice?: number | null;
  supplierDiscountPercent?: number | null;
  netPurchasePrice?: number | null;
  transportCostEstimate?: number | null;
  internalRealCost?: number | null;
  markupPercent?: number | null;
  vatRate?: number | null;
  manualCustomerPrice?: number | null;
  manualCustomerPriceGross?: number | null;
  minimumCustomerPrice?: number | null;
  roundingRule?: string | null;
}

export interface PricingResult {
  netPurchasePrice: number;
  internalRealCost: number;
  suggestedCustomerPrice: number;
  suggestedCustomerPriceGross: number;
  roundedCustomerPrice: number;
  roundedCustomerPriceGross: number;
  effectiveCustomerPrice: number;
  effectiveCustomerPriceGross: number;
  estimatedMargin: number;
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Costo netto da mostrare/modificare: internalRealCost → netPurchasePrice → baseNetPrice → listPrice */
export function resolveInternalRealCost(product: CatalogProduct): number | null {
  const p = product.pricing;
  const candidates = [
    p?.internalRealCost,
    p?.netPurchasePrice,
    product.baseNetPrice,
    p?.listPrice,
  ];
  for (const v of candidates) {
    const n = num(v, -1);
    if (n > 0) return n;
  }
  return null;
}

export function computeNetPurchase(input: PricingInput): number {
  if (input.netPurchasePrice != null && input.netPurchasePrice > 0) {
    return num(input.netPurchasePrice);
  }
  const list = num(input.listPrice);
  const discount = num(input.supplierDiscountPercent);
  if (list <= 0) return 0;
  return list * (1 - discount / 100);
}

export function computeSuggestedCustomerPrice(input: PricingInput): number {
  const transport = num(input.transportCostEstimate);
  const markup = num(input.markupPercent, 50);
  const base =
    input.internalRealCost != null && input.internalRealCost > 0
      ? num(input.internalRealCost) + transport
      : computeNetPurchase(input) + transport;
  return base * (1 + markup / 100);
}

export function applyVat(netPrice: number, vatRate: number): number {
  return netPrice * (1 + vatRate / 100);
}

/** Arrotonda importi monetari a 2 decimali (evita drift tipo 15,00 → 15,01). */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function grossFromNet(netPrice: number, vatRate: number): number {
  return roundMoney(applyVat(netPrice, vatRate));
}

export function netFromGross(grossPrice: number, vatRate: number): number {
  const rate = 1 + vatRate / 100;
  if (rate <= 0) return roundMoney(grossPrice);
  return roundMoney(grossPrice / rate);
}

export function formatGrossInputValue(gross: number): string {
  const r = roundMoney(gross);
  if (Number.isInteger(r)) return String(r);
  return r.toFixed(2);
}

export function applyRounding(price: number, rule?: string | null): number {
  if (!rule || rule === 'none') return price;
  if (rule === 'ceil') return Math.ceil(price);
  if (rule === 'floor') return Math.floor(price);
  if (rule === 'nearest') return Math.round(price);
  if (rule.startsWith('step:')) {
    const step = num(rule.split(':')[1], 1);
    if (step <= 0) return price;
    return Math.ceil(price / step) * step;
  }
  return Math.round(price * 100) / 100;
}

export function computePricing(input: PricingInput): PricingResult {
  const netPurchasePrice = computeNetPurchase(input);
  const transport = num(input.transportCostEstimate);
  const internalRealCost = input.internalRealCost != null && input.internalRealCost > 0
    ? num(input.internalRealCost)
    : netPurchasePrice + transport;
  const vatRate = num(input.vatRate, 22);
  const suggestedCustomerPrice = computeSuggestedCustomerPrice(input);
  const roundedCustomerPrice = applyRounding(suggestedCustomerPrice, input.roundingRule);

  let effectiveCustomerPrice: number;
  let effectiveCustomerPriceGross: number;
  if (input.manualCustomerPriceGross != null && input.manualCustomerPriceGross > 0) {
    effectiveCustomerPriceGross = roundMoney(input.manualCustomerPriceGross);
    effectiveCustomerPrice = netFromGross(effectiveCustomerPriceGross, vatRate);
  } else if (input.manualCustomerPrice != null && input.manualCustomerPrice > 0) {
    effectiveCustomerPrice = num(input.manualCustomerPrice);
    effectiveCustomerPriceGross = grossFromNet(effectiveCustomerPrice, vatRate);
  } else {
    effectiveCustomerPrice = roundedCustomerPrice;
    effectiveCustomerPriceGross = grossFromNet(roundedCustomerPrice, vatRate);
  }

  return {
    netPurchasePrice,
    internalRealCost,
    suggestedCustomerPrice,
    suggestedCustomerPriceGross: grossFromNet(suggestedCustomerPrice, vatRate),
    roundedCustomerPrice,
    roundedCustomerPriceGross: grossFromNet(roundedCustomerPrice, vatRate),
    effectiveCustomerPrice,
    effectiveCustomerPriceGross,
    estimatedMargin: roundMoney(effectiveCustomerPrice - internalRealCost),
  };
}

export function pricingFromProduct(product: CatalogProduct): PricingInput {
  const p = product.pricing;
  const resolvedCost = resolveInternalRealCost(product);
  return {
    listPrice: p?.listPrice ?? product.baseNetPrice,
    supplierDiscountPercent: p?.supplierDiscountPercent ?? 0,
    netPurchasePrice: p?.netPurchasePrice ?? product.baseNetPrice ?? resolvedCost,
    transportCostEstimate: p?.transportCostEstimate ?? 0,
    internalRealCost:
      p?.internalRealCost != null && p.internalRealCost > 0
        ? p.internalRealCost
        : resolvedCost ?? undefined,
    markupPercent: p?.markupPercent ?? product.markupPercent ?? 50,
    vatRate: p?.vatRate ?? product.vatPercent ?? 22,
    manualCustomerPrice: p?.manualCustomerPrice,
    manualCustomerPriceGross: p?.manualCustomerPriceGross,
    minimumCustomerPrice: p?.minimumCustomerPrice,
    roundingRule: p?.roundingRule,
  };
}

export function getActiveCustomerPrice(
  pricing: CatalogProductPricing | null | undefined,
  computed: PricingResult,
): { price: number; mode: CustomerPriceMode; label: string } {
  if (!pricing) {
    return { price: computed.effectiveCustomerPriceGross, mode: 'STANDARD', label: 'Consigliato' };
  }
  switch (pricing.priceMode) {
    case 'DISCOUNTED':
      return {
        price: applyVat(num(pricing.discountedCustomerPrice ?? pricing.manualCustomerPrice), num(pricing.vatRate, 22)),
        mode: 'DISCOUNTED',
        label: 'Scontato',
      };
    case 'MINIMUM':
      return {
        price: applyVat(num(pricing.minimumCustomerPrice), num(pricing.vatRate, 22)),
        mode: 'MINIMUM',
        label: 'Minimo',
      };
    case 'PROMO':
      return {
        price: applyVat(num(pricing.promoPrice), num(pricing.vatRate, 22)),
        mode: 'PROMO',
        label: 'Promo',
      };
    case 'INTERNAL':
      return {
        price: applyVat(num(pricing.internalOnlyPrice), num(pricing.vatRate, 22)),
        mode: 'INTERNAL',
        label: 'Solo interno',
      };
    case 'TBD':
      return { price: 0, mode: 'TBD', label: 'Da definire' };
    default:
      return {
        price: computed.effectiveCustomerPriceGross,
        mode: 'STANDARD',
        label: pricing.manualCustomerPrice ? 'Manuale' : 'Standard',
      };
  }
}

export function formatEuro(value: number, unit?: string): string {
  const formatted = value.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
  return unit ? `${formatted} / ${unit}` : formatted;
}
