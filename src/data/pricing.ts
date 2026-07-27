import type { PricingPlan } from './types';

export const pricingPlans: PricingPlan[] = [
  {
    id: 'essential',
    name: 'Essential',
    priceMonthly: 199,
    activationFee: 790,
    description:
      'Base operativa per vendite, clienti, ordini, inventario e logistica quotidiana. Catalogo vetrina in roadmap.',
    highlights: [
      'Dashboard e KPI operativi',
      'Clienti e ordini con documenti',
      'Inventario e movimenti stock',
      'Logistica e consegne',
      'Ruoli Office e Magazzino',
      'Applicazione mobile',
      'Assistenza standard',
    ],
    cta: 'Richiedi Essential',
  },
  {
    id: 'professional',
    name: 'Professional',
    priceMonthly: 399,
    activationFee: 1490,
    description:
      'Per showroom che vogliono coordinare ufficio e magazzino con strumenti avanzati e automazioni operative.',
    highlights: [
      'Tutto Essential, più:',
      'Gestione avanzata magazzino e pallet',
      'Scanner QR (mappa magazzino in roadmap)',
      'QR Studio per etichette',
      'Fornitori, listini e scadenze',
      'E-mail e fatturazione elettronica',
      'Report e controlli avanzati',
      'Assistenza prioritaria',
    ],
    cta: 'Richiedi Professional',
    badge: 'Più scelto',
  },
  {
    id: 'innovation',
    name: 'Innovation',
    priceMonthly: 699,
    activationFee: 2490,
    description:
      'Accesso su candidatura alle funzioni AI, document intelligence e early access ai nuovi moduli.',
    highlights: [
      'Tutto Professional, più:',
      'Funzioni AI e document intelligence',
      'Parsing DDT e documenti',
      'Funzioni sperimentali attivabili singolarmente',
      'Early Access agli aggiornamenti',
      'Canale diretto per feedback',
      'Onboarding assistito',
      'Supporto prioritario',
    ],
    cta: 'Candidati per Innovation',
    badge: 'Early Access',
    disclaimer:
      'Le funzioni sperimentali possono cambiare e non devono essere l\'unico metodo per operazioni critiche. Attivabili singolarmente in ambiente controllato.',
  },
  {
    id: 'enterprise',
    name: 'Enterprise Partner',
    priceMonthly: null,
    priceLabel: 'Su progetto',
    activationFee: null,
    activationLabel: 'Coming soon',
    description:
      'Soluzione su misura per organizzazioni con esigenze multi-sede, integrazioni personalizzate e SLA dedicati.',
    highlights: [
      'Multi-sede',
      'Integrazioni personalizzate',
      'Migrazione dati complessa',
      'Workflow su misura',
      'SLA dedicato',
      'Formazione del personale',
      'Supporto e consulenza continuativi',
      'Ambiente personalizzato',
    ],
    cta: 'Entra nella lista d\'attesa',
    badge: 'Non ancora disponibile',
    disabled: true,
    unavailable: true,
  },
];

export const categoryLabels: Record<string, string> = {
  platform: 'Piattaforma e accessi',
  dashboard: 'Dashboard',
  sales: 'Vendite e ordini',
  crm: 'Clienti e CRM',
  catalog: 'Catalogo e showroom',
  inventory: 'Inventario e DDT',
  suppliers: 'Fornitori e acquisti',
  wms: 'Magazzino e WMS',
  logistics: 'Logistica',
  qr: 'QR Studio',
  email: 'E-mail e attività',
  settings: 'Impostazioni',
  ai: 'AI e document intelligence',
  mobile: 'Mobile',
};

export const statusLabels: Record<string, string> = {
  available: 'Disponibile',
  'early-access': 'Early Access',
  experimental: 'Sperimentale',
  'in-development': 'In sviluppo',
};

export const packageLabels: Record<string, string> = {
  essential: 'Essential',
  professional: 'Professional',
  innovation: 'Innovation',
  enterprise: 'Enterprise Partner',
};
