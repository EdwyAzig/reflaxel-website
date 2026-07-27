
export type UnitType = 'SQM_BOX' | 'PIECE' | 'BOX' | 'KG' | 'LITER' | 'SET';
export type ProductCompletionStatus = 'COMPLETE' | 'INCOMPLETE' | 'TO_COMPLETE';
export type PalletStatus =
  | 'TO_LABEL'
  | 'AVAILABLE'
  | 'RESERVED'
  | 'PICKING'
  | 'PARTIAL'
  | 'EMPTY'
  | 'DAMAGED'
  | 'TO_CHECK'
  | 'CANCELLED'
  | 'TO_LINK'
  | 'IN_USE';

export interface Product {
  id: string;
  code: string;
  description: string;
  format: string; // e.g., "60x60"
  m2PerBox: number; // How many sqm in one box
  boxesInStock: number;
  totalSqm: number;
  category: string;
  unitType?: UnitType;
  completionStatus?: ProductCompletionStatus;
  priceNet: number;
  priceGross: number;
  supplier?: string; // Fornitore
  tone?: string;     // Tono
  caliber?: string;  // Calibro
  totalSquareMeters?: number; // Metri quadrati totali (opzionale)
  totalBoxes?: number; // Numero totale di colli (opzionale)
  isND?: boolean; // Non Disponibile sul canale
  minStock?: number;
  location?: string;
  imageUrl?: string;
  /** Componenti di un articolo-set (unitType SET) */
  setComponents?: ProductSetComponent[];
}

export interface ProductSetComponent {
  id?: string;
  componentProductId: string;
  quantity: number;
  sortOrder?: number;
  component?: Pick<Product, 'id' | 'code' | 'description' | 'format' | 'category' | 'boxesInStock' | 'totalSqm' | 'unitType' | 'm2PerBox'>;
}

export interface ProductSetInput {
  name: string;
  code: string;
  category: string;
  format?: string;
  supplier?: string;
  priceNet?: number;
  priceGross?: number;
  items: Array<{ componentProductId: string; quantity: number }>;
}

export interface MaterialCategory {
  id: string;
  slug: string;
  label: string;
  shortLabel?: string | null;
  sortOrder: number;
  usesSqm: boolean;
  isSystem: boolean;
}

export interface Client {
  id: string;
  type: 'PRIVATE' | 'COMPANY';
  name: string; // Or Ragione Sociale
  surname?: string; // Only for private
  taxId?: string; // CF (Optional now)
  vatNumber?: string; // P.IVA
  email?: string; // Optional
  phone?: string; // Optional (User removed it)
  address?: string;
  city?: string;
  zip?: string;
  province?: string;
  
  // New Biometric Fields for CF Calculation
  birthDate?: string;
  birthPlace?: string;
  gender?: 'M' | 'F';
}

export interface OrderItem {
  productId: string;
  productCode: string;
  description: string;
  format: string;
  quantityBoxes: number; // Colli
  quantitySqm: number; // Total m2 (Effettivi — da colli arrotondati)
  billingSqm?: number; // m² usati per €/mq (quantità richiesta dal cliente)
  unitPrice: number;
  totalPrice: number;
  priceType?: 'MQ' | 'PZ' | 'COLLO' | 'MANUAL' | 'OMAGGIO' | 'TBD';
  hidePrice?: boolean;
  deliveredBoxes?: number; // Colli già ritirati/consegnati (ritiro parziale)
  deliveredSqm?: number; // m² già ritirati (ritiro parziale)
  catalogProductId?: string;
  source?: 'inventory' | 'catalog' | 'manual';
}

export interface DeliveryInfo {
  method: 'PICKUP' | 'DELIVERY';
  date?: string;
  address?: string;
  city?: string;
  zip?: string;
  province?: string; // Added Province
  notes?: string;
  price?: number; // Costo spedizione
}

export interface PaymentTransaction {
  id: string;
  date: string;
  amount: number;
  method: 'BANK_TRANSFER' | 'CARD' | 'CASH' | 'CHECK';
  note?: string;
}

export interface PaymentInfo {
  method: 'BANK_TRANSFER' | 'CARD' | 'CASH' | 'CHECK'; // Default/Preferred method
  deposit: number; // Legacy field (Total Paid)
  history: PaymentTransaction[]; // NEW: List of transactions
  
  totalAmount: number; // Totale Finale Pagato (Scontato e Ivato)
  taxableAmount: number; // Imponibile
  vatAmount: number; // IVA
  vatRate: number; // Aliquota IVA (es: 4, 10, 22) - Default 22
  
  // New Fields
  taxMode: 'INCLUDED' | 'EXCLUDED'; // Input mode for the manual total
  manualTotalInput: number; // The raw number user typed
  discountPercent: number;
  discountFixed: number;
  roundUpTotal?: boolean; // Taglia i centesimi — calcoli su euro interi
  
  isPaid: boolean;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string; // e.g., #2026-0001
  date: string;
  clientId: string;
  
  // Snapshot of Client Data at time of order
  clientName: string;
  clientAddress?: string;
  clientCity?: string;
  clientZip?: string;
  clientProvince?: string;
  clientTaxId?: string; // CF or P.IVA depending on type
  clientPhone?: string; // Phone number
  clientEmail?: string; // Email address

  items: OrderItem[];
  delivery: DeliveryInfo;
  payment: PaymentInfo;
  status: 'DRAFT' | 'PENDING' | 'CONFIRMED' | 'READY' | 'SCHEDULED' | 'DELIVERED' | 'CLOSED' | 'CANCELLED';
  hideTotals?: boolean;
}

// DDT History Types
export interface ShipmentItem {
  productCode: string;
  description: string;
  format: string;
  category?: string;
  unitType?: 'SQM' | 'PIECES';
  quantityBoxes: number | null;
  quantitySqm: number;
  quantityPieces?: number;
  m2PerBox?: number;
  /** Prezzo netto unitario da DDT/fattura (quando disponibile) */
  unitNetPrice?: number | null;
  /** Totale netto riga da documento */
  lineTotalNet?: number | null;
  isND?: boolean;
  /** Mq presenti ma colli non ancora indicati sul DDT */
  missingColli?: boolean;
}

export interface Shipment {
  id: string;
  purchaseRequestId?: string;
  date: string;
  documentNumber: string;
  supplier: string;
  items: ShipmentItem[];
  totalBoxes: number;
  totalSqm: number;
  status?: 'PROVISIONAL' | 'CONFIRMED' | 'CANCELLED';
}

export interface Pallet {
  id: string;
  code: string;
  productId: string | null;
  product?: Product | null;
  quantityBoxes: number;
  quantitySqm?: number;
  quantityPieces?: number;
  shipmentId?: string | null;
  shipment?: {
    id: string;
    documentNumber: string;
    date: string;
    supplier: string;
    status?: string;
  } | null;
  location?: string;
  note?: string;
  status?: PalletStatus;
  loadId?: string | null;
  tone?: string;
  caliber?: string;
  unitType?: UnitType;
}

/** Risposta GET /api/pallets/by-qr con bancali dello stesso prodotto */
export interface PalletByQrResult extends Pallet {
  similarPallets?: Pallet[];
}

export interface StockMovement {
  id: string;
  type: 'SHIPMENT_IN' | 'ORDER_OUT' | 'ADJUSTMENT' | 'PALLET_ALLOC';
  productId: string;
  qtyBoxesDelta: number;
  qtySqmDelta: number;
  refOrderId?: string | null;
  refShipmentId?: string | null;
  note?: string | null;
  createdAt: string;
  shipment?: { id: string; documentNumber: string; status?: string } | null;
  order?: { id: string; internalId?: string } | null;
}

export interface PalletMovement {
  id: string;
  palletId: string;
  type: 'RECEIVE' | 'MOVE' | 'PICK' | 'ADJUST' | 'EMPTY' | 'ISSUE';
  fromLocation?: string | null;
  toLocation?: string | null;
  boxesDelta: number;
  sqmDelta: number;
  pieceDelta: number;
  note?: string | null;
  createdAt: string;
}

export interface PalletIssue {
  id: string;
  palletId: string;
  issueType: string;
  notes?: string | null;
  photoUrl?: string | null;
  status: 'OPEN' | 'RESOLVED';
  createdAt: string;
  createdBy?: { id: string; name: string } | null;
}

export interface PalletLabelData {
  qrType: string;
  qrData: string;
  palletCode: string;
  productName: string;
  productCode: string;
  format: string;
  supplier?: string | null;
  quantity: string;
  location: string;
  status: string;
  toneCaliber?: string | null;
  ddt?: string | null;
  price?: string | null;
  notes?: string | null;
  layout: 'compact' | 'large';
}

export interface ShipmentAllocationLine {
  lineIndex: number;
  productCode: string;
  productId?: string | null;
  description: string;
  format: string;
  declaredBoxes: number;
  declaredSqm: number;
  allocatedBoxes: number;
  allocatedSqm: number;
  differenceBoxes: number;
  differenceSqm: number;
  pallets: Array<{
    id: string;
    code: string;
    boxesQty: number;
    sqmQty: number;
    status: string;
    location?: string | null;
  }>;
}

export interface WarehouseNotification {
  id: string;
  timestamp: string;
  message: string;
  items: { productId: string; quantityBoxes: number; quantitySqm: number }[];
}

export interface WarehouseLocation {
  id: string;
  code: string;
  aisle?: string | null;
  rack?: string | null;
  slot?: string | null;
  label?: string | null;
  mapLabel?: string | null;
  isActive: boolean;
  floorId?: string | null;
  zoneId?: string | null;
  x?: number | null;
  y?: number | null;
  width?: number | null;
  height?: number | null;
  rotation?: number | null;
}

export interface EmailTask {
  id: string;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  isCompleted: boolean;
  emailMessageId?: string | null;
  assignedTo?: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: { id: string; name: string; role: string } | null;
  emailMessage?: { id: string; subject: string; from?: string; date?: string } | null;
}

export type EmailWorkflowStatus =
  | 'NEW'
  | 'TO_CLASSIFY'
  | 'ACTION_REQUIRED'
  | 'WAITING_REPLY'
  | 'LINKED'
  | 'IMPORTED'
  | 'HANDLED'
  | 'ARCHIVED'
  | 'ERROR';

export type EmailDocumentStatus =
  | 'RECEIVED'
  | 'TO_CLASSIFY'
  | 'TO_IMPORT'
  | 'IMPORTED'
  | 'ARCHIVED'
  | 'ERROR';

export interface EmailSuggestion {
  type: string;
  label: string;
  reason: string;
  confidence: number;
  targetId?: string;
}

export interface EmailDocument {
  id: string;
  emailMessageId: string;
  filename: string;
  mimeType?: string | null;
  fileSize?: number | null;
  fileUrl?: string | null;
  documentStatus: EmailDocumentStatus;
  documentOrigin?: 'RECEIVED' | 'SENT' | 'UNKNOWN';
  senderLabel?: string;
  detectedType?: string | null;
  linkedSupplierId?: string | null;
  linkedClientId?: string | null;
  linkedPurchaseRequestId?: string | null;
  linkedOrderId?: string | null;
  linkedShipmentId?: string | null;
  linkedInvoiceId?: string | null;
  createdAt: string;
  emailMessage?: {
    id: string;
    subject?: string;
    from?: string;
    to?: string;
    direction?: 'IN' | 'OUT';
    date?: string;
    category?: string;
    workflowStatus?: EmailWorkflowStatus;
    supplier?: { id: string; name: string };
    client?: { id: string; name: string; surname?: string };
  };
}

export type VaultDocumentStatus = 'PENDING' | 'PROCESSING' | 'APPLIED' | 'DUPLICATE' | 'ERROR' | 'ARCHIVED';

export type DocumentProcessingActionType =
  | 'INVOICE_CREATED'
  | 'INVOICE_UPDATED'
  | 'INVOICE_MATCHED'
  | 'PAYMENT_ADDED'
  | 'PAYMENT_KEPT'
  | 'PAYMENT_UPDATED'
  | 'PAYMENT_SKIPPED'
  | 'DDT_CREATED'
  | 'DDT_LINKED'
  | 'DDT_ITEMS_UPDATED'
  | 'USER_VERIFIED'
  | 'ALREADY_IN_SYSTEM'
  | 'DUPLICATE_DETECTED';

export interface DocumentProcessingAction {
  type: DocumentProcessingActionType;
  entityId?: string;
  label: string;
  dueDate?: string;
  amount?: number;
  isPaid?: boolean;
  reason?: string;
  previousAmount?: number;
}

export interface DocumentProcessingLogSection {
  applied: boolean;
  confidence?: number;
  vaultStatus?: VaultDocumentStatus;
  entityId?: string;
  linked?: boolean;
}

export interface DocumentProcessingLog {
  summary: string;
  documentType?: string;
  confidence?: number;
  vaultStatus?: VaultDocumentStatus;
  duplicateOfId?: string;
  duplicateSource?: 'EMAIL' | 'UPLOAD';
  userVerified?: boolean;
  verifiedAt?: string;
  invoice?: DocumentProcessingLogSection;
  ddt?: DocumentProcessingLogSection;
  actions: DocumentProcessingAction[];
  warnings: string[];
  processedAt?: string;
  parserMeta?: {
    parserMode?: string;
    usedDeterministic?: boolean;
    usedAi?: boolean;
    aiAvailable?: boolean;
    activeSource?: 'parser' | 'ai' | null;
    aiFallbackReason?: string | null;
    aiSkippedReason?: string | null;
    overallConfidence?: number;
    needsReview?: boolean;
    combinedInvoiceDdt?: boolean;
    supplierTrust?: number | null;
    parserTrusted?: boolean;
    learnedCombined?: boolean;
    classificationReason?: string | null;
    extraction?: {
      extractMethod?: string;
      rawTextPreview?: string;
      charCount?: number;
      needsOcr?: boolean;
    };
    reconciliationWarnings?: string[];
  };
  reconciliation?: DocumentReconciliationReport | null;
}

export interface ParsedDocumentLine {
  code?: string;
  productCode?: string;
  description?: string;
  originalDescription?: string;
  sourceDescription?: string;
  category?: string;
  unitType?: string;
  format?: string;
  boxes?: number;
  totalSqm?: number;
  pieces?: number;
  lineConfidence?: number;
  memoryMatch?: boolean;
  parseIdentity?: 'parser' | 'ai';
}

export type DocumentParseIdentity = 'parser' | 'ai' | 'manual';

export interface DocumentParseIdentityPreview {
  ddtParsed?: Record<string, unknown>;
  invParsed?: Record<string, unknown>;
  itemDetails?: ParsedDocumentLine[];
  available?: boolean;
}

export type ProvenanceSource = 'parser' | 'ai' | 'memory' | 'manual';

export interface DocumentParseProvenance {
  source: DocumentParseIdentity | 'human';
  headerFields?: Record<string, ProvenanceSource | null>;
  items?: ProvenanceSource[];
}

export interface DocumentParseMeta {
  parserMode?: string;
  usedDeterministic?: boolean;
  usedAi?: boolean;
  aiAvailable?: boolean;
  activeSource?: DocumentParseIdentity | null;
  overallConfidence?: number;
  needsReview?: boolean;
  combinedInvoiceDdt?: boolean;
  supplierTrust?: number | null;
  parserTrusted?: boolean;
  learnedCombined?: boolean;
  aiSkippedReason?: string | null;
  provenance?: DocumentParseProvenance | null;
  classificationReason?: string | null;
  [key: string]: unknown;
}

export interface ParserLearnSummary {
  lineMemories: number;
  layoutUpdated: boolean;
  layoutSource?: 'deterministic' | 'ai' | null;
  layoutMatched?: string | null;
  combinedFatturaDdt: boolean;
  ddtPatternsLearned: number;
  parserAccuracy?: number | null;
  deterministicTrust?: number | null;
  diffCount: number;
  profile?: SupplierParseProfile | null;
}

export interface SupplierParseProfile {
  supplierId: string;
  defaultDocType?: string | null;
  combinedFatturaDdt: boolean;
  combinedSeenCount: number;
  docsSeenCount: number;
  aiNeededCount: number;
  parserCorrectCount: number;
  deterministicTrust: number;
  aiReliance?: number | null;
  ddtRefPatterns: string[];
  layout: Record<string, unknown>;
  lastAiAt?: string | null;
  lastLearnedAt?: string | null;
}

export interface DocumentParseFeedback {
  id: string;
  supplierId?: string | null;
  documentId?: string | null;
  source?: string | null;
  detectedType?: string | null;
  chosenSource?: string | null;
  rawTextSnapshot?: string | null;
  parserOutput?: ParsedDocumentLine[] | null;
  aiOutput?: ParsedDocumentLine[] | null;
  finalOutput?: ParsedDocumentLine[] | null;
  fieldDiffs?: Array<{ key?: string; field: string; before: unknown; after: unknown }>;
  learnSummary?: ParserLearnSummary | null;
  createdById?: string | null;
  createdAt: string;
}

export interface DocumentReconciliationReport {
  matched: Array<{ code?: string; description?: string }>;
  missingInInvoice: Array<{ code?: string; description?: string }>;
  missingInDdt: Array<{ code?: string; description?: string }>;
  qtyMismatch: Array<{ code?: string; description?: string; ddtQty?: { value: number }; invoiceQty?: { value: number } }>;
  summary?: {
    matchedCount: number;
    missingInInvoiceCount: number;
    missingInDdtCount: number;
    qtyMismatchCount: number;
    isClean?: boolean;
  };
}

export interface DocumentLineMemory {
  id: string;
  supplierId?: string | null;
  rawTextNormalized: string;
  productCode?: string | null;
  description?: string | null;
  category?: string | null;
  unitType?: string | null;
  format?: string | null;
  confirmCount: number;
  learnedFrom?: string | null;
  lastCorrectedById?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierDocumentTemplate {
  id: string;
  supplierId: string;
  docType: string;
  name: string;
  linePattern?: string | null;
  headerPatterns?: Record<string, string>;
  columnMap?: Record<string, number>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VaultDocument {
  id: string;
  source: 'EMAIL' | 'UPLOAD';
  filename: string;
  mimeType?: string | null;
  fileSize?: number | null;
  fileUrl?: string | null;
  checksum?: string | null;
  detectedType?: string | null;
  vaultStatus: VaultDocumentStatus;
  processingLog?: DocumentProcessingLog | null;
  linkedSupplierId?: string | null;
  linkedShipmentId?: string | null;
  linkedInvoiceId?: string | null;
  duplicateOfId?: string | null;
  createdAt: string;
  processedAt?: string | null;
  supplierName?: string | null;
  emailContext?: {
    subject?: string;
    from?: string;
    date?: string;
    direction?: string;
  } | null;
}

export interface VaultDocumentsResponse {
  items: VaultDocument[];
  total: number;
  kpis: {
    pending: number;
    applied: number;
    duplicate: number;
    dual?: number;
    errors?: number;
    fromEmail: number;
    uploaded: number;
  };
}

export interface EmailMessageSummary {
  id: string;
  subject?: string;
  from?: string;
  to?: string;
  date: string;
  category?: string;
  workflowStatus?: EmailWorkflowStatus;
  isRead: boolean;
  direction: 'IN' | 'OUT';
  hasAttachments?: boolean;
  supplierId?: string | null;
  clientId?: string | null;
  purchaseRequestId?: string | null;
  orderId?: string | null;
  shipmentId?: string | null;
  invoiceId?: string | null;
  _contactInfo?: {
    name?: string;
    type?: string;
    source?: string;
  };
}

// --- Acquisti Showroom Types ---

export interface Supplier {
  id: string;
  name: string;
  orderEmail?: string;
  agentEmail?: string;
  phone?: string;
  category?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  notes?: string;
  emails?: import('./inbox/supplierContacts').SupplierEmailEntry[];
}

export interface ProductPrice {
  id: string;
  catalogProductId: string;
  listPrice: number;
  discountPercent: number;
  netPrice: number;
  vatRate: number;
  transportCostEstimate: number;
  validFrom?: string;
  validTo?: string;
  source?: string;
  verifiedBy?: string;
}

export interface CatalogProduct {
  id: string;
  internalId: string;
  supplierCode: string;
  name: string;
  categoryId?: string;
  supplierId: string;
  supplier?: Supplier;
  unit: string;
  unitsPerBox: number;
  description?: string;
  status: string;
  imageUrl?: string;
  technicalSheetUrl?: string;
  notes?: string;
  prices?: ProductPrice[];
}

export interface PurchaseRequestItem {
  id: string;
  purchaseRequestId: string;
  catalogProductId: string;
  catalogProduct?: CatalogProduct;
  quantity: number;
  unit: string;
  expectedNetPrice?: number;
  confirmedNetPrice?: number;
  notes?: string;
}

export interface PurchaseRequest {
  id: string;
  internalId: string;
  supplierId: string;
  supplier?: Supplier;
  status: string;
  createdById?: string;
  approvedById?: string;
  gmailDraftId?: string;
  emailSubject?: string;
  emailBody?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
  items?: PurchaseRequestItem[];
}

export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'LOST';

export interface LeadNote {
  id: string;
  body: string;
  authorId?: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  company?: string | null;
  email: string;
  phone?: string | null;
  message?: string | null;
  package?: string | null;
  source: string;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  status: LeadStatus;
  clientId?: string | null;
  createdAt: string;
  updatedAt: string;
  notes?: LeadNote[];
}
