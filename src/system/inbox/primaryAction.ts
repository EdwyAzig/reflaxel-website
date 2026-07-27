import type { EmailSuggestion } from '../types';

export interface PrimaryEmailAction {
  label: string;
  reason: string;
  action: string;
  targetId?: string;
  confidence: number;
}

const ACTION_PRIORITY: string[] = [
  'CREATE_DDT_DRAFT',
  'CREATE_INVOICE_DRAFT',
  'MARK_SUPPLIER_REPLY',
  'LINK_PURCHASE_REQUEST',
  'SEND_FOLLOWUP',
  'CREATE_TASK',
  'LINK_DDT',
  'LINK_INVOICE',
  'LINK_ORDER',
  'HANDLE_ATTACHMENTS',
  'CLASSIFY_DOCUMENT',
  'LINK_SUPPLIER',
  'LINK_CLIENT',
  'CLASSIFY',
];

const ACTION_LABELS: Record<string, string> = {
  CREATE_DDT_DRAFT: 'Crea DDT provvisorio',
  CREATE_INVOICE_DRAFT: 'Registra fattura',
  MARK_SUPPLIER_REPLY: 'Segna risposta ricevuta',
  LINK_PURCHASE_REQUEST: 'Collega richiesta acquisto',
  SEND_FOLLOWUP: 'Invia sollecito',
  CREATE_TASK: 'Crea task',
  LINK_DDT: 'Collega a DDT',
  LINK_INVOICE: 'Collega a fattura',
  LINK_ORDER: 'Collega a ordine',
  HANDLE_ATTACHMENTS: 'Gestisci allegati',
  CLASSIFY_DOCUMENT: 'Classifica documento',
  LINK_SUPPLIER: 'Collega fornitore',
  LINK_CLIENT: 'Collega cliente',
  CLASSIFY: 'Classifica email',
};

function priorityIndex(type: string): number {
  const idx = ACTION_PRIORITY.indexOf(type);
  return idx === -1 ? 999 : idx;
}

/** Sceglie una sola azione principale da mostrare in evidenza */
export function getPrimaryEmailAction(suggestions: EmailSuggestion[]): PrimaryEmailAction | null {
  if (!suggestions.length) return null;

  const sorted = [...suggestions].sort((a, b) => {
    const pa = priorityIndex(a.type);
    const pb = priorityIndex(b.type);
    if (pa !== pb) return pa - pb;
    return b.confidence - a.confidence;
  });

  const best = sorted[0];
  if (!best) return null;

  // Azioni generiche senza targetId e bassa confidenza non meritano il bottone principale
  if (
    ['LINK_PURCHASE_REQUEST', 'CLASSIFY'].includes(best.type) &&
    !best.targetId &&
    best.confidence < 0.7
  ) {
    return null;
  }

  return {
    label: ACTION_LABELS[best.type] || best.label,
    reason: best.reason,
    action: best.type,
    targetId: best.targetId,
    confidence: best.confidence,
  };
}

/** Suggerimenti secondari (tutto tranne l'azione primaria) */
export function getSecondarySuggestions(
  suggestions: EmailSuggestion[],
  primary: PrimaryEmailAction | null
): EmailSuggestion[] {
  if (!primary) return suggestions;
  return suggestions.filter((s) => {
    if (s.type !== primary.action) return true;
    if (primary.targetId && s.targetId !== primary.targetId) return true;
    return false;
  });
}

/** Suggerimenti da applicare automaticamente (alta confidenza) */
export function getAutoApplySuggestions(suggestions: EmailSuggestion[]): EmailSuggestion[] {
  return suggestions.filter(
    (s) =>
      (s.type === 'LINK_SUPPLIER' || s.type === 'LINK_CLIENT') &&
      s.targetId &&
      s.confidence >= 0.95
  );
}
