import type { LucideIcon } from 'lucide-react';
import { Gift, Handshake, Award, Package } from 'lucide-react';

export type PartnerProgramId = 'referral' | 'affiliate' | 'solution' | 'supplier';

export interface PartnerProgram {
  id: PartnerProgramId;
  icon: LucideIcon;
  label: string;
  title: string;
  lead: string;
  points: readonly string[];
  accent: string;
  metric?: string;
  metricLabel?: string;
  href: string;
}

export const partnerPrograms: readonly PartnerProgram[] = [
  {
    id: 'referral',
    icon: Gift,
    label: 'A · Customer Referral',
    title: 'Presenta uno showroom, guadagni entrambi',
    lead:
      'Per clienti Flexius già attivi. Quando il collega diventa cliente e completa i primi 60 giorni, ricevete entrambi €250 di credito Flexius.',
    points: [
      'Credito commerciale (non denaro): resta nel rapporto e riduce il churn',
      'Link personale, stato segnalazioni e saldo credito nel portale',
      'Documentato in fattura secondo la procedura concordata',
    ],
    accent: 'from-emerald-600 to-teal-600',
    metric: '€250',
    metricLabel: 'credito per referral',
    href: '/partners#referral',
  },
  {
    id: 'affiliate',
    icon: Handshake,
    label: 'B · Affiliate Program',
    title: 'Invia lead. Guadagni sul ricavo incassato',
    lead:
      'Per consulenti, creator di settore, newsletter e software complementari. Solo su invito. 15% dei canoni netti incassati nei primi 12 mesi.',
    points: [
      'Calcolo sul ricavo effettivamente incassato (IVA, sconti e insoluti esclusi)',
      'Finestra di attribuzione 90 giorni · niente auto-referral · niente clienti già in CRM',
      'Pagamento 30–45 giorni dopo l’incasso · eventuali storni su annullamenti',
    ],
    accent: 'from-sky-600 to-cyan-600',
    metric: '15%',
    metricLabel: 'sui canoni incassati',
    href: '/partners#affiliate',
  },
  {
    id: 'solution',
    icon: Award,
    label: 'C · Solution Partner',
    title: 'Chi aiuta davvero il cliente a partire',
    lead:
      'Consulenti gestionali, tecnici, agenzie verticali e professionisti del retail materiali. Tre livelli: Registered, Certified, Strategic.',
    points: [
      'Registered: opportunità qualificate → commissione referral',
      'Certified: formazione Flexius → fino al 20% del primo anno, lead condivisi, co-marketing',
      'Strategic: onboarding e supporto locale → margine servizi e partnership commerciale',
    ],
    accent: 'from-slate-800 to-slate-600',
    metric: '3',
    metricLabel: 'livelli partner',
    href: '/partners#solution',
  },
  {
    id: 'supplier',
    icon: Package,
    label: 'D · Supplier Partner',
    title: 'Il catalogo del fornitore, vivo in ogni showroom',
    lead:
      'Digitalizziamo e manteniamo il tuo catalogo in Flexius. I rivenditori lo usano subito: meno file, aggiornamenti centralizzati, pagina marchio e statistiche aggregate.',
    points: [
      'Catalogo verificato e distribuzione ai dealer',
      'Meno richieste di listini e PDF sparsi',
      'Flywheel: più fornitori → catalogo migliore → più showroom → più valore per te',
    ],
    accent: 'from-amber-700 to-orange-600',
    metric: '12+',
    metricLabel: 'fornitori in catalogo',
    href: '/partners#supplier',
  },
] as const;

export const partnerOnboardingSteps = [
  {
    step: '1',
    title: 'Candidati',
    text: 'Raccontaci chi sei e quale programma ti interessa. Referral, affiliato, solution o supplier: percorsi distinti, regole pubbliche.',
  },
  {
    step: '2',
    title: 'Onboarding',
    text: 'Verifichiamo il fit, definiamo il livello e ti diamo accesso al portale con materiali, link tracciati e regole commissioni.',
  },
  {
    step: '3',
    title: 'Guadagna',
    text: 'Crediti, commissioni o margine servizi — tracciati nel portale. Pagamenti e documenti fiscali secondo le regole del programma.',
  },
] as const;

export const supplierFlywheel = [
  { id: 'supplier', label: 'Fornitore', desc: 'Catalogo digitalizzato' },
  { id: 'catalog', label: 'Catalogo', desc: 'Distribuito ai dealer' },
  { id: 'showroom', label: 'Showroom', desc: 'Ordini e stock aggiornati' },
  { id: 'orders', label: 'Ordini', desc: 'Dati aggregati per il fornitore' },
] as const;
