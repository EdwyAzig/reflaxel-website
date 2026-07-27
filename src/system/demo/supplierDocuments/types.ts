/** Supplier document templates for demo — style based on real Italian e-invoice / DDT layouts. */

export type SupplierDocCategory = 'profili' | 'ceramiche' | 'rubinetteria' | 'mobiletti';

export type SupplierDocKind = 'DDT' | 'FATTURA' | 'LISTINO';

export interface SupplierDocParty {
  name: string;
  vat: string;
  taxId: string;
  address: string;
  city: string;
  zip: string;
  province: string;
  phone?: string;
  email?: string;
}

export interface SupplierDocLine {
  lineNumber: number;
  description: string;
  productCode?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPct?: number;
  amount: number;
  vatPct: number;
  isReference?: boolean;
  notes?: string;
}

export interface SupplierDocRelated {
  type: string;
  number: string;
  date: string;
  lineRefs?: string;
}

export interface SupplierElectronicDocument {
  id: string;
  category: SupplierDocCategory;
  kind: SupplierDocKind;
  documentNumber: string;
  documentDate: string;
  receptionDate?: string;
  supplier: SupplierDocParty;
  buyer: SupplierDocParty;
  lines: SupplierDocLine[];
  relatedDocuments?: SupplierDocRelated[];
  transport?: {
    packages?: number;
    grossWeightKg?: number;
    netWeightKg?: number;
    reason?: string;
    carrier?: string;
    trackingCode?: string;
  };
  paymentTerms?: Array<{ method: string; dueDate: string; amount: number }>;
  totals: { taxable: number; vat: number; total: number };
  linkedShipmentId?: string;
  linkedSupplierId?: string;
  linkedPurchaseRequestId?: string;
  seed: string;
  branding: {
    supplierLogoUrl: string;
    buyerLogoUrl: string;
    accentColor: string;
    accentLight: string;
    tagline: string;
    website: string;
  };
  metadata: {
    issueDateTime: string;
    sdiProtocol: string;
    orderReference?: string;
    rea: string;
    shareCapital: string;
    iban: string;
    bankName: string;
    listinoValidFrom?: string;
    listinoValidTo?: string;
  };
}

export interface SupplierCatalogItem {
  code: string;
  description: string;
  unit: string;
  unitPrice: number;
  vatPct?: number;
  category: SupplierDocCategory;
  /** Maps to demo inventory product id when linked. */
  inventoryProductId?: string;
  format?: string;
  m2PerBox?: number;
}

export interface SupplierDocumentTemplate {
  id: SupplierDocCategory;
  label: string;
  defaultKind: SupplierDocKind;
  supplier: SupplierDocParty;
  catalog: SupplierCatalogItem[];
}
