import type { SupplierCatalogItem, SupplierDocumentTemplate } from './types';

const PROFILI_CATALOG: SupplierCatalogItem[] = [
  { code: 'PRF-LUC-8', description: 'Profilo L 8 mm LUCIDO', unit: 'PZ', unitPrice: 2.85, vatPct: 22, category: 'profili', inventoryProductId: 'prod-jolly-10' },
  { code: 'PRF-LUC-10', description: 'Profilo L 10 mm LUCIDO', unit: 'PZ', unitPrice: 3.1, vatPct: 22, category: 'profili', inventoryProductId: 'prod-jolly-10' },
  { code: 'PRF-SAT-8', description: 'Profilo L 8 mm SATINATO', unit: 'PZ', unitPrice: 2.95, vatPct: 22, category: 'profili', inventoryProductId: 'prod-jolly-10' },
  { code: 'PRF-SAT-10', description: 'Profilo L 10 mm SATINATO', unit: 'PZ', unitPrice: 3.2, vatPct: 22, category: 'profili', inventoryProductId: 'prod-jolly-10' },
  { code: 'PRF-ANG-8', description: 'Profilo angolare 8 mm', unit: 'PZ', unitPrice: 3.45, vatPct: 22, category: 'profili' },
  { code: 'PRF-ANG-10', description: 'Profilo angolare 10 mm', unit: 'PZ', unitPrice: 3.65, vatPct: 22, category: 'profili' },
  { code: 'PRF-END', description: 'Profilo chiusura terminale', unit: 'PZ', unitPrice: 1.9, vatPct: 22, category: 'profili' },
  { code: 'PRF-INT', description: 'Profilo di giunzione interno', unit: 'PZ', unitPrice: 2.4, vatPct: 22, category: 'profili' },
];

const CERAMICHE_CATALOG: SupplierCatalogItem[] = [
  { code: 'GRS-60X120-01', description: 'Gres effetto marmo 60×120 cm', unit: 'MQ', unitPrice: 18.5, vatPct: 22, category: 'ceramiche', inventoryProductId: 'prod-stone-60', format: '60×120', m2PerBox: 1.44 },
  { code: 'GRS-20X120-WD', description: 'Gres effetto legno 20×120 cm', unit: 'MQ', unitPrice: 21, vatPct: 22, category: 'ceramiche', inventoryProductId: 'prod-rovere-120', format: '20×120', m2PerBox: 1.26 },
  { code: 'GRS-60X60-02', description: 'Gres effetto legno 60×60 cm', unit: 'MQ', unitPrice: 14.2, vatPct: 22, category: 'ceramiche', inventoryProductId: 'prod-stone-60', format: '60×60', m2PerBox: 1.08 },
  { code: 'GRS-30X60-03', description: 'Gres effetto cemento 30×60 cm', unit: 'MQ', unitPrice: 11.8, vatPct: 22, category: 'ceramiche', format: '30×60', m2PerBox: 1.08 },
  { code: 'GRS-120X120-04', description: 'Gres effetto pietra 120×120 cm', unit: 'MQ', unitPrice: 24.9, vatPct: 22, category: 'ceramiche', format: '120×120', m2PerBox: 1.44 },
  { code: 'GRS-OUT-05', description: 'Gres da esterno antiscivolo 60×60', unit: 'MQ', unitPrice: 16.5, vatPct: 22, category: 'ceramiche', format: '60×60', m2PerBox: 1.08 },
  { code: 'GRS-MOS-06', description: 'Mosaico gres 30×30 cm', unit: 'MQ', unitPrice: 22.0, vatPct: 22, category: 'ceramiche', format: '30×30', m2PerBox: 0.9 },
];

const RUBINETTERIA_CATALOG: SupplierCatalogItem[] = [
  { code: 'RUB-LAV-01', description: 'Miscelatore lavabo monocomando cromo', unit: 'NR', unitPrice: 48.5, vatPct: 22, category: 'rubinetteria', inventoryProductId: 'prod-miscelatore' },
  { code: 'RUB-LAV-02', description: 'Miscelatore lavabo alto cromo', unit: 'NR', unitPrice: 62.0, vatPct: 22, category: 'rubinetteria', inventoryProductId: 'prod-miscelatore' },
  { code: 'RUB-DOC-01', description: 'Miscelatore doccia incasso', unit: 'NR', unitPrice: 89.0, vatPct: 22, category: 'rubinetteria' },
  { code: 'RUB-CUC-01', description: 'Miscelatore cucina con doccetta estraibile', unit: 'NR', unitPrice: 115.0, vatPct: 22, category: 'rubinetteria' },
  { code: 'RUB-BID-01', description: 'Miscelatore bidet', unit: 'NR', unitPrice: 42.0, vatPct: 22, category: 'rubinetteria' },
  { code: 'RUB-ACC-01', description: 'Piletta click-clack cromata', unit: 'NR', unitPrice: 8.5, vatPct: 22, category: 'rubinetteria' },
  { code: 'RUB-ACC-02', description: 'Flessibile doccia 175 cm', unit: 'NR', unitPrice: 12.0, vatPct: 22, category: 'rubinetteria' },
];

const MOBILETTI_CATALOG: SupplierCatalogItem[] = [
  { code: 'MOB-MONO-80', description: 'Mobile bagno monoblocco 80 cm bianco lucido', unit: 'NR', unitPrice: 285.0, vatPct: 22, category: 'mobiletti' },
  { code: 'MOB-MONO-100', description: 'Mobile bagno monoblocco 100 cm rovere', unit: 'NR', unitPrice: 340.0, vatPct: 22, category: 'mobiletti' },
  { code: 'MOB-SOS-80', description: 'Mobile sospeso 80 cm con cassetti soft-close', unit: 'NR', unitPrice: 420.0, vatPct: 22, category: 'mobiletti' },
  { code: 'SAN-WC-SOS', description: 'WC sospeso rimless con sedile soft-close', unit: 'NR', unitPrice: 195.0, vatPct: 22, category: 'mobiletti' },
  { code: 'SAN-LAV-60', description: 'Lavabo soprapiano 60 cm ceramica', unit: 'NR', unitPrice: 128.0, vatPct: 22, category: 'mobiletti', inventoryProductId: 'prod-lavabo-60' },
  { code: 'SAN-LAV-80', description: 'Lavabo soprapiano 80 cm ceramica', unit: 'NR', unitPrice: 156.0, vatPct: 22, category: 'mobiletti', inventoryProductId: 'prod-lavabo-60' },
  { code: 'BOX-90', description: 'Box doccia angolare 90×90 cm cristallo 6 mm', unit: 'NR', unitPrice: 380.0, vatPct: 22, category: 'mobiletti' },
  { code: 'BOX-120', description: 'Box doccia frontale 120 cm walk-in', unit: 'NR', unitPrice: 520.0, vatPct: 22, category: 'mobiletti' },
];

export const SUPPLIER_DOCUMENT_TEMPLATES: Record<string, SupplierDocumentTemplate> = {
  profili: {
    id: 'profili',
    label: 'Profili alluminio',
    defaultKind: 'DDT',
    supplier: {
      name: 'Profili & Design SpA',
      vat: 'IT01234567890',
      taxId: '01234567890',
      address: 'Via dell\'Industria 14',
      city: 'Vicenza',
      zip: '36100',
      province: 'VI',
      phone: '0444 123456',
      email: 'logistica@profilidesign.it',
    },
    catalog: PROFILI_CATALOG,
  },
  ceramiche: {
    id: 'ceramiche',
    label: 'Gres porcellanato',
    defaultKind: 'FATTURA',
    supplier: {
      name: 'Gres Italia Distribuzione Srl',
      vat: 'IT09876543210',
      taxId: '09876543210',
      address: 'Zona Industriale Nord, Lotto 7',
      city: 'Sassuolo',
      zip: '41049',
      province: 'MO',
      phone: '0536 987654',
      email: 'ordini@grestitalia.it',
    },
    catalog: CERAMICHE_CATALOG,
  },
  rubinetteria: {
    id: 'rubinetteria',
    label: 'Rubinetteria',
    defaultKind: 'FATTURA',
    supplier: {
      name: 'Rubinetteria Lombarda Srl',
      vat: 'IT04567891234',
      taxId: '04567891234',
      address: 'Via Manifattura 22',
      city: 'Lumezzane',
      zip: '25065',
      province: 'BS',
      phone: '030 456789',
      email: 'vendite@rubinetterialombarda.it',
    },
    catalog: RUBINETTERIA_CATALOG,
  },
  mobiletti: {
    id: 'mobiletti',
    label: 'Arredo bagno',
    defaultKind: 'FATTURA',
    supplier: {
      name: 'Arredo Bagno Nord SpA',
      vat: 'IT03456789123',
      taxId: '03456789123',
      address: 'Via Commercio 88',
      city: 'Pordenone',
      zip: '33170',
      province: 'PN',
      phone: '0434 567890',
      email: 'ordini@arredobagnonord.it',
    },
    catalog: MOBILETTI_CATALOG,
  },
};

export const FLEXIUS_BUYER = {
  name: 'Flexius Industries Srl',
  vat: 'IT05123456789',
  taxId: '05123456789',
  address: 'Via Galileo Galilei 12',
  city: 'Padova',
  zip: '35100',
  province: 'PD',
  recipientCode: 'M5UXCR1',
};

export function getCatalogByCategory(category: string): SupplierCatalogItem[] {
  return SUPPLIER_DOCUMENT_TEMPLATES[category]?.catalog ?? [];
}

export function getTemplate(category: string): SupplierDocumentTemplate | undefined {
  return SUPPLIER_DOCUMENT_TEMPLATES[category];
}

export function listAllCatalogItems(): SupplierCatalogItem[] {
  return Object.values(SUPPLIER_DOCUMENT_TEMPLATES).flatMap((t) => t.catalog);
}
