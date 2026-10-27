// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
export interface CompetitorComparisonRow {
  feature: string;
  flexius: 'yes' | 'partial' | 'no';
  fattureInCloud: 'yes' | 'partial' | 'no';
  danea: 'yes' | 'partial' | 'no';
  note?: string;
}

export const competitorComparison: readonly CompetitorComparisonRow[] = [
  {
    feature: tr("Magazzino fisico con pallet e QR"),
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'partial',
    note: tr("Flexius è nato per stock fisico e tracciabilità bancali."),
  },
  {
    feature: tr("DDT da email → inventario"),
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'partial',
  },
  {
    feature: tr("Catalogo fornitori distribuito"),
    flexius: 'partial',
    fattureInCloud: 'no',
    danea: 'no',
    note: tr("Programma Supplier Partner in crescita."),
  },
  {
    feature: tr("Fatturazione elettronica / SdI"),
    flexius: 'yes',
    fattureInCloud: 'yes',
    danea: 'yes',
  },
  {
    feature: tr("Demo interattiva senza registrazione"),
    flexius: 'yes',
    fattureInCloud: 'partial',
    danea: 'no',
  },
  {
    feature: tr("Trasparenza roadmap funzioni"),
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'no',
  },
  {
    feature: tr("Verticalità retail materiali edili"),
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'partial',
  },
  {
    feature: tr("Programma partner multi-livello"),
    flexius: 'yes',
    fattureInCloud: 'no',
    danea: 'no',
  },
] as const;

export const comparisonLegend = {
  yes: tr("Sì"),
  partial: tr("Parziale"),
  no: tr("No"),
} as const;
