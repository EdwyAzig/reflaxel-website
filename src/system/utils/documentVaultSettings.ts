import type { PaymentPlanPreset } from './supplierInvoices';
import type { DocumentVaultSettings as OrgDocumentVaultSettings } from '../types/organizationSettings';
import { DEFAULT_DOCUMENT_VAULT_SETTINGS as ORG_DEFAULTS } from '../types/organizationSettings';

export type DocumentVaultProcessingMode = OrgDocumentVaultSettings['processingMode'];

export type DocumentVaultSourceFilter = 'UPLOAD' | 'EMAIL' | 'ALL';

export interface DocumentVaultSettings extends OrgDocumentVaultSettings {
  autoClassifyUnknown: 'auto' | 'DDT' | 'FATTURA';
  sidePreviewOpen?: boolean;
  defaultSourceFilter?: DocumentVaultSourceFilter;
}

export const DEFAULT_DOCUMENT_VAULT_SETTINGS: DocumentVaultSettings = {
  ...ORG_DEFAULTS,
  autoClassifyUnknown: 'auto',
  sidePreviewOpen: false,
  defaultSourceFilter: 'UPLOAD',
};

const STORAGE_KEY = 'aldem-document-vault-settings-v2';

export function loadDocumentVaultSettings(): DocumentVaultSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DOCUMENT_VAULT_SETTINGS };
    return { ...DEFAULT_DOCUMENT_VAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_DOCUMENT_VAULT_SETTINGS };
  }
}

export function saveDocumentVaultSettings(settings: DocumentVaultSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function mergeVaultSettings(
  orgSettings?: Partial<OrgDocumentVaultSettings> | null,
  localOverrides?: Partial<DocumentVaultSettings> | null,
): DocumentVaultSettings {
  return {
    ...DEFAULT_DOCUMENT_VAULT_SETTINGS,
    ...(orgSettings || {}),
    ...(localOverrides || {}),
  };
}

export function docKey(doc: { source: string; id: string }): string {
  return `${doc.source}-${doc.id}`;
}

type VaultDocLike = {
  vaultStatus?: string;
  duplicateOfId?: string | null;
  linkedShipmentId?: string | null;
  linkedInvoiceId?: string | null;
  processingLog?: {
    duplicateOfId?: string;
    userVerified?: boolean;
    verifiedAt?: string;
    ddt?: { applied?: boolean };
    invoice?: { applied?: boolean };
    actions?: Array<{ type?: string }>;
  } | null;
};

/** Documento effettivamente elaborato o collegato a DDT/fattura. */
export function wasVaultDocumentProcessed(doc: VaultDocLike): boolean {
  return !!(
    doc.linkedShipmentId ||
    doc.linkedInvoiceId ||
    doc.processingLog?.ddt?.applied ||
    doc.processingLog?.invoice?.applied ||
    doc.processingLog?.actions?.some((a) =>
      a.type && ['DDT_CREATED', 'DDT_LINKED', 'DDT_ITEMS_UPDATED', 'INVOICE_CREATED', 'INVOICE_MATCHED', 'INVOICE_UPDATED', 'ALREADY_IN_SYSTEM'].includes(a.type)
    )
  );
}

/** Duplicato solo se è copia identica del file e i dati non sono già in magazzino. */
export function isVaultFileDuplicate(doc: VaultDocLike): boolean {
  if (wasVaultDocumentProcessed(doc)) return false;
  if (doc.duplicateOfId) return true;
  if (doc.processingLog?.duplicateOfId) return true;
  if (doc.processingLog?.actions?.some((a) => a.type === 'DUPLICATE_DETECTED')) return true;
  return false;
}

/** Utente ha verificato che elaborazione/dati sono corretti. */
export function isVaultUserVerified(doc: VaultDocLike): boolean {
  return !!(
    doc.processingLog?.userVerified ||
    doc.processingLog?.actions?.some((a) => a.type === 'USER_VERIFIED')
  );
}

const VAULT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Da elaborare',
  APPLIED: 'Elaborato',
  NEEDS_REVIEW: 'Da controllare',
  VERIFIED: 'Controllato',
  DUPLICATE: 'File duplicato',
  ERROR: 'Errore',
  PROCESSING: 'In corso…',
};

/** Chiave stile badge in archivio documenti. */
export function resolveVaultStatusKey(doc: VaultDocLike, displayStatus?: string): string {
  if (isVaultUserVerified(doc)) return 'VERIFIED';
  const status = displayStatus || resolveVaultDisplayStatus(doc);
  if (status === 'APPLIED') return 'NEEDS_REVIEW';
  return status;
}

/** Etichetta stato in archivio documenti. */
export function resolveVaultStatusLabel(doc: VaultDocLike, displayStatus?: string): string {
  const key = resolveVaultStatusKey(doc, displayStatus);
  return VAULT_STATUS_LABELS[key] || key;
}

/** Stato mostrato in UI — elaborato solo se processato/collegato davvero. */
export function resolveVaultDisplayStatus(doc: VaultDocLike): string {
  if (isVaultFileDuplicate(doc)) return 'DUPLICATE';
  if (doc.vaultStatus === 'DUPLICATE') {
    return wasVaultDocumentProcessed(doc) ? 'APPLIED' : 'PENDING';
  }
  if (doc.vaultStatus === 'APPLIED' && !wasVaultDocumentProcessed(doc)) return 'PENDING';
  return doc.vaultStatus || 'PENDING';
}

export const ALLOWED_UPLOAD_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

export function isAllowedVaultFile(file: File): boolean {
  if (file.type === 'application/pdf' || file.type.startsWith('image/')) return true;
  const name = file.name.toLowerCase();
  return ALLOWED_UPLOAD_EXTENSIONS.some((ext) => name.endsWith(ext));
}

export function inferMimeFromFilename(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}
