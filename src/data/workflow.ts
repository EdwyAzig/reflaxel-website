// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import type { WorkflowStep } from './types';

/** Full operational flow (used in features / docs). */
export const workflowSteps: WorkflowStep[] = [
  { id: 1, title: tr("Arriva un DDT"), description: tr("Il fornitore invia il documento di trasporto via e-mail o cartaceo.") },
  { id: 2, title: tr("Estrazione dati"), description: tr("Registrazione manuale o assistita del DDT. Lettura automatica in Early Access (Innovation).") },
  { id: 3, title: tr("Entrata inventario"), description: tr("Il materiale viene registrato con scorte e formati.") },
  { id: 4, title: tr("Assegnazione pallet"), description: tr("La merce viene associata a un pallet identificato.") },
  { id: 5, title: tr("Posizione in magazzino"), description: tr("Il pallet riceve codice e zona. Mappa visuale in sviluppo.") },
  { id: 6, title: tr("Ordine confermato"), description: tr("L'ufficio crea o conferma l'ordine cliente.") },
  { id: 7, title: tr("Preparazione"), description: tr("Il magazziniere prepara il materiale e aggiorna lo stato.") },
  { id: 8, title: tr("Consegna programmata"), description: tr("La logistica pianifica data, mezzo e percorso.") },
  { id: 9, title: tr("Comunicazione cliente"), description: tr("Il cliente riceve aggiornamento su stato e consegna.") },
  { id: 10, title: tr("Ordine chiuso"), description: tr("Documenti, pagamenti e movimenti vengono archiviati.") },
];

/** Simplified marketing flow (homepage). */
export const marketingWorkflowSteps: WorkflowStep[] = [
  { id: 1, title: tr("DDT in entrata"), description: tr("Registri l'arrivo merce e aggiorni lo stock senza ricopiare righe.") },
  { id: 2, title: tr("Stock aggiornato"), description: tr("Disponibile, prenotato e vendibile restano allineati in tempo reale.") },
  { id: 3, title: tr("Ordine cliente"), description: tr("Cliente, articoli e consegna in un unico flusso ordini.") },
  { id: 4, title: tr("Bancale individuato"), description: tr("QR e codici pallet per trovare la merce. Mappa multipiano in lavorazione.") },
  { id: 5, title: tr("Preparazione"), description: tr("Il magazzino prepara, scansiona e aggiorna lo stato dell'ordine.") },
  { id: 6, title: tr("Consegna"), description: tr("Programmi, confermi e chiudi il ciclo con documenti tracciati.") },
];
