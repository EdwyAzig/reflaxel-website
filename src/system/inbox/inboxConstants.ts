import type { EmailWorkflowStatus } from '../types';

/** Sidebar filters for Communication Center */
export type OperationalView =
  | 'ALL'
  | 'TO_WORK'
  | 'SUPPLIERS'
  | 'CLIENTS'
  | 'SUPPLIER_FOLLOWUPS'
  | 'SENT'
  | 'RECEIVED_DOCUMENTS'
  | 'ARCHIVE'
  | 'HIDDEN';

export const MAIN_VIEWS: Array<{ id: OperationalView; label: string; icon: string }> = [
  { id: 'ALL', label: 'Tutte', icon: 'Inbox' },
  { id: 'TO_WORK', label: 'Da gestire', icon: 'ClipboardList' },
  { id: 'SUPPLIERS', label: 'Fornitori', icon: 'Briefcase' },
  { id: 'CLIENTS', label: 'Clienti', icon: 'Users' },
  { id: 'SUPPLIER_FOLLOWUPS', label: 'Solleciti fornitori', icon: 'AlertTriangle' },
  { id: 'SENT', label: 'Inviate', icon: 'Send' },
  { id: 'RECEIVED_DOCUMENTS', label: 'Documenti', icon: 'FileText' },
  { id: 'ARCHIVE', label: 'Archivio', icon: 'Archive' },
  { id: 'HIDDEN', label: 'Nascoste', icon: 'EyeOff' },
];

/** Etichette tecniche (modifica avanzata) */
export const WORKFLOW_LABELS: Record<EmailWorkflowStatus, string> = {
  NEW: 'Nuova',
  TO_CLASSIFY: 'Da classificare',
  ACTION_REQUIRED: 'Azione richiesta',
  WAITING_REPLY: 'In attesa risposta',
  LINKED: 'Collegata',
  IMPORTED: 'Importata',
  HANDLED: 'Gestita',
  ARCHIVED: 'Archiviata',
  ERROR: 'Errore',
};

/** Etichette umane mostrate all'utente normale */
export const HUMAN_WORKFLOW_LABELS: Record<EmailWorkflowStatus, string> = {
  NEW: 'Da gestire',
  TO_CLASSIFY: 'Da gestire',
  ACTION_REQUIRED: 'Da gestire',
  WAITING_REPLY: 'In attesa',
  LINKED: 'In attesa',
  IMPORTED: 'Completata',
  HANDLED: 'Gestita',
  ARCHIVED: 'Archiviata',
  ERROR: 'Errore',
};

export const DOC_STATUS_LABELS: Record<string, string> = {
  RECEIVED: 'Ricevuto',
  TO_CLASSIFY: 'Da classificare',
  TO_IMPORT: 'Da importare',
  IMPORTED: 'Importato',
  ARCHIVED: 'Archiviato',
  ERROR: 'Errore',
};

export const DOCUMENT_TYPE_FILTERS = [
  { id: 'all', label: 'Tutti' },
  { id: 'DDT', label: 'DDT' },
  { id: 'FATTURA', label: 'Fatture' },
  { id: 'LISTINO', label: 'Listini' },
  { id: 'PREVENTIVO', label: 'Preventivi' },
  { id: 'other', label: 'Altro' },
] as const;

export type DocumentTypeFilter = typeof DOCUMENT_TYPE_FILTERS[number]['id'];

export const PAGE_SIZE = 80;

export function getViewLabel(view: OperationalView): string {
  const main = MAIN_VIEWS.find((v) => v.id === view);
  return main?.label || view;
}

const SUPPLIER_VIEW_CATEGORIES = new Set(['Fornitori', 'DDT']);
const CLIENT_VIEW_CATEGORIES = new Set(['Clienti', 'Preventivi', 'Reclami']);

/** Allineato al filtro server — usato come rete di sicurezza in lista */
export function emailMatchesOperationalView(email: any, view: OperationalView): boolean {
  if (!email) return false;
  switch (view) {
    case 'SUPPLIERS':
      if (email.supplierId) return true;
      if (email.category && SUPPLIER_VIEW_CATEGORIES.has(email.category)) return true;
      if (email._contactInfo?.type === 'SUPPLIER') return true;
      return false;
    case 'CLIENTS':
      return !!(
        email.clientId ||
        (email.category && CLIENT_VIEW_CATEGORIES.has(email.category))
      );
    case 'SENT':
      return email.direction === 'OUT';
    default:
      return true;
  }
}
