export interface EmailSnippet {
  id: string;
  label: string;
  body: string;
}

export const EMAIL_SNIPPETS: EmailSnippet[] = [
  {
    id: 'availability',
    label: 'Conferma disponibilità',
    body: `Gentile Cliente,

confermiamo la disponibilità del materiale richiesto nel nostro showroom.

Restiamo a disposizione per qualsiasi chiarimento.

Cordiali saluti,
Aldem Showroom`,
  },
  {
    id: 'supplier-followup',
    label: 'Sollecito risposta fornitore',
    body: `Gentile Fornitore,

le scriviamo per sollecitare un riscontro alla nostra richiesta inviata in precedenza.

Restiamo in attesa di un vostro gentile feedback.

Cordiali saluti,
Aldem Showroom`,
  },
  {
    id: 'order-update',
    label: 'Aggiornamento stato ordine',
    body: `Gentile Cliente,

le comunichiamo un aggiornamento relativo al suo ordine.

[Inserire dettagli stato ordine]

Restiamo a disposizione per qualsiasi informazione.

Cordiali saluti,
Aldem Showroom`,
  },
  {
    id: 'document-request',
    label: 'Richiesta documenti',
    body: `Gentile Fornitore,

le chiediamo gentilmente di inviarci i documenti relativi alla spedizione/fatturazione (DDT e/o fattura).

Grazie per la collaborazione.

Cordiali saluti,
Aldem Showroom`,
  },
  {
    id: 'closing',
    label: 'Ringraziamento / chiusura',
    body: `Gentile Cliente,

la ringraziamo per la cortese collaborazione.

Restiamo a disposizione per future esigenze.

Cordiali saluti,
Aldem Showroom`,
  },
];

export function getOrderUpdateSnippet(orderNumber: string, clientName?: string): string {
  const greeting = clientName ? `Gentile ${clientName},` : 'Gentile Cliente,';
  return `${greeting}

le comunichiamo un aggiornamento relativo al suo ordine ${orderNumber}.

[Inserire dettagli stato ordine]

Restiamo a disposizione per qualsiasi informazione.

Cordiali saluti,
Aldem Showroom`;
}
