import type { Client, EmailMessageSummary, EmailSuggestion } from '../types';
import type { Supplier } from '../services/api.http';
import { emailMatchesOperationalView, type OperationalView } from '../inbox/inboxConstants';
import { DEMO_EMAIL_ATTACHMENTS, DEMO_EMAIL_BODIES } from './buildDemoSeed';

export interface DemoAttachmentLike {
  id?: string;
  filename?: string;
  mimeType?: string | null;
  fileUrl?: string | null;
  demoDocumentId?: string | null;
}

export function attachmentCanPreview(att: DemoAttachmentLike): boolean {
  if (att.demoDocumentId) return true;
  const filename = att.filename ?? '';
  const isImage = att.mimeType?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp)$/i.test(filename);
  const isPdf = att.mimeType === 'application/pdf' || /\.pdf$/i.test(filename);
  return !!att.fileUrl && (isImage || isPdf);
}

export function attachmentIsPending(att: DemoAttachmentLike): boolean {
  return !att.fileUrl && !att.demoDocumentId;
}

export function attachmentStatusLabel(
  att: DemoAttachmentLike,
  direction: 'IN' | 'OUT' = 'IN',
): string {
  if (att.demoDocumentId) return 'Anteprima documento demo';
  if (!att.fileUrl) return 'Recupero file...';
  return direction === 'OUT' ? 'Inviato da te' : 'Ricevuto via email';
}

export function clientDisplayName(c: Client): string {
  return c.type === 'PRIVATE' && c.surname ? `${c.name} ${c.surname}` : c.name;
}

export function enrichDemoEmail(
  email: EmailMessageSummary,
  suppliers: Supplier[],
  clients: Client[],
) {
  const supplier = email.supplierId ? suppliers.find((s) => s.id === email.supplierId) : null;
  const client = email.clientId ? clients.find((c) => c.id === email.clientId) : null;
  const attachments = DEMO_EMAIL_ATTACHMENTS[email.id] ?? [];
  const htmlBody = DEMO_EMAIL_BODIES[email.id] ?? `<p>${email.subject ?? ''}</p>`;
  const textBody = htmlBody.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  return {
    ...email,
    htmlBody,
    textBody,
    body: htmlBody,
    emailAttachments: attachments,
    attachments,
    replies: [] as unknown[],
    _contactInfo: supplier
      ? { name: supplier.name, type: 'SUPPLIER', source: 'SUPPLIER_ID' }
      : client
        ? { name: clientDisplayName(client), type: 'CLIENT', source: 'CLIENT_ID' }
        : undefined,
  };
}

export function filterDemoEmailsByView(
  emails: EmailMessageSummary[],
  view?: string,
): EmailMessageSummary[] {
  if (!view || view === 'ALL') {
    return emails.filter((e) => e.workflowStatus !== 'ARCHIVED');
  }

  const v = view as OperationalView;

  if (v === 'TO_WORK') {
    return emails.filter(
      (e) =>
        ['NEW', 'TO_CLASSIFY', 'ACTION_REQUIRED'].includes(e.workflowStatus ?? '') ||
        (!e.isRead && !['HANDLED', 'IMPORTED', 'ARCHIVED'].includes(e.workflowStatus ?? '')),
    );
  }

  if (v === 'SUPPLIER_FOLLOWUPS') {
    return emails.filter((e) => e.workflowStatus === 'WAITING_REPLY' && !!e.supplierId);
  }

  if (v === 'ARCHIVE') {
    return emails.filter((e) => e.workflowStatus === 'ARCHIVED');
  }

  if (v === 'HIDDEN') {
    return emails.filter((e) => (e as EmailMessageSummary & { isHidden?: boolean }).isHidden);
  }

  return emails.filter((e) => emailMatchesOperationalView(e, v));
}

export function demoEmailSuggestions(email: EmailMessageSummary): EmailSuggestion[] {
  const suggestions: EmailSuggestion[] = [];

  if (email.hasAttachments && email.workflowStatus === 'ACTION_REQUIRED' && email.supplierId) {
    suggestions.push({
      type: 'CREATE_DDT_DRAFT',
      label: 'Importa DDT da allegato',
      reason: 'Allegato PDF rilevato da fornitore',
      confidence: 0.92,
      targetId: email.supplierId,
    });
  }

  if (email.shipmentId && email.workflowStatus === 'IMPORTED') {
    suggestions.push({
      type: 'LINK_DDT',
      label: 'Apri DDT collegato',
      reason: 'Documento già importato in magazzino',
      confidence: 0.98,
      targetId: email.shipmentId,
    });
  }

  if (email.purchaseRequestId && email.workflowStatus === 'WAITING_REPLY') {
    suggestions.push({
      type: 'MARK_SUPPLIER_REPLY',
      label: 'Segna risposta fornitore',
      reason: 'Ordine acquisto in attesa',
      confidence: 0.85,
      targetId: email.purchaseRequestId,
    });
  }

  if (email.clientId && email.workflowStatus === 'ACTION_REQUIRED') {
    suggestions.push({
      type: 'LINK_CLIENT',
      label: 'Collega a cliente',
      reason: 'Richiesta commerciale rilevata',
      confidence: 0.8,
      targetId: email.clientId,
    });
  }

  return suggestions;
}
