export interface DocumentAction {
  id: string;
  label: string;
  variant: 'primary' | 'secondary';
}

export function getDocumentActions(
  detectedType: string | null | undefined,
  isSent: boolean,
  documentStatus?: string | null,
): DocumentAction[] {
  if (isSent) {
    return [{ id: 'preview', label: 'Anteprima', variant: 'secondary' }];
  }

  const type = (detectedType || '').toUpperCase();

  if (type === 'DDT') {
    const ddtLabel =
      documentStatus === 'IMPORTED' ? 'Reimporta DDT (AI)' : 'Importa DDT (AI)';
    return [
      { id: 'create-ddt', label: ddtLabel, variant: 'primary' },
      { id: 'preview', label: 'Anteprima', variant: 'secondary' },
      { id: 'archive', label: 'Archivia', variant: 'secondary' },
    ];
  }
  if (type === 'FATTURA') {
    return [
      { id: 'create-invoice', label: 'Registra fattura', variant: 'primary' },
      { id: 'preview', label: 'Anteprima', variant: 'secondary' },
      { id: 'archive', label: 'Archivia', variant: 'secondary' },
    ];
  }
  if (type === 'LISTINO') {
    return [
      { id: 'import-listino', label: 'Importa listino', variant: 'primary' },
      { id: 'preview', label: 'Anteprima', variant: 'secondary' },
      { id: 'archive', label: 'Archivia', variant: 'secondary' },
    ];
  }
  if (type === 'PREVENTIVO') {
    return [
      { id: 'classify', label: 'Collega preventivo', variant: 'primary' },
      { id: 'preview', label: 'Anteprima', variant: 'secondary' },
      { id: 'archive', label: 'Archivia', variant: 'secondary' },
    ];
  }

  return [
    { id: 'classify', label: 'Classifica documento', variant: 'primary' },
    { id: 'preview', label: 'Anteprima', variant: 'secondary' },
    { id: 'archive', label: 'Archivia', variant: 'secondary' },
  ];
}

export function getWorkActivity(email: any): {
  icon: string;
  title: string;
  subtitle: string;
} {
  const att = email.emailAttachments?.[0];
  const detected = att?.detectedType?.toUpperCase();
  const supplier = email.supplier?.name || email._contactInfo?.name;
  const subject = email.subject || '(Nessun oggetto)';

  if (detected === 'DDT') {
    return {
      icon: '📦',
      title: 'DDT da importare',
      subtitle: `${supplier || getSenderName(email)} — ${att?.filename || subject}`,
    };
  }
  if (detected === 'FATTURA') {
    return {
      icon: '💶',
      title: 'Fattura da registrare',
      subtitle: `${supplier || getSenderName(email)} — ${att?.filename || subject}`,
    };
  }
  if (email._contactInfo?.type === 'CLIENT' || email.category === 'Clienti') {
    return {
      icon: '📞',
      title: 'Cliente da seguire',
      subtitle: `${getSenderName(email)} — ${subject}`,
    };
  }
  if (email.workflowStatus === 'TO_CLASSIFY' || email.category === 'Da classificare' || !email.category) {
    return {
      icon: '📧',
      title: 'Email da classificare',
      subtitle: `${getSenderName(email)} — ${subject}`,
    };
  }
  if (email.hasAttachments && email.emailAttachments?.some((a: any) =>
    ['RECEIVED', 'TO_CLASSIFY', 'TO_IMPORT'].includes(a.documentStatus) ||
    (a.detectedType?.toUpperCase() === 'DDT' && a.documentStatus === 'IMPORTED')
  )) {
    return {
      icon: '📎',
      title: 'Allegati non gestiti',
      subtitle: `${getSenderName(email)} — ${subject}`,
    };
  }
  if (email.workflowStatus === 'WAITING_REPLY') {
    return {
      icon: '⏳',
      title: 'In attesa di risposta',
      subtitle: `${getSenderName(email)} — ${subject}`,
    };
  }

  return {
    icon: '📧',
    title: 'Da gestire',
    subtitle: `${getSenderName(email)} — ${subject}`,
  };
}

function getSenderName(email: any): string {
  if (email._contactInfo?.name) return email._contactInfo.name;
  return email.from?.split('<')[0].trim() || 'Sconosciuto';
}
