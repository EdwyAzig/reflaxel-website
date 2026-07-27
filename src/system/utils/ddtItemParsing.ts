import type { MaterialCategory } from '@cms/types';
import { categoryUsesSqm, getCategoryLabel } from '@cms/utils/materialCategories';
import { normalizeM2PerBox } from '@cms/utils/quantityMath';

export type DdtUnitType = 'SQM' | 'PIECES';

const CATEGORY_KEYWORDS: Array<{ slug: string; patterns: RegExp[] }> = [
  { slug: 'GRES', patterns: [/gres|piastr|ceram|porcell|tile|mattonella|rivest/i] },
  { slug: 'SANITARI', patterns: [/lavab|wc|bidet|vaso|sanitari|water|sospes/i] },
  { slug: 'MOBILE', patterns: [/mobile|mobili|bagno|consolle|lavander/i] },
  { slug: 'PIATTO', patterns: [/piatto\s*doccia|piatto doccia|receveur/i] },
  { slug: 'BOX', patterns: [/box\s*doccia|cabina doccia|vasca doccia/i] },
  { slug: 'COLLE', patterns: [/colla|adesiv|malta|stucco|cemento/i] },
  {
    slug: 'MATERIALE',
    patterns: [/miscelat|rubinett|soffione|doccetta|accessori|piletta|sifon|braccio/i],
  },
];

export function inferCategoryFromDescription(
  description: string,
  code = '',
  hint?: string,
): string {
  if (hint) return hint.toUpperCase();
  const hay = `${description} ${code}`.toLowerCase();
  for (const { slug, patterns } of CATEGORY_KEYWORDS) {
    if (patterns.some((p) => p.test(hay))) return slug;
  }
  if (/\d{2,3}\s*x\s*\d{2,3}/i.test(hay)) return 'GRES';
  return 'MATERIALE';
}

export function resolveUnitType(
  category: string | undefined,
  categories: MaterialCategory[],
  item?: { unitType?: string; format?: string },
): DdtUnitType {
  if (item?.unitType === 'PIECES' || item?.unitType === 'SQM') return item.unitType;
  if (item?.format && /\d+\s*x\s*\d+/i.test(item.format)) return 'SQM';
  return categoryUsesSqm(category, categories) ? 'SQM' : 'PIECES';
}

export interface ParsedDdtLineInput {
  code?: string;
  description?: string;
  format?: string;
  boxes?: number;
  totalSqm?: number;
  pieces?: number;
  unitType?: string;
  category?: string;
}

export interface MappedShipmentLine {
  productCode: string;
  description: string;
  format: string;
  category: string;
  unitType: DdtUnitType;
  quantityBoxes: number | null;
  quantitySqm: number | null;
  quantityPieces: number | null;
  isND: boolean;
  m2PerBox: number;
}

export function mapParsedLineToShipmentItem(
  item: ParsedDdtLineInput,
  products: Array<{ code?: string; description?: string; format?: string; category?: string; m2PerBox?: number }> = [],
  categories: MaterialCategory[] = [],
): MappedShipmentLine {
  const code = String(item.code || '').trim();
  const existing = products.find((p) => p.code?.toLowerCase() === code.toLowerCase());
  const category =
    existing?.category ||
    inferCategoryFromDescription(item.description || '', code, item.category);
  const unitType = resolveUnitType(category, categories, item);

  const numBoxes = Number(item.boxes) || 0;
  const numSqm = Number(item.totalSqm) || 0;
  const numPieces = Number(item.pieces) || (unitType === 'PIECES' ? numBoxes || 0 : 0);

  let m2PerBox = normalizeM2PerBox(existing?.m2PerBox);
  if (unitType === 'SQM' && m2PerBox === 0 && numBoxes > 0 && numSqm > 0) {
    m2PerBox = normalizeM2PerBox(numSqm / numBoxes);
  }
  if (unitType === 'PIECES') m2PerBox = 1;

  return {
    productCode: code,
    description: item.description || existing?.description || '',
    format: item.format || existing?.format || '',
    category,
    unitType,
    quantityBoxes: unitType === 'SQM' ? (numBoxes || null) : numBoxes > 0 ? numBoxes : null,
    quantitySqm: unitType === 'SQM' ? (numSqm || null) : null,
    quantityPieces: unitType === 'PIECES' ? (numPieces || null) : null,
    isND: false,
    m2PerBox,
  };
}

export function calcShipmentTotals(items: MappedShipmentLine[]) {
  const totalBoxes = items.reduce((sum, i) => sum + Number(i.quantityBoxes || 0), 0);
  const totalSqm = items.reduce((sum, i) => sum + Number(i.quantitySqm || 0), 0);
  const totalPieces = items.reduce((sum, i) => sum + Number(i.quantityPieces || 0), 0);
  return { totalBoxes, totalSqm, totalPieces };
}

export function buildDdtHighlights(
  items: Array<{
    productCode?: string;
    description?: string;
    category?: string;
    unitType?: DdtUnitType;
    quantityPieces?: number | null;
    quantityBoxes?: number | null;
  }>,
  categories: MaterialCategory[],
): string[] {
  const highlights: string[] = [];
  const pieceItems = items.filter(
    (i) => i.unitType === 'PIECES' || !categoryUsesSqm(i.category, categories),
  );

  for (const item of pieceItems) {
    const qty = item.quantityPieces ?? item.quantityBoxes ?? 0;
    if (!item.productCode && !item.description) continue;
    const cat = getCategoryLabel(item.category, categories);
    highlights.push(
      `${cat}: ${item.productCode || '—'} — ${item.description || 'Articolo'} (${qty} pz)`,
    );
  }

  const tileItems = items.filter(
    (i) => i.unitType === 'SQM' || categoryUsesSqm(i.category, categories),
  );
  if (tileItems.length > 0) {
    const codes = [...new Set(tileItems.map((i) => i.productCode).filter(Boolean))].slice(0, 5);
    if (codes.length) {
      highlights.unshift(`Piastrelle/materiali a mq: ${codes.join(', ')}${tileItems.length > 5 ? '…' : ''}`);
    }
  }

  return highlights;
}

export function mapParsedDocumentToRows(
  items: ParsedDdtLineInput[],
  products: Array<{ code?: string; description?: string; format?: string; category?: string; m2PerBox?: number }>,
  categories: MaterialCategory[],
  defaultCategory: string,
) {
  return items.map((item) => {
    const mapped = mapParsedLineToShipmentItem(item, products, categories);
    const usesSqm = mapped.unitType === 'SQM';
    return {
      code: mapped.productCode,
      description: mapped.description,
      format: mapped.format,
      category: mapped.category || defaultCategory,
      unitType: mapped.unitType,
      boxes: usesSqm ? mapped.quantityBoxes || 0 : mapped.quantityBoxes || 0,
      totalSqm: usesSqm ? mapped.quantitySqm || 0 : 0,
      pieces: usesSqm ? 0 : mapped.quantityPieces || 0,
      m2PerBox: mapped.m2PerBox,
    };
  });
}
