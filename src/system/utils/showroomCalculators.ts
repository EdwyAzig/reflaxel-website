import { boxesFromSqm, sqmFromBoxes } from './quantityMath';

export interface DiscountVatResult {
  grossBase: number;
  discountedGross: number;
  totalVat: number;
  totalWithVat: number;
}

export interface DualPricingResult {
  billing: DiscountVatResult;
  materials: DiscountVatResult;
}

export interface BoxesFromSqmResult {
  totalBoxes: number;
  actualSqm: number;
}

export interface SqmSaleTotals {
  requestedSqm: number;
  sqmWithWaste: number;
  totalBoxes: number;
  actualSqm: number;
  discountedPricePerSqm: number;
  pricing: DualPricingResult;
}

export interface LinearPiecesResult {
  piecesNeeded: number;
  actualMl: number;
}

export interface LinearSaleTotals {
  ml: number;
  mlWithWaste: number;
  piecesRounded: number;
  spareBars: number;
  piecesNeeded: number;
  actualMl: number;
  discountedPricePerMl: number;
  pricing: DualPricingResult;
}

export interface CalculatorApplyPayload {
  mode: 'sqm' | 'linear';
  billingSqm?: number;
  quantitySqm?: number;
  quantityBoxes?: number;
  billingMl?: number;
  actualMl?: number;
  piecesNeeded?: number;
  unitPrice?: number;
  productId?: string;
  productCode?: string;
}

export function applyDiscountAndVat(
  grossBase: number,
  discountPercent: number,
  vatRate: number,
): DiscountVatResult {
  const discountedGross = grossBase * (1 - discountPercent / 100);
  const totalVat = discountedGross * (vatRate / 100);
  return {
    grossBase,
    discountedGross,
    totalVat,
    totalWithVat: discountedGross + totalVat,
  };
}

export function computeWithWaste(required: number, wastePercent: number): number {
  if (!required || required <= 0) return 0;
  return Number((required * (1 + wastePercent / 100)).toFixed(2));
}

/** @deprecated Use computeWithWaste */
export function computeSqmWithWaste(requestedSqm: number, wastePercent: number): number {
  return computeWithWaste(requestedSqm, wastePercent);
}

export function computeRoomArea(lengthM: number, widthM: number): number {
  if (!lengthM || !widthM || lengthM <= 0 || widthM <= 0) return 0;
  return Number((lengthM * widthM).toFixed(2));
}

export function computeBoxesFromSqm(sqm: number, m2PerBox: number): BoxesFromSqmResult {
  if (!sqm || sqm <= 0 || !m2PerBox || m2PerBox <= 0) {
    return { totalBoxes: 0, actualSqm: 0 };
  }
  const totalBoxes = boxesFromSqm(sqm, m2PerBox);
  return {
    totalBoxes,
    actualSqm: sqmFromBoxes(totalBoxes, m2PerBox),
  };
}

export function computeDualPricing(
  billingBase: number,
  materialsBase: number,
  discountPercent: number,
  vatRate: number,
): DualPricingResult {
  return {
    billing: applyDiscountAndVat(billingBase, discountPercent, vatRate),
    materials: applyDiscountAndVat(materialsBase, discountPercent, vatRate),
  };
}

export function computeSqmSaleTotals(input: {
  sqm: number;
  m2PerBox: number;
  pricePerSqm: number;
  discountPercent: number;
  vatRate: number;
  wastePercent: number;
}): SqmSaleTotals {
  const requestedSqm = input.sqm || 0;
  const sqmWithWaste = computeWithWaste(requestedSqm, input.wastePercent);
  const { totalBoxes, actualSqm } = computeBoxesFromSqm(sqmWithWaste, input.m2PerBox);
  const price = input.pricePerSqm || 0;
  const billingBase = requestedSqm * price;
  const materialsBase = actualSqm * price;
  const pricing = computeDualPricing(billingBase, materialsBase, input.discountPercent, input.vatRate);
  const discountedPricePerSqm =
    actualSqm > 0 && price > 0
      ? Number((price * (1 - input.discountPercent / 100)).toFixed(2))
      : 0;

  return {
    requestedSqm,
    sqmWithWaste,
    totalBoxes,
    actualSqm,
    discountedPricePerSqm,
    pricing,
  };
}

export function computePerimeter(
  lengthM: number,
  widthM: number,
  doorWidthsM: number[] = [],
): number {
  if (!lengthM || !widthM || lengthM <= 0 || widthM <= 0) return 0;
  const grossPerimeter = 2 * (lengthM + widthM);
  const doorsTotal = doorWidthsM.reduce((sum, w) => sum + (w > 0 ? w : 0), 0);
  return Number(Math.max(0, grossPerimeter - doorsTotal).toFixed(2));
}

export function computeLinearMetersDirect(input: {
  mlRequired: number;
  pieceLengthM: number;
  wastePercent: number;
  roomCount?: number;
  spareBarPerRoom?: boolean;
}): LinearPiecesResult & {
  mlWithWaste: number;
  piecesRounded: number;
  spareBars: number;
} {
  const mlWithWaste = computeWithWaste(input.mlRequired || 0, input.wastePercent);
  if (!mlWithWaste || !input.pieceLengthM || input.pieceLengthM <= 0) {
    return { piecesNeeded: 0, actualMl: 0, mlWithWaste: 0, piecesRounded: 0, spareBars: 0 };
  }
  const piecesRounded = Math.ceil(mlWithWaste / input.pieceLengthM);
  const spareBars =
    input.spareBarPerRoom !== false && (input.roomCount ?? 0) > 0 ? input.roomCount! : 0;
  const piecesNeeded = piecesRounded + spareBars;
  return {
    piecesRounded,
    spareBars,
    piecesNeeded,
    actualMl: Number((piecesNeeded * input.pieceLengthM).toFixed(2)),
    mlWithWaste,
  };
}

export function computeLinearSaleTotals(input: {
  ml: number;
  pieceLengthM: number;
  pricePerMl: number;
  discountPercent: number;
  vatRate: number;
  wastePercent: number;
  roomCount?: number;
  spareBarPerRoom?: boolean;
}): LinearSaleTotals {
  const { piecesNeeded, actualMl, mlWithWaste, piecesRounded, spareBars } = computeLinearMetersDirect({
    mlRequired: input.ml,
    pieceLengthM: input.pieceLengthM,
    wastePercent: input.wastePercent,
    roomCount: input.roomCount,
    spareBarPerRoom: input.spareBarPerRoom,
  });
  const price = input.pricePerMl || 0;
  const billingBase = (input.ml || 0) * price;
  const materialsBase = actualMl * price;
  const pricing = computeDualPricing(billingBase, materialsBase, input.discountPercent, input.vatRate);
  const discountedPricePerMl =
    actualMl > 0 && price > 0
      ? Number((price * (1 - input.discountPercent / 100)).toFixed(2))
      : 0;

  return {
    ml: input.ml || 0,
    mlWithWaste,
    piecesRounded,
    spareBars,
    piecesNeeded,
    actualMl,
    discountedPricePerMl,
    pricing,
  };
}

export function buildSqmCopyText(
  results: SqmSaleTotals,
  vatRate: number,
  discountPercent: number,
): string {
  const lines = [
    'PREVENTIVO SHOWROOM — M²',
    `Mq richiesti: ${results.requestedSqm.toFixed(2)} m²`,
    `Mq con sfrido: ${results.sqmWithWaste.toFixed(2)} m²`,
    `Colli: ${results.totalBoxes}`,
    `Mq effettivi: ${results.actualSqm.toFixed(2)} m²`,
    `Preventivo cliente: € ${results.pricing.billing.totalWithVat.toFixed(2)} (IVA ${vatRate}%)`,
    `Materiali da ordinare: € ${results.pricing.materials.totalWithVat.toFixed(2)} (IVA ${vatRate}%)`,
  ];
  if (discountPercent > 0) lines.splice(1, 0, `Sconto: ${discountPercent}%`);
  return lines.join('\n');
}

export function buildLinearCopyText(
  results: LinearSaleTotals,
  vatRate: number,
  discountPercent: number,
): string {
  const lines = [
    'PREVENTIVO SHOWROOM — ML',
    `ML richiesti: ${results.ml.toFixed(2)} ml`,
    `ML con sfrido: ${results.mlWithWaste.toFixed(2)} ml`,
    `Aste arrotondate: ${results.piecesRounded}`,
    ...(results.spareBars > 0 ? [`Scorta stanze (+1 asta): ${results.spareBars}`] : []),
    `Pezzi totali: ${results.piecesNeeded}`,
    `ML effettivi: ${results.actualMl.toFixed(2)} ml`,
    `Preventivo cliente: € ${results.pricing.billing.totalWithVat.toFixed(2)} (IVA ${vatRate}%)`,
    `Materiali da ordinare: € ${results.pricing.materials.totalWithVat.toFixed(2)} (IVA ${vatRate}%)`,
  ];
  if (discountPercent > 0) lines.splice(1, 0, `Sconto: ${discountPercent}%`);
  return lines.join('\n');
}
