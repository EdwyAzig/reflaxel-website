import type { SupplierDocCategory } from './types';

export interface SupplierBrandIdentity {
  category: SupplierDocCategory;
  logoUrl: string;
  accentColor: string;
  accentLight: string;
  tagline: string;
  website: string;
  sdiCode: string;
  rea: string;
  shareCapital: string;
  iban: string;
  bankName: string;
  foundedYear: number;
}

export const FLEXIUS_BUYER_BRAND = {
  logoUrl: '/flexius-logo-light.png',
  accentColor: '#4f46e5',
  accentLight: '#eef2ff',
  tagline: 'Showroom Manager · Padova',
};

export const SUPPLIER_BRANDS: Record<SupplierDocCategory, SupplierBrandIdentity> = {
  profili: {
    category: 'profili',
    logoUrl: '/demo-docs/logos/profili-design.svg',
    accentColor: '#3b82f6',
    accentLight: '#eff6ff',
    tagline: 'Profili alluminio per pavimenti e rivestimenti',
    website: 'www.profilidesign-demo.it',
    sdiCode: 'M5UXCR1',
    rea: 'VI-412856',
    shareCapital: '€ 500.000 i.v.',
    iban: 'IT60 X054 2811 1010 0000 0123 456',
    bankName: 'Intesa Sanpaolo — Vicenza',
    foundedYear: 1987,
  },
  ceramiche: {
    category: 'ceramiche',
    logoUrl: '/demo-docs/logos/gres-italia.svg',
    accentColor: '#c2410c',
    accentLight: '#fff7ed',
    tagline: 'Gres porcellanato — Distribuzione nazionale',
    website: 'www.gresitalia-demo.it',
    sdiCode: 'KRRH6B9',
    rea: 'MO-298741',
    shareCapital: '€ 1.200.000 i.v.',
    iban: 'IT82 Y030 6909 6061 0000 0067 890',
    bankName: 'UniCredit — Sassuolo',
    foundedYear: 1994,
  },
  rubinetteria: {
    category: 'rubinetteria',
    logoUrl: '/demo-docs/logos/rubinetteria-lombarda.svg',
    accentColor: '#0284c7',
    accentLight: '#f0f9ff',
    tagline: 'Rubinetteria e accessori bagno',
    website: 'www.rublombarda-demo.it',
    sdiCode: 'USAL8PV',
    rea: 'BS-554321',
    shareCapital: '€ 350.000 i.v.',
    iban: 'IT45 R020 0805 2340 0001 2345 678',
    bankName: 'Banco BPM — Brescia',
    foundedYear: 1972,
  },
  mobiletti: {
    category: 'mobiletti',
    logoUrl: '/demo-docs/logos/arredo-bagno-nord.svg',
    accentColor: '#1e40af',
    accentLight: '#eff6ff',
    tagline: 'Arredo bagno, sanitari e box doccia',
    website: 'www.arredobagnonord-demo.it',
    sdiCode: 'W7YVJK9',
    rea: 'PN-187432',
    shareCapital: '€ 2.800.000 i.v.',
    iban: 'IT91 C062 3012 7890 1234 5678 901',
    bankName: 'Credito Emiliano — Pordenone',
    foundedYear: 2001,
  },
};

/** Fake SdI transmission id derived from document seed. */
export function fakeSdiProtocol(seed: string, documentDate: string): string {
  let h = 0;
  const raw = `${seed}-${documentDate}`;
  for (let i = 0; i < raw.length; i++) h = (h * 31 + raw.charCodeAt(i)) >>> 0;
  const hex = h.toString(16).toUpperCase().padStart(8, '0');
  return `IT${documentDate.replace(/-/g, '')}${hex}00000`.slice(0, 18);
}

/** Issue timestamp anchored to document date (business hours). */
export function fakeIssueDateTime(documentDate: string, seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 17 + seed.charCodeAt(i)) >>> 0;
  const hour = 8 + (h % 9);
  const minute = h % 60;
  return `${documentDate}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;
}

export function getSupplierBrand(category: SupplierDocCategory): SupplierBrandIdentity {
  return SUPPLIER_BRANDS[category];
}
