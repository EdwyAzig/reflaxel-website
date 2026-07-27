import type { EmailWorkflowStatus } from '../types';
import { HUMAN_WORKFLOW_LABELS } from './inboxConstants';

export type ContactType = 'supplier' | 'client' | 'unknown';
export type DirectionLabel = 'received' | 'sent' | 'thread';

export interface LinkedEntityChip {
  type: 'purchaseRequest' | 'order' | 'shipment' | 'invoice' | 'supplier' | 'client';
  label: string;
}

export interface ListRecommendedAction {
  label: string;
  action: string;
}

function getSenderName(email: any): string {
  if (!email) return 'Sconosciuto';
  if (email._contactInfo?.name) return email._contactInfo.name;
  const field = email.direction === 'OUT' ? email.to : email.from;
  return field?.split('<')[0].trim() || 'Sconosciuto';
}

export function getContactDisplayName(email: any): string {
  if (!email) return 'Sconosciuto';
  if (email.supplier?.name) return email.supplier.name;
  if (email.client) {
    return [email.client.name, email.client.surname].filter(Boolean).join(' ');
  }
  return getSenderName(email);
}

export function getContactType(email: any): ContactType {
  if (!email) return 'unknown';
  if (email._contactInfo?.type === 'SUPPLIER' || email.supplierId || email.category === 'Fornitori') {
    return 'supplier';
  }
  if (email._contactInfo?.type === 'CLIENT' || email.clientId || email.category === 'Clienti') {
    return 'client';
  }
  return 'unknown';
}

export function getContactTypeLabel(type: ContactType): string {
  if (type === 'supplier') return 'Fornitore';
  if (type === 'client') return 'Cliente';
  return 'Sconosciuto';
}

export function getDirectionLabel(email: any): DirectionLabel {
  if (!email) return 'received';
  const replyCount = email._count?.replies ?? email.replies?.length ?? 0;
  if (replyCount > 0) return 'thread';
  if (email.direction === 'OUT') return 'sent';
  return 'received';
}

export function getDirectionBadge(label: DirectionLabel): { text: string; className: string } {
  switch (label) {
    case 'sent':
      return { text: 'Inviata', className: 'bg-violet-50 text-violet-700 border-violet-200' };
    case 'thread':
      return { text: 'Conversazione', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    default:
      return { text: 'Ricevuta', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
}

export function getAttachmentSummary(email: any): string | null {
  if (!email) return null;
  const count = email._count?.emailAttachments ?? email.emailAttachments?.length ?? 0;
  if (!email.hasAttachments && count === 0) return null;
  const attachments = email.emailAttachments || [];
  const types = [...new Set(
    attachments
      .map((a: any) => a.detectedType?.toUpperCase())
      .filter(Boolean)
  )];
  const n = count || 1;
  if (types.length) {
    return `${n} allegato${n !== 1 ? 'i' : ''} · ${types.join(', ')}`;
  }
  return n === 1 ? '1 allegato' : `${n} allegati`;
}

export function getLinkedEntities(email: any): LinkedEntityChip[] {
  if (!email) return [];
  const chips: LinkedEntityChip[] = [];
  if (email.supplier?.name) {
    chips.push({ type: 'supplier', label: email.supplier.name });
  }
  if (email.client) {
    const name = [email.client.name, email.client.surname].filter(Boolean).join(' ');
    chips.push({ type: 'client', label: name });
  }
  if (email.purchaseRequest?.internalId) {
    chips.push({ type: 'purchaseRequest', label: `RA ${email.purchaseRequest.internalId}` });
  }
  if (email.order?.orderNumber) {
    chips.push({ type: 'order', label: `Ord. ${email.order.orderNumber}` });
  }
  if (email.shipment?.documentNumber) {
    chips.push({ type: 'shipment', label: `DDT ${email.shipment.documentNumber}` });
  }
  if (email.invoice?.invoiceNumber) {
    chips.push({ type: 'invoice', label: `Fatt. ${email.invoice.invoiceNumber}` });
  }
  return chips;
}

export function getWorkflowBadge(status?: EmailWorkflowStatus): string {
  if (!status) return 'Da gestire';
  return HUMAN_WORKFLOW_LABELS[status] || status;
}

/** DDT email attachment eligible for (re)import — includes stale IMPORTED after cancelled DDT */
export function isDdtAttachmentReimportable(att: any): boolean {
  if (!att) return false;
  const type = (att.detectedType || '').toUpperCase();
  if (type !== 'DDT') return false;
  if (['RECEIVED', 'TO_CLASSIFY', 'TO_IMPORT'].includes(att.documentStatus)) return true;
  if (att.documentStatus === 'IMPORTED') return true;
  return false;
}

/** Heuristic recommended action for list rows (no API call) */
export function getListRecommendedAction(email: any): ListRecommendedAction | null {
  if (!email) return null;

  const att =
    email.emailAttachments?.find((a: any) => isDdtAttachmentReimportable(a)) ||
    email.emailAttachments?.[0];

  const detected = att?.detectedType?.toUpperCase();

  if (detected === 'DDT' && isDdtAttachmentReimportable(att)) {
    const label =
      att?.documentStatus === 'IMPORTED' ? 'Reimporta DDT da email' : 'Importa DDT da email';
    return { label, action: 'CREATE_DDT_DRAFT' };
  }
  if (detected === 'FATTURA' && ['RECEIVED', 'TO_CLASSIFY', 'TO_IMPORT'].includes(att?.documentStatus)) {
    return { label: 'Registra fattura', action: 'CREATE_INVOICE_DRAFT' };
  }
  if (email.purchaseRequestId && email.workflowStatus === 'WAITING_REPLY') {
    return { label: 'Invia sollecito', action: 'SEND_FOLLOWUP' };
  }
  if (!email.purchaseRequestId && getContactType(email) === 'supplier' && email.workflowStatus !== 'HANDLED') {
    return { label: 'Collega richiesta acquisto', action: 'LINK_PURCHASE_REQUEST' };
  }
  if (email.workflowStatus === 'TO_CLASSIFY' || !email.category || email.category === 'Da classificare') {
    return { label: 'Classifica email', action: 'CLASSIFY' };
  }
  if (email.workflowStatus === 'WAITING_REPLY') {
    return { label: 'Invia sollecito', action: 'SEND_FOLLOWUP' };
  }
  if (['NEW', 'ACTION_REQUIRED', 'TO_CLASSIFY'].includes(email.workflowStatus)) {
    return { label: 'Crea task', action: 'CREATE_TASK' };
  }
  return null;
}

export function extractAddress(from: string): string {
  const m = from?.match(/<(.+)>/);
  return m ? m[1] : from || '';
}

export function getReplyTarget(email: any): string {
  if (!email) return '';
  if (email.direction === 'OUT') {
    return extractAddress(email.to || '');
  }
  return extractAddress(email.from || '');
}
