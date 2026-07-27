import type { ProblemItem } from './types';

export const problems: ProblemItem[] = [
  {
    id: 'scattered-info',
    problem: 'Informazioni distribuite tra Excel, e-mail e messaggi WhatsApp',
    solution: 'Un unico ambiente con clienti, ordini, inventario e attività collegate',
    feature: 'Piattaforma integrata',
  },
  {
    id: 'stock-visibility',
    problem: 'Difficoltà nel conoscere disponibilità e posizione della merce',
    solution: 'Inventario in tempo reale con pallet e codici QR. Mappa visuale in arrivo.',
    feature: 'WMS e pallet',
  },
  {
    id: 'order-tracking',
    problem: 'Ordini e consegne difficili da seguire per ufficio e clienti',
    solution: 'Timeline ordini, stati chiari e programmazione consegne',
    feature: 'Gestione ordini e logistica',
  },
  {
    id: 'price-lists',
    problem: 'Listini fornitori complicati da aggiornare e consultare',
    solution: 'Import listini multipli, CSV e monitoraggio scadenze',
    feature: 'Fornitori e listini',
  },
  {
    id: 'manual-docs',
    problem: 'Documenti inseriti manualmente riga per riga',
    solution: 'Archivio documentale oggi. Estrazione DDT da PDF in Early Access (Innovation).',
    feature: 'Document intelligence',
  },
  {
    id: 'office-warehouse',
    problem: 'Mancanza di coordinamento tra ufficio e magazzino',
    solution: 'Ruoli dedicati, notifiche real-time e action queue condivisa',
    feature: 'Ruoli e automazioni',
  },
  {
    id: 'customer-updates',
    problem: 'Clienti che chiedono continuamente aggiornamenti su ordini e disponibilità',
    solution: 'Stato ordine e comunicazioni oggi. Showroom riservato cliente in sviluppo.',
    feature: 'CRM e ordini',
  },
];
