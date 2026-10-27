// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import type { PricingPlan } from './types';

export const pricingPlans: PricingPlan[] = [
  {
    id: 'essential',
    name: 'Essential',
    priceMonthly: 199,
    activationFee: 790,
    description:
      tr("Base operativa per vendite, clienti, ordini, inventario e logistica quotidiana. Catalogo vetrina in roadmap."),
    highlights: [
      tr("Dashboard e KPI operativi"),
      tr("Clienti e ordini con documenti"),
      tr("Inventario e movimenti stock"),
      tr("Logistica e consegne"),
      tr("Ruoli Office e Magazzino"),
      tr("Applicazione mobile"),
      tr("Assistenza standard"),
    ],
    cta: tr("Richiedi Essential"),
  },
  {
    id: 'professional',
    name: 'Professional',
    priceMonthly: 399,
    activationFee: 1490,
    description:
      tr("Per showroom che vogliono coordinare ufficio e magazzino con strumenti avanzati e automazioni operative."),
    highlights: [
      tr("Tutto Essential, più:"),
      tr("Gestione avanzata magazzino e pallet"),
      tr("Scanner QR (mappa magazzino in roadmap)"),
      tr("QR Studio per etichette"),
      tr("Fornitori, listini e scadenze"),
      tr("E-mail e fatturazione elettronica"),
      tr("Report e controlli avanzati"),
      tr("Assistenza prioritaria"),
    ],
    cta: tr("Richiedi Professional"),
    badge: tr("Più scelto"),
  },
  {
    id: 'innovation',
    name: 'Innovation',
    priceMonthly: 699,
    activationFee: 2490,
    description:
      tr("Accesso su candidatura alle funzioni AI, document intelligence e early access ai nuovi moduli."),
    highlights: [
      tr("Tutto Professional, più:"),
      tr("Funzioni AI e document intelligence"),
      tr("Parsing DDT e documenti"),
      tr("Funzioni sperimentali attivabili singolarmente"),
      tr("Early Access agli aggiornamenti"),
      tr("Canale diretto per feedback"),
      tr("Onboarding assistito"),
      tr("Supporto prioritario"),
    ],
    cta: tr("Candidati per Innovation"),
    badge: tr("Early Access"),
    disclaimer:
      tr("Le funzioni sperimentali possono cambiare e non devono essere l'unico metodo per operazioni critiche. Attivabili singolarmente in ambiente controllato."),
  },
  {
    id: 'enterprise',
    name: tr("Enterprise Partner"),
    priceMonthly: null,
    priceLabel: tr("Su progetto"),
    activationFee: null,
    activationLabel: tr("Coming soon"),
    description:
      tr("Soluzione su misura per organizzazioni con esigenze multi-sede, integrazioni personalizzate e SLA dedicati."),
    highlights: [
      tr("Multi-sede"),
      tr("Integrazioni personalizzate"),
      tr("Migrazione dati complessa"),
      tr("Workflow su misura"),
      tr("SLA dedicato"),
      tr("Formazione del personale"),
      tr("Supporto e consulenza continuativi"),
      tr("Ambiente personalizzato"),
    ],
    cta: tr("Entra nella lista d'attesa"),
    badge: tr("Non ancora disponibile"),
    disabled: true,
    unavailable: true,
  },
];

export const categoryLabels: Record<string, string> = {
  platform: tr("Piattaforma e accessi"),
  dashboard: tr("Dashboard"),
  sales: tr("Vendite e ordini"),
  crm: tr("Clienti e CRM"),
  catalog: tr("Catalogo e showroom"),
  inventory: tr("Inventario e DDT"),
  suppliers: tr("Fornitori e acquisti"),
  wms: tr("Magazzino e WMS"),
  logistics: tr("Logistica"),
  qr: tr("QR Studio"),
  email: tr("E-mail e attività"),
  settings: tr("Impostazioni"),
  ai: tr("AI e document intelligence"),
  mobile: tr("Mobile"),
};

export const statusLabels: Record<string, string> = {
  available: tr("Disponibile"),
  'early-access': tr("Early Access"),
  experimental: tr("Sperimentale"),
  'in-development': tr("In sviluppo"),
};

export const packageLabels: Record<string, string> = {
  essential: 'Essential',
  professional: 'Professional',
  innovation: 'Innovation',
  enterprise: tr("Enterprise Partner"),
};
