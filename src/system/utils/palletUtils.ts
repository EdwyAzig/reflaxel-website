import { Pallet, PalletStatus, Product, UnitType } from '@cms/types';

export function normalizePalletCode(raw: string): string {
  let code = String(raw || '').trim();
  if (!code) return '';

  // QR etichette bancale: URL con ?scan=PAL-001
  const scanParam = code.match(/[?&]scan=([^&#]+)/i);
  if (scanParam) code = scanParam[1].trim();

  code = code.toUpperCase();
  if (/^\d+$/.test(code)) return `PAL-${code.padStart(3, '0')}`;
  if (code.startsWith('LOC:')) return code.replace(/^LOC:/, '');
  return code;
}

export function parseScanInput(raw: string): { type: 'PALLET' | 'LOCATION' | 'PRODUCT' | 'DDT' | 'UNKNOWN'; value: string } {
  const code = String(raw || '').trim().toUpperCase();
  if (!code) return { type: 'UNKNOWN', value: '' };
  if (code.startsWith('LOC:')) return { type: 'LOCATION', value: code.replace(/^LOC:/, '') };
  if (code.startsWith('DDT:')) return { type: 'DDT', value: code.replace(/^DDT:/, '') };
  if (code.startsWith('PAL-') || /^\d+$/.test(code)) return { type: 'PALLET', value: normalizePalletCode(code) };
  return { type: 'UNKNOWN', value: code };
}

export function isSqmUnit(unitType?: UnitType): boolean {
  return unitType === 'SQM_BOX' || unitType === 'BOX' || !unitType;
}

export function formatPalletQuantity(pallet: Pallet, product?: Product | null): string {
  const unitType = product?.unitType || pallet.unitType || 'SQM_BOX';
  if (isSqmUnit(unitType)) {
    const sqm = pallet.quantitySqm ?? (pallet.quantityBoxes * (product?.m2PerBox || 1));
    return `${pallet.quantityBoxes} colli · ${Number(sqm).toFixed(2)} m²`;
  }
  return `${pallet.quantityPieces || pallet.quantityBoxes} pz`;
}

export const PALLET_STATUS_LABELS: Record<PalletStatus, string> = {
  TO_LABEL: 'Da etichettare',
  AVAILABLE: 'Disponibile',
  RESERVED: 'Riservato',
  PICKING: 'In prelievo',
  PARTIAL: 'Parziale',
  EMPTY: 'Vuoto',
  DAMAGED: 'Danneggiato',
  TO_CHECK: 'Da verificare',
  CANCELLED: 'Annullato',
  TO_LINK: 'Da collegare',
  IN_USE: 'In uso',
};

export function getProductFromPallet(pallet: Pallet, products: Product[]): Product | null {
  if (pallet.product) return pallet.product;
  if (!pallet.productId) return null;
  return products.find(p => p.id === pallet.productId) || null;
}
