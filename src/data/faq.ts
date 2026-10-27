// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import type { FaqItem } from './types';

export const faqItems: FaqItem[] = [
  {
    id: 'availability',
    question: tr("Il sistema RE: Flaxel è già disponibile?"),
    answer:
      tr("Il nucleo operativo — ordini, clienti, inventario, pallet, logistica — è utilizzabile. Catalogo vetrina, mappa magazzino e showroom cliente sono ancora in sviluppo. Essential e Professional sono attivabili su richiesta; Innovation su candidatura."),
  },
  {
    id: 'import',
    question: tr("È possibile importare clienti e prodotti?"),
    answer:
      tr("Oggi supportiamo import di clienti e listini fornitori da Excel e CSV. Import catalogo prodotti e formati METEL sono in roadmap — li valutiamo in onboarding se previsti per il tuo caso."),
  },
  {
    id: 'mobile',
    question: tr("Funziona da smartphone?"),
    answer:
      tr("Sì per ordini, scanner QR, logistica e inventario. La consultazione catalogo vetrina da mobile arriverà con il modulo catalogo."),
  },
  {
    id: 'install',
    question: tr("È necessario installare qualcosa?"),
    answer:
      tr("No. RE: Flaxel è una piattaforma web accessibile da browser. Per funzioni specifiche come la stampa termica Phomemo è sufficiente il Bluetooth del dispositivo."),
  },
  {
    id: 'users',
    question: tr("È possibile gestire più utenti?"),
    answer:
      tr("Sì. Ogni organizzazione può configurare team con ruoli distinti: Admin, Office, Worker e Tech. L'accesso cliente showroom è in sviluppo."),
  },
  {
    id: 'qr',
    question: tr("Come funziona lo scanner QR?"),
    answer:
      tr("Oggi QR per pallet, prodotti e DDT. In magazzino scansioni per aprire la scheda, registrare movimenti o avviare ordini rapidi. QR catalogo in beta."),
  },
  {
    id: 'invoicing',
    question: tr("Sostituisce il gestionale di fatturazione?"),
    answer:
      tr("RE: Flaxel gestisce ordini, documenti di vendita e fatturazione elettronica XML per SDI/Aruba. Per esigenze contabili complesse valutiamo l'integrazione con il tuo commercialista o gestionale esistente."),
  },
  {
    id: 'ai-required',
    question: tr("Le funzioni AI sono obbligatorie?"),
    answer:
      tr("No. Le funzioni AI sono opzionali e attivabili singolarmente nel pacchetto Innovation."),
  },
  {
    id: 'demo',
    question: tr("Posso provarlo prima di contattarvi?"),
    answer:
      tr("Sì. La demo mostra ordini, stock e magazzino con dati di esempio — nessun login. Catalogo e showroom non sono ancora nella demo pubblica. Per una sessione su moduli in sviluppo, scrivici."),
  },
  {
    id: 'enterprise',
    question: tr("Il pacchetto Enterprise è già acquistabile?"),
    answer:
      tr("No. Enterprise Partner non è ancora disponibile. Puoi iscriverti alla lista d'attesa."),
  },
];
