// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import type { ProblemItem } from './types';

export const problems: ProblemItem[] = [
  {
    id: 'scattered-info',
    problem: tr("Informazioni distribuite tra Excel, e-mail e messaggi WhatsApp"),
    solution: tr("Un unico ambiente con clienti, ordini, inventario e attività collegate"),
    feature: tr("Piattaforma integrata"),
  },
  {
    id: 'stock-visibility',
    problem: tr("Difficoltà nel conoscere disponibilità e posizione della merce"),
    solution: tr("Inventario in tempo reale con pallet e codici QR. Mappa visuale in arrivo."),
    feature: tr("WMS e pallet"),
  },
  {
    id: 'order-tracking',
    problem: tr("Ordini e consegne difficili da seguire per ufficio e clienti"),
    solution: tr("Timeline ordini, stati chiari e programmazione consegne"),
    feature: tr("Gestione ordini e logistica"),
  },
  {
    id: 'price-lists',
    problem: tr("Listini fornitori complicati da aggiornare e consultare"),
    solution: tr("Import listini multipli, CSV e monitoraggio scadenze"),
    feature: tr("Fornitori e listini"),
  },
  {
    id: 'manual-docs',
    problem: tr("Documenti inseriti manualmente riga per riga"),
    solution: tr("Archivio documentale oggi. Estrazione DDT da PDF in Early Access (Innovation)."),
    feature: tr("Document intelligence"),
  },
  {
    id: 'office-warehouse',
    problem: tr("Mancanza di coordinamento tra ufficio e magazzino"),
    solution: tr("Ruoli dedicati, notifiche real-time e action queue condivisa"),
    feature: tr("Ruoli e automazioni"),
  },
  {
    id: 'customer-updates',
    problem: tr("Clienti che chiedono continuamente aggiornamenti su ordini e disponibilità"),
    solution: tr("Stato ordine e comunicazioni oggi. Showroom riservato cliente in sviluppo."),
    feature: tr("CRM e ordini"),
  },
];
