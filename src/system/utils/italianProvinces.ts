function normalizePlaceName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/^metropolitan city of /, '')
    .replace(/^citta metropolitana di /, '')
    .replace(/^citta metropolitana /, '')
    .replace(/^provincia autonoma di /, '')
    .replace(/^provincia di /, '')
    .replace(/^libero consorzio comunale di /, '');
}

const PROVINCE_BY_NAME: Record<string, string> = {
  agrigento: 'AG',
  alessandria: 'AL',
  ancona: 'AN',
  aosta: 'AO',
  "valle d'aosta": 'AO',
  arezzo: 'AR',
  'ascoli piceno': 'AP',
  asti: 'AT',
  avellino: 'AV',
  bari: 'BA',
  'barletta-andria-trani': 'BT',
  belluno: 'BL',
  benevento: 'BN',
  bergamo: 'BG',
  biella: 'BI',
  bologna: 'BO',
  bolzano: 'BZ',
  brescia: 'BS',
  brindisi: 'BR',
  cagliari: 'CA',
  caltanissetta: 'CL',
  campobasso: 'CB',
  caserta: 'CE',
  catania: 'CT',
  catanzaro: 'CZ',
  chieti: 'CH',
  como: 'CO',
  cosenza: 'CS',
  cremona: 'CR',
  crotone: 'KR',
  cuneo: 'CN',
  enna: 'EN',
  fermo: 'FM',
  ferrara: 'FE',
  firenze: 'FI',
  florence: 'FI',
  foggia: 'FG',
  'forli-cesena': 'FC',
  frosinone: 'FR',
  genova: 'GE',
  genoa: 'GE',
  gorizia: 'GO',
  grosseto: 'GR',
  imperia: 'IM',
  isernia: 'IS',
  "l'aquila": 'AQ',
  laquila: 'AQ',
  'la spezia': 'SP',
  latina: 'LT',
  lecce: 'LE',
  lecco: 'LC',
  livorno: 'LI',
  lodi: 'LO',
  lucca: 'LU',
  macerata: 'MC',
  mantova: 'MN',
  mantua: 'MN',
  'massa-carrara': 'MS',
  matera: 'MT',
  messina: 'ME',
  milan: 'MI',
  milano: 'MI',
  modena: 'MO',
  'monza e della brianza': 'MB',
  naples: 'NA',
  napoli: 'NA',
  novara: 'NO',
  nuoro: 'NU',
  oristano: 'OR',
  padova: 'PD',
  padua: 'PD',
  palermo: 'PA',
  parma: 'PR',
  pavia: 'PV',
  perugia: 'PG',
  'pesaro e urbino': 'PU',
  pescara: 'PE',
  piacenza: 'PC',
  pisa: 'PI',
  pistoia: 'PT',
  pordenone: 'PN',
  potenza: 'PZ',
  prato: 'PO',
  ragusa: 'RG',
  ravenna: 'RA',
  'reggio calabria': 'RC',
  'reggio emilia': 'RE',
  rieti: 'RI',
  rimini: 'RN',
  roma: 'RM',
  rome: 'RM',
  rovigo: 'RO',
  salerno: 'SA',
  sassari: 'SS',
  savona: 'SV',
  siena: 'SI',
  siracusa: 'SR',
  sondrio: 'SO',
  'south sardinia': 'SU',
  'sud sardegna': 'SU',
  syracuse: 'SR',
  taranto: 'TA',
  teramo: 'TE',
  terni: 'TR',
  torino: 'TO',
  turin: 'TO',
  trapani: 'TP',
  trento: 'TN',
  treviso: 'TV',
  trieste: 'TS',
  udine: 'UD',
  varese: 'VA',
  venezia: 'VE',
  venice: 'VE',
  'verbano-cusio-ossola': 'VB',
  vercelli: 'VC',
  verona: 'VR',
  'vibo valentia': 'VV',
  vicenza: 'VI',
  viterbo: 'VT',
};

const LOCALITY_IT: Record<string, string> = {
  turin: 'Torino',
  milan: 'Milano',
  rome: 'Roma',
  florence: 'Firenze',
  naples: 'Napoli',
  venice: 'Venezia',
  genoa: 'Genova',
  padua: 'Padova',
  mantua: 'Mantova',
  syracuse: 'Siracusa',
  leghorn: 'Livorno',
  piedmont: 'Piemonte',
  lombardy: 'Lombardia',
  liguria: 'Liguria',
  italy: 'Italia',
};

export function provinceCodeFromName(name?: string | null): string {
  if (!name) return '';
  const normalized = normalizePlaceName(name);
  return PROVINCE_BY_NAME[normalized] || '';
}

export function toItalianLocality(name?: string | null): string {
  if (!name) return '';
  const trimmed = name.trim();
  const normalized = normalizePlaceName(trimmed);
  return LOCALITY_IT[normalized] || trimmed;
}

export function resolveItalianProvince(...names: Array<string | null | undefined>): string {
  for (const name of names) {
    const code = provinceCodeFromName(name);
    if (code) return code;
  }
  return '';
}
