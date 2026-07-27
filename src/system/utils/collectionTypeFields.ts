import type { CollectionType } from '../types/catalog';

export type FieldKind = 'text' | 'number' | 'boolean' | 'select' | 'multiselect';

export interface CollectionFieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  placeholder?: string;
}

export const COLLECTION_TYPE_FIELDS: Record<CollectionType, CollectionFieldDef[]> = {
  PIASTRELLE_GRES: [
    { key: 'formats', label: 'Formati', kind: 'multiselect', placeholder: '60x120, 30x60' },
    { key: 'colors', label: 'Colori', kind: 'multiselect' },
    { key: 'surface', label: 'Superficie', kind: 'text' },
    { key: 'thickness', label: 'Spessore', kind: 'text' },
    { key: 'rectified', label: 'Rettificato', kind: 'boolean' },
    { key: 'sqmPerBox', label: 'mq/scatola', kind: 'number' },
    { key: 'piecesPerBox', label: 'pezzi/scatola', kind: 'number' },
    { key: 'slipRating', label: 'Antiscivolo', kind: 'select', options: ['R9', 'R10', 'R11'] },
    { key: 'usage', label: 'Uso', kind: 'select', options: ['Interno', 'Esterno', 'Interno/Esterno'] },
  ],
  SANITARI: [
    { key: 'productKind', label: 'Tipo', kind: 'select', options: ['WC', 'Bidet', 'Coprivaso'] },
    { key: 'mounting', label: 'Installazione', kind: 'select', options: ['Sospeso', 'A terra'] },
    { key: 'rimless', label: 'Rimless', kind: 'boolean' },
    { key: 'drain', label: 'Scarico', kind: 'text' },
    { key: 'finish', label: 'Finitura', kind: 'text' },
  ],
  MOBILI_BAGNO: [
    { key: 'width', label: 'Larghezza', kind: 'text' },
    { key: 'finish', label: 'Finitura', kind: 'text' },
    { key: 'basin', label: 'Lavabo', kind: 'text' },
    { key: 'mirror', label: 'Specchio', kind: 'text' },
    { key: 'column', label: 'Colonna', kind: 'text' },
    { key: 'mounting', label: 'Installazione', kind: 'select', options: ['Sospeso', 'A terra'] },
  ],
  BOX_DOCCIA: [
    { key: 'size', label: 'Misura', kind: 'text' },
    { key: 'opening', label: 'Apertura', kind: 'select', options: ['Scorrevole', 'Battente', 'Pivot', 'Walk-in'] },
    { key: 'glass', label: 'Cristallo', kind: 'text' },
    { key: 'profile', label: 'Profilo', kind: 'text' },
    { key: 'height', label: 'Altezza', kind: 'text' },
    { key: 'extendable', label: 'Estensibilità', kind: 'text' },
    { key: 'reversible', label: 'Reversibile', kind: 'boolean' },
  ],
  PIATTI_DOCCIA: [
    { key: 'size', label: 'Misura', kind: 'text' },
    { key: 'material', label: 'Materiale', kind: 'text' },
    { key: 'color', label: 'Colore', kind: 'text' },
    { key: 'drain', label: 'Scarico', kind: 'text' },
    { key: 'slipRating', label: 'Antiscivolo', kind: 'select', options: ['R9', 'R10', 'R11'] },
  ],
  RUBINETTERIA: [
    { key: 'finish', label: 'Finitura', kind: 'text' },
    { key: 'mounting', label: 'Installazione', kind: 'text' },
    { key: 'series', label: 'Serie', kind: 'text' },
  ],
  ACCESSORI_BAGNO: [
    { key: 'finish', label: 'Finitura', kind: 'text' },
    { key: 'material', label: 'Materiale', kind: 'text' },
  ],
  PROFILI: [
    { key: 'profileType', label: 'Tipo profilo', kind: 'text' },
    { key: 'material', label: 'Materiale', kind: 'text' },
    { key: 'finish', label: 'Finitura', kind: 'text' },
  ],
  MATERIALI_TECNICI: [
    { key: 'application', label: 'Applicazione', kind: 'text' },
    { key: 'unit', label: 'Unità', kind: 'text' },
  ],
  ARREDO_COMPLEMENTI: [
    { key: 'finish', label: 'Finitura', kind: 'text' },
    { key: 'material', label: 'Materiale', kind: 'text' },
  ],
};

export function getFieldsForType(type: CollectionType): CollectionFieldDef[] {
  return COLLECTION_TYPE_FIELDS[type] || COLLECTION_TYPE_FIELDS.ARREDO_COMPLEMENTI;
}

export const TECHNICAL_SHEET_LABELS: Partial<Record<CollectionType, string>> = {
  PIASTRELLE_GRES: 'Scheda tecnica piastrella',
  SANITARI: 'Scheda tecnica sanitario',
  BOX_DOCCIA: 'Scheda tecnica box doccia',
  PIATTI_DOCCIA: 'Scheda tecnica piatto doccia',
  MOBILI_BAGNO: 'Scheda tecnica mobile bagno',
  RUBINETTERIA: 'Scheda tecnica rubinetteria',
};

export function getTechnicalSheetLabel(type?: CollectionType | null): string {
  if (type && TECHNICAL_SHEET_LABELS[type]) return TECHNICAL_SHEET_LABELS[type]!;
  return 'Scheda tecnica';
}

export function guessCollectionTypeFromText(text: string): CollectionType {
  const hay = text.toLowerCase();
  if (/piastrel|gres|porcellan|ceramic/.test(hay)) return 'PIASTRELLE_GRES';
  if (/sanitar|wc|bidet/.test(hay)) return 'SANITARI';
  if (/mobile|bagno/.test(hay)) return 'MOBILI_BAGNO';
  if (/box doccia|cabina/.test(hay)) return 'BOX_DOCCIA';
  if (/piatto doccia/.test(hay)) return 'PIATTI_DOCCIA';
  if (/rubinet|miscelator/.test(hay)) return 'RUBINETTERIA';
  if (/accessori/.test(hay)) return 'ACCESSORI_BAGNO';
  if (/profil|jolly/.test(hay)) return 'PROFILI';
  if (/tecnico|isolante/.test(hay)) return 'MATERIALI_TECNICI';
  return 'ARREDO_COMPLEMENTI';
}
