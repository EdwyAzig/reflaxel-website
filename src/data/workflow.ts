import type { WorkflowStep } from './types';

/** Full operational flow (used in features / docs). */
export const workflowSteps: WorkflowStep[] = [
  { id: 1, title: 'Arriva un DDT', description: 'Il fornitore invia il documento di trasporto via e-mail o cartaceo.' },
  { id: 2, title: 'Estrazione dati', description: 'Registrazione manuale o assistita del DDT. Lettura automatica in Early Access (Innovation).' },
  { id: 3, title: 'Entrata inventario', description: 'Il materiale viene registrato con scorte e formati.' },
  { id: 4, title: 'Assegnazione pallet', description: 'La merce viene associata a un pallet identificato.' },
  { id: 5, title: 'Posizione in magazzino', description: 'Il pallet riceve codice e zona. Mappa visuale in sviluppo.' },
  { id: 6, title: 'Ordine confermato', description: 'L\'ufficio crea o conferma l\'ordine cliente.' },
  { id: 7, title: 'Preparazione', description: 'Il magazziniere prepara il materiale e aggiorna lo stato.' },
  { id: 8, title: 'Consegna programmata', description: 'La logistica pianifica data, mezzo e percorso.' },
  { id: 9, title: 'Comunicazione cliente', description: 'Il cliente riceve aggiornamento su stato e consegna.' },
  { id: 10, title: 'Ordine chiuso', description: 'Documenti, pagamenti e movimenti vengono archiviati.' },
];

/** Simplified marketing flow (homepage). */
export const marketingWorkflowSteps: WorkflowStep[] = [
  { id: 1, title: 'DDT in entrata', description: 'Registri l\'arrivo merce e aggiorni lo stock senza ricopiare righe.' },
  { id: 2, title: 'Stock aggiornato', description: 'Disponibile, prenotato e vendibile restano allineati in tempo reale.' },
  { id: 3, title: 'Ordine cliente', description: 'Cliente, articoli e consegna in un unico flusso ordini.' },
  { id: 4, title: 'Bancale individuato', description: 'QR e codici pallet per trovare la merce. Mappa multipiano in lavorazione.' },
  { id: 5, title: 'Preparazione', description: 'Il magazzino prepara, scansiona e aggiorna lo stato dell\'ordine.' },
  { id: 6, title: 'Consegna', description: 'Programmi, confermi e chiudi il ciclo con documenti tracciati.' },
];
