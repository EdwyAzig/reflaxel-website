import type { SupplierCatalogItem, SupplierDocLine, SupplierElectronicDocument, SupplierDocCategory, SupplierDocKind } from './types';
import { FLEXIUS_BUYER, getTemplate } from './catalog';
import { daysFromToday } from '../demoDateUtils';
import {
  FLEXIUS_BUYER_BRAND,
  fakeIssueDateTime,
  fakeSdiProtocol,
  getSupplierBrand,
} from './branding';

/** Simple seeded PRNG for reproducible random documents (minigames / demos). */
export function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function lineAmount(qty: number, unitPrice: number, discountPct = 0): number {
  const gross = qty * unitPrice;
  return round2(gross * (1 - discountPct / 100));
}

export function buildDocLines(
  items: Array<{ catalog: SupplierCatalogItem; quantity: number; discountPct?: number }>,
): SupplierDocLine[] {
  return items.map((entry, idx) => {
    const { catalog, quantity, discountPct } = entry;
    const amount = lineAmount(quantity, catalog.unitPrice, discountPct);
    return {
      lineNumber: idx + 1,
      description: catalog.description,
      productCode: catalog.code,
      quantity,
      unit: catalog.unit,
      unitPrice: catalog.unitPrice,
      discountPct,
      amount,
      vatPct: catalog.vatPct ?? 22,
    };
  });
}

export function computeTotals(lines: SupplierDocLine[]): { taxable: number; vat: number; total: number } {
  let taxable = 0;
  let vat = 0;
  for (const line of lines) {
    if (line.isReference) continue;
    taxable += line.amount;
    vat += round2(line.amount * (line.vatPct / 100));
  }
  taxable = round2(taxable);
  vat = round2(vat);
  return { taxable, vat, total: round2(taxable + vat) };
}

export interface BuildDocumentOptions {
  id: string;
  category: SupplierDocCategory;
  kind: SupplierDocKind;
  documentNumber: string;
  documentDate: string;
  lines: SupplierDocLine[];
  seed: string;
  linkedShipmentId?: string;
  linkedSupplierId?: string;
  linkedPurchaseRequestId?: string;
  relatedDocuments?: SupplierElectronicDocument['relatedDocuments'];
  transport?: SupplierElectronicDocument['transport'];
  paymentTerms?: SupplierElectronicDocument['paymentTerms'];
  receptionDate?: string;
  orderReference?: string;
  listinoValidFrom?: string;
  listinoValidTo?: string;
}

export function buildSupplierDocument(opts: BuildDocumentOptions): SupplierElectronicDocument {
  const template = getTemplate(opts.category);
  if (!template) throw new Error(`Unknown category: ${opts.category}`);

  const totals = computeTotals(opts.lines);
  const brand = getSupplierBrand(opts.category);

  return {
    id: opts.id,
    category: opts.category,
    kind: opts.kind,
    documentNumber: opts.documentNumber,
    documentDate: opts.documentDate,
    receptionDate: opts.receptionDate ?? opts.documentDate,
    supplier: { ...template.supplier },
    buyer: { ...FLEXIUS_BUYER },
    lines: opts.lines,
    relatedDocuments: opts.relatedDocuments,
    transport: opts.transport,
    paymentTerms: opts.paymentTerms,
    totals,
    linkedShipmentId: opts.linkedShipmentId,
    linkedSupplierId: opts.linkedSupplierId,
    linkedPurchaseRequestId: opts.linkedPurchaseRequestId,
    seed: opts.seed,
    branding: {
      supplierLogoUrl: brand.logoUrl,
      buyerLogoUrl: FLEXIUS_BUYER_BRAND.logoUrl,
      accentColor: brand.accentColor,
      accentLight: brand.accentLight,
      tagline: brand.tagline,
      website: brand.website,
    },
    metadata: {
      issueDateTime: fakeIssueDateTime(opts.documentDate, opts.seed),
      sdiProtocol: fakeSdiProtocol(opts.seed, opts.documentDate),
      orderReference: opts.orderReference,
      rea: brand.rea,
      shareCapital: brand.shareCapital,
      iban: brand.iban,
      bankName: brand.bankName,
      listinoValidFrom: opts.listinoValidFrom,
      listinoValidTo: opts.listinoValidTo,
    },
  };
}

/** Random document from catalog — for future order-generation minigames. */
export function generateRandomDocument(
  category: SupplierDocCategory,
  seed: string,
  opts?: { kind?: SupplierDocKind; lineCount?: number; documentNumber?: string; documentDate?: string },
): SupplierElectronicDocument {
  const template = getTemplate(category)!;
  const rand = seededRandom(seed);
  const catalog = [...template.catalog];
  const lineCount = opts?.lineCount ?? 2 + Math.floor(rand() * 4);

  const picked: Array<{ catalog: SupplierCatalogItem; quantity: number; discountPct?: number }> = [];
  for (let i = 0; i < lineCount && catalog.length > 0; i++) {
    const idx = Math.floor(rand() * catalog.length);
    const item = catalog.splice(idx, 1)[0];
    const qty =
      item.unit === 'MQ'
        ? round2(5 + rand() * 45)
        : item.unit === 'PZ'
          ? Math.floor(20 + rand() * 180)
          : Math.floor(1 + rand() * 12);
    const discountPct = category === 'rubinetteria' && rand() > 0.6 ? round2(5 + rand() * 15) : undefined;
    picked.push({ catalog: item, quantity: qty, discountPct });
  }

  const lines = buildDocLines(picked);
  const docNum = opts?.documentNumber ?? `${Math.floor(100 + rand() * 900)}/${new Date().getFullYear()}`;

  return buildSupplierDocument({
    id: `doc-rnd-${seed}`,
    category,
    kind: opts?.kind ?? template.defaultKind,
    documentNumber: docNum,
    documentDate: opts?.documentDate ?? daysFromToday(-Math.floor(rand() * 14)),
    lines,
    seed,
    transport:
      category === 'ceramiche'
        ? {
            packages: Math.floor(10 + rand() * 40),
            grossWeightKg: round2(800 + rand() * 1200),
            netWeightKg: round2(750 + rand() * 1100),
            reason: 'Vendita',
          }
        : undefined,
  });
}

/** Pre-built demo documents linked to shipments / emails. */
export function buildDemoSupplierDocuments(): SupplierElectronicDocument[] {
  const profiliLines = buildDocLines([
    { catalog: getTemplate('profili')!.catalog.find((c) => c.code === 'PRF-SAT-10')!, quantity: 120 },
    { catalog: getTemplate('profili')!.catalog.find((c) => c.code === 'PRF-LUC-10')!, quantity: 80 },
    { catalog: getTemplate('profili')!.catalog.find((c) => c.code === 'PRF-END')!, quantity: 40 },
  ]);

  const rubTemplate = getTemplate('rubinetteria')!;
  const mobilettiTemplate = getTemplate('mobiletti')!;
  const rubLines = buildDocLines([
    { catalog: mobilettiTemplate.catalog.find((c) => c.code === 'SAN-LAV-60')!, quantity: 4, discountPct: 10 },
    { catalog: rubTemplate.catalog.find((c) => c.code === 'RUB-LAV-01')!, quantity: 2, discountPct: 10 },
    { catalog: rubTemplate.catalog.find((c) => c.code === 'RUB-ACC-01')!, quantity: 6 },
  ]);

  const ceramicheLines = buildDocLines([
    { catalog: getTemplate('ceramiche')!.catalog.find((c) => c.code === 'GRS-20X120-WD')!, quantity: 18.9 },
  ]);

  const mobilettiLines = buildDocLines([
    { catalog: getTemplate('mobiletti')!.catalog.find((c) => c.code === 'MOB-MONO-80')!, quantity: 2 },
    { catalog: getTemplate('mobiletti')!.catalog.find((c) => c.code === 'SAN-WC-SOS')!, quantity: 2 },
    { catalog: getTemplate('mobiletti')!.catalog.find((c) => c.code === 'SAN-LAV-60')!, quantity: 4 },
    { catalog: getTemplate('mobiletti')!.catalog.find((c) => c.code === 'BOX-90')!, quantity: 1 },
  ]);

  const listinoLines: SupplierDocLine[] = getTemplate('ceramiche')!.catalog.map((item, idx) => ({
    lineNumber: idx + 1,
    description: `${item.description}${item.format ? ` — ${item.format}` : ''}`,
    productCode: item.code,
    quantity: 1,
    unit: item.unit,
    unitPrice: item.unitPrice,
    amount: item.unitPrice,
    vatPct: 22,
    notes: item.m2PerBox ? `${item.m2PerBox} mq/collo` : undefined,
  }));

  return [
    buildSupplierDocument({
      id: 'doc-ship-003',
      category: 'profili',
      kind: 'DDT',
      documentNumber: '445/2026',
      documentDate: daysFromToday(-5),
      lines: profiliLines,
      seed: 'demo-profili-ddt',
      linkedShipmentId: 'ship-003',
      linkedSupplierId: 'sup-profili-design',
      linkedPurchaseRequestId: 'pr-001',
      transport: { packages: 40, grossWeightKg: 186, netWeightKg: 172, reason: 'Vendita', carrier: 'BRT Express', trackingCode: 'BRT44520260712' },
      orderReference: 'OA-2026-0042',
    }),
    buildSupplierDocument({
      id: 'doc-ship-004',
      category: 'rubinetteria',
      kind: 'DDT',
      documentNumber: '118/2026',
      documentDate: daysFromToday(-2),
      lines: rubLines,
      seed: 'demo-rub-ddt',
      linkedSupplierId: 'sup-rub-lombarda',
      relatedDocuments: [{ type: 'Ordine', number: 'OA-2026-0051', date: daysFromToday(-8) }],
      transport: { packages: 3, grossWeightKg: 24, netWeightKg: 21, reason: 'Vendita', carrier: 'GLS Italy', trackingCode: 'GLS1182026PD' },
      orderReference: 'OA-2026-0051',
    }),
    buildSupplierDocument({
      id: 'doc-ship-001',
      category: 'ceramiche',
      kind: 'FATTURA',
      documentNumber: '1204/2026',
      documentDate: daysFromToday(-18),
      lines: ceramicheLines,
      seed: 'demo-ceramiche-ft',
      linkedSupplierId: 'sup-gres-italia',
      relatedDocuments: [{ type: 'DDT', number: '892/2026', date: daysFromToday(-90), lineRefs: '1' }],
      transport: { packages: 15, grossWeightKg: 420, netWeightKg: 395, reason: 'Vendita', carrier: 'Fercam Spa' },
      orderReference: 'OA-2026-0038',
      paymentTerms: [{ method: 'Bonifico bancario', dueDate: daysFromToday(-3), amount: computeTotals(ceramicheLines).total }],
    }),
    buildSupplierDocument({
      id: 'doc-listino-gres',
      category: 'ceramiche',
      kind: 'LISTINO',
      documentNumber: 'LIST-2026-01',
      documentDate: daysFromToday(-30),
      lines: listinoLines,
      seed: 'demo-ceramiche-listino',
      linkedSupplierId: 'sup-gres-italia',
      listinoValidFrom: daysFromToday(-30),
      listinoValidTo: daysFromToday(335),
    }),
    buildSupplierDocument({
      id: 'doc-mobiletti-001',
      category: 'mobiletti',
      kind: 'FATTURA',
      documentNumber: '1897/2026',
      documentDate: daysFromToday(-12),
      lines: mobilettiLines,
      seed: 'demo-mobiletti-ft',
      linkedSupplierId: 'sup-arredo-nord',
      relatedDocuments: [{ type: 'DDT', number: 'BW/2026/001897', date: daysFromToday(-12), lineRefs: '1-4' }],
      paymentTerms: [
        { method: 'RIBA 60 gg', dueDate: daysFromToday(48), amount: round2(computeTotals(mobilettiLines).total * 0.5) },
        { method: 'RIBA 90 gg', dueDate: daysFromToday(78), amount: round2(computeTotals(mobilettiLines).total * 0.5) },
      ],
      transport: { packages: 9, grossWeightKg: 420, netWeightKg: 385, reason: 'Vendita', carrier: 'DHL Freight' },
      orderReference: 'OA-2026-0067',
    }),
  ];
}

let documentRegistry: Record<string, SupplierElectronicDocument> = {};

export function initDemoSupplierDocuments(docs: SupplierElectronicDocument[]): void {
  documentRegistry = Object.fromEntries(docs.map((d) => [d.id, d]));
}

export function getDemoSupplierDocument(id: string): SupplierElectronicDocument | undefined {
  return documentRegistry[id];
}

export function getAllDemoSupplierDocuments(): SupplierElectronicDocument[] {
  return Object.values(documentRegistry);
}

export function getDemoSupplierDocumentByShipment(shipmentId: string): SupplierElectronicDocument | undefined {
  return Object.values(documentRegistry).find((d) => d.linkedShipmentId === shipmentId);
}
