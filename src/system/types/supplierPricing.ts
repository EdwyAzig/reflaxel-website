export type SupplierPricingDocType = 'purchase_request' | 'supplier_invoice' | 'shipment';

export interface SupplierPricingLine {
  lineIndex: number;
  purchaseRequestItemId?: string | null;
  catalogProductId?: string | null;
  productCode: string;
  description: string;
  quantity: number;
  quantityLabel: string;
  unit: string;
  supplierName?: string | null;
  costUnitNet: number | null;
  costTotalNet: number | null;
  expectedCostUnitNet: number | null;
  confirmedCostUnitNet: number | null;
  suggestedSellUnitGross: number | null;
  marginNet: number | null;
  marginPercent: number | null;
  isTile: boolean;
  costSource: 'confirmed' | 'expected' | 'catalog' | 'internal_real' | 'ddt_line' | 'excluded_tiles' | 'missing' | 'invoice_header';
}

export interface SupplierPricingBreakdown {
  id: string;
  docType: SupplierPricingDocType;
  ref: string;
  supplierId: string;
  supplierName: string;
  date: string;
  status: string;
  invoiceAmount?: number | null;
  lines: SupplierPricingLine[];
  costTotalNet: number;
  sellTotalGross: number;
  marginNet: number;
  marginPercent: number | null;
  lineCount: number;
  linesWithoutCost: number;
}

export interface SupplierPricingSummaryRow {
  id: string;
  docType: SupplierPricingDocType;
  ref: string;
  supplierId: string;
  supplierName: string;
  date: string;
  status: string;
  costTotalNet: number;
  sellTotalGross: number;
  marginNet: number;
  marginPercent: number | null;
  lineCount: number;
  linesWithoutCost: number;
}

export interface SupplierPricingSummaryResponse {
  documents: SupplierPricingSummaryRow[];
  configured?: boolean;
  supplierIds?: string[];
  suppliers?: SupplierPricingSupplierConfig[];
  commercial: {
    defaultMarkup: number;
    defaultVat: number;
  };
}

export interface SupplierPricingSupplierConfig {
  id: string;
  name: string;
  category?: string | null;
  productCount: number;
}

export interface SupplierPricingConfigResponse {
  configured: boolean;
  supplierIds: string[];
  suppliers: SupplierPricingSupplierConfig[];
}

export type VaultCatalogIngestDocStatus =
  | 'ready'
  | 'possible_duplicate'
  | 'already_ingested'
  | 'no_lines'
  | 'all_in_catalog'
  | 'needs_supplier';

export interface VaultListinoPriceRow {
  supplierCode: string;
  name: string;
  listPrice: number | null;
  unit?: string;
  quantity?: number;
  priceSource?: 'unit' | 'amount';
}

export interface VaultCatalogIngestDocument {
  id: string;
  source: 'EMAIL' | 'UPLOAD';
  filename: string;
  supplierId: string | null;
  supplierName?: string | null;
  detectedType?: string | null;
  vaultStatus?: string | null;
  duplicateOfId?: string | null;
  createdAt?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  lineCount: number;
  fingerprint?: string;
  newCount: number;
  updateCount: number;
  skipCount: number;
  noPriceCount: number;
  status: VaultCatalogIngestDocStatus;
  selected: boolean;
  error?: string | null;
  possibleDuplicateOf?: {
    id: string;
    source: 'EMAIL' | 'UPLOAD';
    filename: string;
  } | null;
  reviewRows?: import('./catalog').CatalogImportReviewRow[];
  /** Righe grezze codice → prezzo dal parser listino */
  priceRows?: VaultListinoPriceRow[];
  pricedCount?: number;
  parseMethod?: string | null;
  /** Ultima scelta utente in "Leggi prezzi" */
  divideByQuantity?: boolean;
  priceParsedAt?: string | null;
  priceCacheVersion?: number;
  usedAi?: boolean;
  catalogIngest?: {
    appliedAt?: string;
    inserted?: number;
    updated?: number;
    skipped?: number;
    status?: string;
    duplicateOfVaultId?: string | null;
  } | null;
}

export interface VaultCatalogIngestPreviewResponse {
  documents: VaultCatalogIngestDocument[];
  total: number;
  ready: number;
  possibleDuplicates: number;
  needsSupplier?: number;
  vaultTotal?: number;
}

export interface VaultCatalogIngestConfirmResponse {
  inserted: number;
  updated: number;
  skipped: number;
  documentsProcessed: number;
  results: Array<{
    id: string;
    source: string;
    inserted?: number;
    updated?: number;
    skipped?: number | boolean;
    reason?: string;
  }>;
}
