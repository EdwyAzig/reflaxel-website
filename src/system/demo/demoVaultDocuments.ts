import type { VaultDocument, VaultDocumentsResponse, DocumentProcessingLog } from '../types';
import type { DemoState } from './demoDataset';
import { DEMO_EMAIL_ATTACHMENTS } from './buildDemoSeed';
import { enrichDemoEmail } from './demoEmailHelpers';

export type DemoVaultOverride = {
  documentStatus?: string;
  vaultStatus?: VaultDocument['vaultStatus'];
  processingLog?: DocumentProcessingLog | null;
  linkedShipmentId?: string | null;
  linkedInvoiceId?: string | null;
  detectedType?: string;
  processedAt?: string | null;
};

const vaultOverrides: Record<string, DemoVaultOverride> = {};

export function resetDemoVaultOverrides(): void {
  for (const key of Object.keys(vaultOverrides)) delete vaultOverrides[key];
}

export function getDemoVaultOverride(attachmentId: string): DemoVaultOverride | undefined {
  return vaultOverrides[attachmentId];
}

export function setDemoVaultOverride(attachmentId: string, patch: DemoVaultOverride): void {
  vaultOverrides[attachmentId] = { ...vaultOverrides[attachmentId], ...patch };
}

type EmailAttachmentRow = Record<string, unknown> & {
  id: string;
  filename: string;
  mimeType?: string;
  fileSize?: number;
  documentStatus?: string;
  detectedType?: string;
  linkedSupplierId?: string;
  linkedShipmentId?: string;
  linkedInvoiceId?: string;
  demoDocumentId?: string;
};

function mapVaultStatus(att: EmailAttachmentRow): VaultDocument['vaultStatus'] {
  if (att.documentStatus === 'ERROR') return 'ERROR';
  if (att.documentStatus === 'IMPORTED') return 'APPLIED';
  if (att.documentStatus === 'ARCHIVED') return 'APPLIED';
  return 'PENDING';
}

function buildEmailVaultDocument(
  email: ReturnType<typeof enrichDemoEmail>,
  att: EmailAttachmentRow,
  supplierName?: string | null,
): VaultDocument {
  const override = getDemoVaultOverride(att.id);
  const mergedAtt: EmailAttachmentRow = override
    ? {
        ...att,
        documentStatus: override.documentStatus ?? att.documentStatus,
        detectedType: override.detectedType ?? att.detectedType,
        linkedShipmentId: override.linkedShipmentId ?? att.linkedShipmentId,
        linkedInvoiceId: override.linkedInvoiceId ?? att.linkedInvoiceId,
      }
    : att;

  const demoDocumentId = mergedAtt.demoDocumentId as string | undefined;
  const baseProcessingLog: DocumentProcessingLog | null = demoDocumentId
    ? ({
        demoDocumentId,
        processedAt: mergedAtt.documentStatus === 'IMPORTED' ? email.date : undefined,
        ddt: mergedAtt.linkedShipmentId ? { applied: true } : undefined,
        invoice: mergedAtt.linkedInvoiceId ? { applied: true } : undefined,
      } as DocumentProcessingLog & { demoDocumentId?: string })
    : mergedAtt.linkedShipmentId || mergedAtt.linkedInvoiceId
      ? {
          ddt: mergedAtt.linkedShipmentId ? { applied: true } : undefined,
          invoice: mergedAtt.linkedInvoiceId ? { applied: true } : undefined,
        }
      : null;

  return {
    id: mergedAtt.id,
    source: 'EMAIL',
    filename: mergedAtt.filename,
    mimeType: mergedAtt.mimeType ?? 'application/pdf',
    fileSize: mergedAtt.fileSize ?? null,
    fileUrl: null,
    checksum: null,
    detectedType: (mergedAtt.detectedType as string) ?? null,
    vaultStatus: override?.vaultStatus ?? mapVaultStatus(mergedAtt),
    processingLog: override?.processingLog !== undefined ? override.processingLog : baseProcessingLog,
    linkedSupplierId: (mergedAtt.linkedSupplierId as string) ?? email.supplierId ?? null,
    linkedShipmentId: (mergedAtt.linkedShipmentId as string) ?? null,
    linkedInvoiceId: (mergedAtt.linkedInvoiceId as string) ?? null,
    duplicateOfId: null,
    createdAt: email.date,
    processedAt: override?.processedAt ?? (mergedAtt.documentStatus === 'IMPORTED' ? email.date : null),
    supplierName: supplierName ?? null,
    emailContext: {
      subject: email.subject,
      from: email.from,
      date: email.date,
      direction: email.direction,
    },
  };
}

export function buildDemoEmailVaultDocuments(state: DemoState): VaultDocument[] {
  const docs: VaultDocument[] = [];

  for (const email of state.emails) {
    if (email.direction !== 'IN') continue;
    const enriched = enrichDemoEmail(email, state.suppliers, state.clients);
    const supplier = email.supplierId ? state.suppliers.find((s) => s.id === email.supplierId) : null;
    const attachments = (DEMO_EMAIL_ATTACHMENTS[email.id] ?? []) as EmailAttachmentRow[];

    for (const att of attachments) {
      docs.push(buildEmailVaultDocument(enriched, att, supplier?.name));
    }
  }

  docs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return docs;
}

function matchesFilter(doc: VaultDocument, filter?: string): boolean {
  if (!filter || filter === 'ALL') return true;
  if (filter === 'PENDING') return doc.vaultStatus === 'PENDING';
  if (filter === 'APPLIED') return doc.vaultStatus === 'APPLIED';
  if (filter === 'ERROR') return doc.vaultStatus === 'ERROR';
  if (filter === 'DDT') return doc.detectedType === 'DDT' || doc.detectedType === 'FATTURA+DDT';
  if (filter === 'FATTURA') return doc.detectedType === 'FATTURA' || doc.detectedType === 'FATTURA+DDT';
  if (filter === 'LISTINO') return doc.detectedType === 'LISTINO';
  if (filter === 'EMAIL') return doc.source === 'EMAIL';
  if (filter === 'UPLOAD') return doc.source === 'UPLOAD';
  return true;
}

function matchesSearch(doc: VaultDocument, search?: string): boolean {
  if (!search?.trim()) return true;
  const q = search.trim().toLowerCase();
  return (
    doc.filename.toLowerCase().includes(q) ||
    (doc.supplierName?.toLowerCase().includes(q) ?? false) ||
    (doc.emailContext?.subject?.toLowerCase().includes(q) ?? false) ||
    (doc.emailContext?.from?.toLowerCase().includes(q) ?? false) ||
    (doc.detectedType?.toLowerCase().includes(q) ?? false)
  );
}

export function queryDemoVaultDocuments(
  state: DemoState,
  options?: {
    filter?: string;
    source?: 'UPLOAD' | 'EMAIL';
    search?: string;
    limit?: number;
    offset?: number;
  },
): VaultDocumentsResponse {
  let items = buildDemoEmailVaultDocuments(state);

  if (options?.source === 'EMAIL') {
    items = items.filter((d) => d.source === 'EMAIL');
  } else if (options?.source === 'UPLOAD') {
    items = [];
  }

  if (options?.filter) {
    items = items.filter((d) => matchesFilter(d, options.filter!.toUpperCase()));
  }

  if (options?.search) {
    items = items.filter((d) => matchesSearch(d, options.search));
  }

  const allEmail = buildDemoEmailVaultDocuments(state);
  const kpis = {
    pending: allEmail.filter((d) => d.vaultStatus === 'PENDING').length,
    applied: allEmail.filter((d) => d.vaultStatus === 'APPLIED').length,
    duplicate: 0,
    dual: allEmail.filter((d) => d.linkedShipmentId && d.linkedInvoiceId).length,
    errors: allEmail.filter((d) => d.vaultStatus === 'ERROR').length,
    fromEmail: allEmail.length,
    uploaded: 0,
  };

  const offset = options?.offset ?? 0;
  const limit = options?.limit ?? 200;
  const total = items.length;

  return {
    items: items.slice(offset, offset + limit),
    total,
    kpis,
  };
}

/** Solo documenti realmente importati in sessione o nel seed demo (IMPORTED). */
export function isDemoVaultDocumentAlreadyApplied(
  attachmentId: string,
  options?: { reprocess?: boolean },
): boolean {
  if (options?.reprocess) return false;
  const override = getDemoVaultOverride(attachmentId);
  if (override?.documentStatus === 'IMPORTED' || override?.vaultStatus === 'APPLIED') {
    return true;
  }
  for (const attachments of Object.values(DEMO_EMAIL_ATTACHMENTS)) {
    const att = attachments.find((a) => a.id === attachmentId);
    if (att?.documentStatus === 'IMPORTED') return true;
  }
  return false;
}

export function resolveDemoDocumentId(state: DemoState, attachmentId: string): string | undefined {
  for (const email of state.emails) {
    const attachments = DEMO_EMAIL_ATTACHMENTS[email.id] ?? [];
    const att = attachments.find((a) => a.id === attachmentId);
    if (att?.demoDocumentId) return String(att.demoDocumentId);
  }
  const doc = buildDemoEmailVaultDocuments(state).find((d) => d.id === attachmentId);
  const pl = doc?.processingLog as { demoDocumentId?: string } | null | undefined;
  return pl?.demoDocumentId;
}
