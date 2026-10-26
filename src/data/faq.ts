import type { FaqItem } from './types';

export const faqItems: FaqItem[] = [
  {
    id: 'availability',
    question: 'Il sistema RE: Flaxel è già disponibile?',
    answer:
      'Il nucleo operativo — ordini, clienti, inventario, pallet, logistica — è utilizzabile. Catalogo vetrina, mappa magazzino e showroom cliente sono ancora in sviluppo. Essential e Professional sono attivabili su richiesta; Innovation su candidatura.',
  },
  {
    id: 'import',
    question: 'È possibile importare clienti e prodotti?',
    answer:
      'Oggi supportiamo import di clienti e listini fornitori da Excel e CSV. Import catalogo prodotti e formati METEL sono in roadmap — li valutiamo in onboarding se previsti per il tuo caso.',
  },
  {
    id: 'mobile',
    question: 'Funziona da smartphone?',
    answer:
      'Sì per ordini, scanner QR, logistica e inventario. La consultazione catalogo vetrina da mobile arriverà con il modulo catalogo.',
  },
  {
    id: 'install',
    question: 'È necessario installare qualcosa?',
    answer:
      'No. RE: Flaxel è una piattaforma web accessibile da browser. Per funzioni specifiche come la stampa termica Phomemo è sufficiente il Bluetooth del dispositivo.',
  },
  {
    id: 'users',
    question: 'È possibile gestire più utenti?',
    answer:
      'Sì. Ogni organizzazione può configurare team con ruoli distinti: Admin, Office, Worker e Tech. L\'accesso cliente showroom è in sviluppo.',
  },
  {
    id: 'qr',
    question: 'Come funziona lo scanner QR?',
    answer:
      'Oggi QR per pallet, prodotti e DDT. In magazzino scansioni per aprire la scheda, registrare movimenti o avviare ordini rapidi. QR catalogo in beta.',
  },
  {
    id: 'invoicing',
    question: 'Sostituisce il gestionale di fatturazione?',
    answer:
      'RE: Flaxel gestisce ordini, documenti di vendita e fatturazione elettronica XML per SDI/Aruba. Per esigenze contabili complesse valutiamo l\'integrazione con il tuo commercialista o gestionale esistente.',
  },
  {
    id: 'ai-required',
    question: 'Le funzioni AI sono obbligatorie?',
    answer:
      'No. Le funzioni AI sono opzionali e attivabili singolarmente nel pacchetto Innovation.',
  },
  {
    id: 'demo',
    question: 'Posso provarlo prima di contattarvi?',
    answer:
      'Sì. La demo mostra ordini, stock e magazzino con dati di esempio — nessun login. Catalogo e showroom non sono ancora nella demo pubblica. Per una sessione su moduli in sviluppo, scrivici.',
  },
  {
    id: 'enterprise',
    question: 'Il pacchetto Enterprise è già acquistabile?',
    answer:
      'No. Enterprise Partner non è ancora disponibile. Puoi iscriverti alla lista d\'attesa.',
  },
];
