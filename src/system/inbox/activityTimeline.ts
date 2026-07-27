export type ActivityEventType =
  | 'email_received'
  | 'email_sent'
  | 'attachment_received'
  | 'supplier_linked'
  | 'client_linked'
  | 'purchase_request_linked'
  | 'ddt_created'
  | 'invoice_created'
  | 'task_created'
  | 'marked_handled'
  | 'archived';

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  label: string;
  detail?: string;
  actor?: string;
  timestamp: string;
}

const EVENT_LABELS: Record<ActivityEventType, string> = {
  email_received: 'Email ricevuta',
  email_sent: 'Email inviata',
  attachment_received: 'Allegato ricevuto',
  supplier_linked: 'Fornitore collegato',
  client_linked: 'Cliente collegato',
  purchase_request_linked: 'Richiesta acquisto collegata',
  ddt_created: 'DDT creato',
  invoice_created: 'Fattura registrata',
  task_created: 'Task creato',
  marked_handled: 'Segnata come gestita',
  archived: 'Archiviata',
};

function extractName(from: string): string {
  return from?.split('<')[0].trim() || from || 'Sconosciuto';
}

/** Build activity timeline from thread/email data (derived, not persisted) */
export function buildActivityTimeline(thread: any): ActivityEvent[] {
  if (!thread) return [];

  const events: ActivityEvent[] = [];

  // Root message
  if (thread.direction === 'IN') {
    events.push({
      id: `recv-${thread.id}`,
      type: 'email_received',
      label: EVENT_LABELS.email_received,
      detail: `Da ${extractName(thread.from)}`,
      timestamp: thread.date,
    });
  } else {
    events.push({
      id: `sent-${thread.id}`,
      type: 'email_sent',
      label: EVENT_LABELS.email_sent,
      detail: `A ${extractName(thread.to || '')}`,
      actor: 'Tu',
      timestamp: thread.date,
    });
  }

  // Replies in thread
  for (const reply of thread.replies || []) {
    if (reply.direction === 'OUT') {
      events.push({
        id: `sent-${reply.id}`,
        type: 'email_sent',
        label: EVENT_LABELS.email_sent,
        detail: `A ${extractName(reply.to || thread.from || '')}`,
        actor: 'Tu',
        timestamp: reply.date,
      });
    } else {
      events.push({
        id: `recv-${reply.id}`,
        type: 'email_received',
        label: EVENT_LABELS.email_received,
        detail: `Da ${extractName(reply.from)}`,
        timestamp: reply.date,
      });
    }
  }

  // Attachments across thread
  const allMessages = [thread, ...(thread.replies || [])];
  for (const msg of allMessages) {
    for (const att of msg.emailAttachments || []) {
      events.push({
        id: `att-${att.id}`,
        type: 'attachment_received',
        label: EVENT_LABELS.attachment_received,
        detail: att.filename + (att.detectedType ? ` (${att.detectedType})` : ''),
        timestamp: att.createdAt || msg.date,
      });
    }
  }

  // Entity links (approximate timestamp from updatedAt)
  const linkTs = thread.updatedAt || thread.date;

  if (thread.supplierId && thread.supplier?.name) {
    events.push({
      id: `sup-${thread.supplierId}`,
      type: 'supplier_linked',
      label: EVENT_LABELS.supplier_linked,
      detail: thread.supplier.name,
      timestamp: linkTs,
    });
  }
  if (thread.clientId && thread.client) {
    const name = [thread.client.name, thread.client.surname].filter(Boolean).join(' ');
    events.push({
      id: `cli-${thread.clientId}`,
      type: 'client_linked',
      label: EVENT_LABELS.client_linked,
      detail: name,
      timestamp: linkTs,
    });
  }
  if (thread.purchaseRequestId && thread.purchaseRequest?.internalId) {
    events.push({
      id: `pr-${thread.purchaseRequestId}`,
      type: 'purchase_request_linked',
      label: EVENT_LABELS.purchase_request_linked,
      detail: `RA ${thread.purchaseRequest.internalId}`,
      timestamp: linkTs,
    });
  }
  if (thread.shipmentId && thread.shipment?.documentNumber) {
    events.push({
      id: `ddt-${thread.shipmentId}`,
      type: 'ddt_created',
      label: EVENT_LABELS.ddt_created,
      detail: `DDT ${thread.shipment.documentNumber}`,
      timestamp: linkTs,
    });
  }
  if (thread.invoiceId && thread.invoice?.invoiceNumber) {
    events.push({
      id: `inv-${thread.invoiceId}`,
      type: 'invoice_created',
      label: EVENT_LABELS.invoice_created,
      detail: `Fatt. ${thread.invoice.invoiceNumber}`,
      timestamp: linkTs,
    });
  }

  // Tasks
  for (const task of thread.emailTasks || []) {
    events.push({
      id: `task-${task.id}`,
      type: 'task_created',
      label: EVENT_LABELS.task_created,
      detail: task.title,
      actor: task.assignee?.name || undefined,
      timestamp: task.createdAt,
    });
  }

  // Workflow status
  if (thread.workflowStatus === 'HANDLED' || thread.workflowStatus === 'IMPORTED') {
    events.push({
      id: `handled-${thread.id}`,
      type: 'marked_handled',
      label: EVENT_LABELS.marked_handled,
      timestamp: thread.updatedAt || thread.date,
    });
  }
  if (thread.workflowStatus === 'ARCHIVED') {
    events.push({
      id: `arch-${thread.id}`,
      type: 'archived',
      label: EVENT_LABELS.archived,
      timestamp: thread.updatedAt || thread.date,
    });
  }

  return events.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}

export function formatActivityTime(ts: string): string {
  return new Date(ts).toLocaleString('it-IT', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
