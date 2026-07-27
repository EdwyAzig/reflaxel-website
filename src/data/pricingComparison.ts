export interface CompetitorComparisonRow {
  feature: string;
  flexius: 'yes' | 'partial' | 'no';
  fattureInCloud: 'yes' | 'partial' | 'no';
  danea: 'yes' | 'partial' | 'no';
  note?: string;
}

export const competitorComparison: readonly CompetitorComparisonRow[] = [
  {
    feature: 'Magazzino fisico con pallet e QR',
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'partial',
    note: 'Flexius è nato per stock fisico e tracciabilità bancali.',
  },
  {
    feature: 'DDT da email → inventario',
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'partial',
  },
  {
    feature: 'Catalogo fornitori distribuito',
    flexius: 'partial',
    fattureInCloud: 'no',
    danea: 'no',
    note: 'Programma Supplier Partner in crescita.',
  },
  {
    feature: 'Fatturazione elettronica / SdI',
    flexius: 'yes',
    fattureInCloud: 'yes',
    danea: 'yes',
  },
  {
    feature: 'Demo interattiva senza registrazione',
    flexius: 'yes',
    fattureInCloud: 'partial',
    danea: 'no',
  },
  {
    feature: 'Trasparenza roadmap funzioni',
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'no',
  },
  {
    feature: 'Verticalità retail materiali edili',
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'partial',
  },
  {
    feature: 'Programma partner multi-livello',
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'no',
  },
] as const;

export const comparisonLegend = {
  yes: 'Sì',
  partial: 'Parziale',
  no: 'No',
} as const;
