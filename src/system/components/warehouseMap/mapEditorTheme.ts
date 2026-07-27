/** Premium B2B map editor — shared visual tokens */

export const MAP_CHROME = {
  shell: '#13161f',
  panel: '#1a1f2b',
  panelElevated: '#222836',
  border: '#2d3548',
  borderSubtle: '#252b3a',
  text: '#e8ebf2',
  textMuted: '#8b93a7',
  textDim: '#5c6478',
  accent: '#3b6fd9',
  accentHover: '#4c7fe8',
  accentMuted: 'rgba(59, 111, 217, 0.15)',
  danger: '#dc6b6b',
  success: '#4caf82',
  warn: '#c9a050',
} as const;

export const MAP_CANVAS = {
  surround: '#dfe2e8',
  floor: '#ffffff',
  floorBorder: '#c8cdd6',
  grid: '#d8dce3',
  gridMajor: '#c4c9d2',
  gridOpacity: 0.55,
  gridMajorEvery: 5,
} as const;

export const MAP_SELECTION = {
  stroke: '#2f6fed',
  strokeWidth: 2,
  handleFill: '#ffffff',
  handleStroke: '#2f6fed',
  glow: 'rgba(47, 111, 237, 0.35)',
} as const;

export const MAP_SLOT = {
  default: { fill: '#5a6170', stroke: '#3a404c', label: '#f4f5f7' },
  pick: { fill: '#7a6b52', stroke: '#5c5040', label: '#fafafa' },
  reserved: { fill: '#4a6285', stroke: '#354862', label: '#f8fafc' },
  gres: { fill: '#525860', stroke: '#363b44', label: '#f4f5f7' },
} as const;

export const MAP_OCCUPANCY = {
  empty: 'rgba(72, 155, 108, 0.72)',
  partial: 'rgba(184, 142, 62, 0.78)',
  full: 'rgba(180, 82, 82, 0.82)',
  dot: {
    empty: '#4caf82',
    partial: '#c9a050',
    full: '#c45c5c',
  },
} as const;

export const MAP_ZONE = {
  aisle: { fill: 'rgba(148, 163, 184, 0.22)', stroke: '#94a3b8', fillOpacity: 1 },
  showroom: { fill: 'rgba(232, 160, 184, 0.28)', stroke: '#b87a94', fillOpacity: 1 },
  staging: { fill: 'rgba(167, 139, 250, 0.22)', stroke: '#8b6cc7', fillOpacity: 1 },
  returns: { fill: 'rgba(250, 204, 21, 0.18)', stroke: '#b8941a', fillOpacity: 1 },
  packaging: { fill: 'rgba(134, 200, 160, 0.22)', stroke: '#5a9e72', fillOpacity: 1 },
  pick: { fill: 'rgba(217, 180, 120, 0.25)', stroke: '#a88448', fillOpacity: 1 },
  reserved: { fill: 'rgba(96, 140, 200, 0.2)', stroke: '#5a7eb5', fillOpacity: 1 },
  outdoor: { fill: 'rgba(226, 232, 240, 0.5)', stroke: '#64748b', fillOpacity: 1 },
  shell: { fill: '#fafbfc', stroke: '#1e293b', fillOpacity: 1 },
  plain: { fill: 'rgba(100, 116, 139, 0.1)', stroke: '#64748b', fillOpacity: 1 },
} as const;

export const MAP_CORRIDOR = {
  fill: 'rgba(186, 210, 235, 0.35)',
  stroke: '#8fa8c4',
  guide: '#5b8fd4',
  selectedStroke: MAP_SELECTION.stroke,
} as const;

export const MAP_RULER = {
  size: 28,
  bg: '#1a1f2b',
  bgCorner: '#13161f',
  border: '#2d3548',
  tick: '#4a5368',
  tickMajor: '#6b7590',
  label: '#8b93a7',
  labelMajor: '#c5cad6',
} as const;
