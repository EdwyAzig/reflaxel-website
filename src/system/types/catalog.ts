export type CollectionType =
  | 'PIASTRELLE_GRES'
  | 'SANITARI'
  | 'MOBILI_BAGNO'
  | 'BOX_DOCCIA'
  | 'PIATTI_DOCCIA'
  | 'RUBINETTERIA'
  | 'ACCESSORI_BAGNO'
  | 'PROFILI'
  | 'MATERIALI_TECNICI'
  | 'ARREDO_COMPLEMENTI';

export type CatalogVisibility =
  | 'DRAFT'
  | 'TO_VERIFY'
  | 'INTERNAL_ONLY'
  | 'SHOWROOM'
  | 'CUSTOMER'
  | 'HIDDEN'
  | 'DISCONTINUED'
  | 'PRICE_STALE';

export type CustomerPriceMode =
  | 'STANDARD'
  | 'DISCOUNTED'
  | 'MINIMUM'
  | 'PROMO'
  | 'INTERNAL'
  | 'TBD';

export type PairingKind = 'RECOMMENDED' | 'COMPATIBLE' | 'ACCESSORY';

export type CatalogViewMode = 'internal' | 'customer';

export interface SupplierCatalog {
  id: string;
  supplierId: string;
  name: string;
  year?: number | null;
  sourceFile?: string | null;
  notes?: string | null;
  validFrom?: string | null;
  validTo?: string | null;
  importedAt?: string | null;
  supplier?: { id: string; name: string };
  _count?: { collections?: number; products?: number };
}

export type PriceProvenance = 'MANUAL' | 'EXCEL' | 'VAULT' | 'METEL' | 'CATALOG_INGEST' | 'DDT';

export interface CatalogImportReviewRow {
  supplierCode: string;
  name: string;
  collection: string;
  proposedCollectionType: CollectionType;
  listPrice: number | null;
  unit: string;
  format?: string;
  status: 'new' | 'update' | 'duplicate' | 'noPrice' | 'fileDuplicate' | 'possible_match';
  selected: boolean;
  markToVerify: boolean;
  existingProductId?: string;
  changes?: string[];
  normalizedCode?: string;
  matchNote?: string;
  confidence?: number | null;
  matchType?: 'code' | 'ean' | 'fuzzy' | 'file' | null;
  ean?: string | null;
  fuzzyCandidateName?: string | null;
}

export interface CatalogImportPreview {
  newProducts: Array<{ supplierCode: string; name: string; collection?: string }>;
  updatedProducts: Array<{ supplierCode: string; name: string; changes: string[] }>;
  duplicates: Array<{ supplierCode: string; name: string }>;
  noPrice: Array<{ supplierCode: string; name: string }>;
  fileDuplicates?: Array<{ supplierCode: string; name: string }>;
  possibleMatches?: Array<{
    supplierCode: string;
    name: string;
    confidence?: number;
    candidateName?: string;
  }>;
  collections: Array<{ name: string; type: CollectionType; productCount: number }>;
}

export interface PublicCatalogProduct {
  id: string;
  name: string;
  format?: string | null;
  color?: string | null;
  surface?: string | null;
  thickness?: string | null;
  material?: string | null;
  unit: string;
  description?: string | null;
  imageUrl?: string | null;
  images?: CatalogProductImage[];
  technicalSheetUrl?: string | null;
  typeAttributes?: Record<string, unknown>;
  soldInShowroom?: boolean;
  onDisplay?: boolean;
  availabilityStatus?: AvailabilityStatus;
  showPrice: boolean;
  customerPrice?: number | null;
  priceLabel?: string | null;
  collection?: {
    id?: string;
    name: string;
    type?: CollectionType;
    mood?: string | null;
    coverImageUrl?: string | null;
    description?: string | null;
  } | null;
  stock?: {
    boxesInStock: number;
    totalSqm: number;
    availabilityStatus?: string;
  } | null;
  inventoryProductId?: string | null;
}

export interface Collection {
  id: string;
  supplierCatalogId?: string | null;
  supplierId: string;
  name: string;
  slug: string;
  type: CollectionType;
  visibility: CatalogVisibility;
  coverImageUrl?: string | null;
  description?: string | null;
  mood?: string | null;
  attributes?: Record<string, unknown>;
  supplier?: { id: string; name: string };
  supplierCatalog?: SupplierCatalog | null;
  products?: CatalogProduct[];
  pairingsFrom?: CollectionPairing[];
  _count?: { products?: number };
  productCount?: number;
  formats?: string[];
  colors?: string[];
}

export interface CollectionPairing {
  id: string;
  fromCollectionId: string;
  toCollectionId?: string | null;
  toProductId?: string | null;
  kind: PairingKind;
  label?: string | null;
  sortOrder: number;
  toCollection?: Collection | null;
  toProduct?: CatalogProduct | null;
}

export type AvailabilityStatus = 'IN_STOCK' | 'ON_ORDER' | 'MADE_TO_ORDER' | 'UNKNOWN';

export interface CatalogProductImage {
  id?: string;
  url: string;
  caption?: string | null;
  isPrimary?: boolean;
  sortOrder?: number;
}

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  IN_STOCK: 'In magazzino',
  ON_ORDER: 'Su ordinazione',
  MADE_TO_ORDER: 'Su misura',
  UNKNOWN: 'Disponibilità da verificare',
};

export interface CatalogProductPricing {
  id: string;
  catalogProductId: string;
  listPrice?: number | null;
  supplierDiscountPercent?: number | null;
  netPurchasePrice?: number | null;
  transportCostEstimate?: number | null;
  internalRealCost?: number | null;
  vatRate?: number | null;
  markupPercent?: number | null;
  suggestedCustomerPrice?: number | null;
  manualCustomerPrice?: number | null;
  /** Prezzo cliente manuale ivato — valore esatto inserito dall'utente */
  manualCustomerPriceGross?: number | null;
  minimumCustomerPrice?: number | null;
  promoPrice?: number | null;
  internalOnlyPrice?: number | null;
  discountedCustomerPrice?: number | null;
  priceMode: CustomerPriceMode;
  roundingRule?: string | null;
  validFrom?: string | null;
  validTo?: string | null;
  source?: string | null;
  deliveryLeadDays?: number | null;
  deliveryNote?: string | null;
  availabilityStatus?: AvailabilityStatus | null;
  needsSupplierVerification?: boolean | null;
  supplierVerifiedAt?: string | null;
  priceProvenance?: PriceProvenance | string | null;
  priceSourceRef?: string | null;
  priceSourceAt?: string | null;
}

export interface CatalogProduct {
  id: string;
  internalId: string;
  supplierCode: string;
  name: string;
  categoryId?: string | null;
  supplierId: string;
  collectionId?: string | null;
  supplierCatalogId?: string | null;
  inventoryProductId?: string | null;
  unit: string;
  unitsPerBox?: number;
  description?: string | null;
  status?: string;
  visibility?: CatalogVisibility;
  imageUrl?: string | null;
  images?: CatalogProductImage[];
  technicalSheetUrl?: string | null;
  soldInShowroom?: boolean;
  onDisplay?: boolean;
  notes?: string | null;
  internalNotes?: string | null;
  catalog?: string | null;
  collection?: string | null;
  color?: string | null;
  material?: string | null;
  format?: string | null;
  thickness?: string | null;
  surface?: string | null;
  typeAttributes?: Record<string, unknown>;
  ean?: string | null;
  baseNetPrice?: number | null;
  markupPercent?: number | null;
  vatPercent?: number | null;
  showSalePrice?: boolean;
  supplier?: { id: string; name: string; orderEmail?: string | null };
  collectionRef?: Collection | null;
  supplierCatalog?: SupplierCatalog | null;
  inventoryProduct?: {
    id: string;
    code: string;
    description: string;
    boxesInStock: number;
    totalSqm: number;
  } | null;
  pricing?: CatalogProductPricing | null;
  prices?: ProductPriceHistory[];
  pairedAs?: CollectionPairing[];
}

export interface ProductPriceHistory {
  id: string;
  catalogProductId: string;
  listPrice: number;
  discountPercent: number;
  netPrice: number;
  vatRate: number;
  transportCostEstimate: number;
  validFrom?: string | null;
  validTo?: string | null;
  source?: string | null;
  createdAt: string;
}

export interface CatalogDashboardStats {
  noPurchasePrice: number;
  noCustomerPrice: number;
  noImage: number;
  noCollection: number;
  collectionsNoCover: number;
  toVerify: number;
  discontinued: number;
  expiredPrices: number;
  notLinkedInventory: number;
  totalProducts: number;
  totalCollections: number;
}

export const COLLECTION_TYPE_LABELS: Record<CollectionType, string> = {
  PIASTRELLE_GRES: 'Piastrelle / Gres',
  SANITARI: 'Sanitari',
  MOBILI_BAGNO: 'Mobili bagno',
  BOX_DOCCIA: 'Box doccia',
  PIATTI_DOCCIA: 'Piatti doccia',
  RUBINETTERIA: 'Rubinetteria',
  ACCESSORI_BAGNO: 'Accessori bagno',
  PROFILI: 'Profili',
  MATERIALI_TECNICI: 'Materiali tecnici',
  ARREDO_COMPLEMENTI: 'Arredo / Complementi',
};

export const VISIBILITY_LABELS: Record<CatalogVisibility, string> = {
  DRAFT: 'Bozza',
  TO_VERIFY: 'Da verificare',
  INTERNAL_ONLY: 'Solo interno',
  SHOWROOM: 'Visibile showroom',
  CUSTOMER: 'Visibile cliente',
  HIDDEN: 'Nascosto',
  DISCONTINUED: 'Fuori produzione',
  PRICE_STALE: 'Prezzo da aggiornare',
};

export const CUSTOMER_VISIBLE_VISIBILITIES: CatalogVisibility[] = [
  'SHOWROOM',
  'CUSTOMER',
];
