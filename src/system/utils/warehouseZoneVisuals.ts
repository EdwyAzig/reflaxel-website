import type { WarehouseZone, ZoneVisualStyle } from '@cms/types/warehouseMap';
import { MAP_SLOT } from '@cms/components/warehouseMap/mapEditorTheme';

const STYLE_TAG = /^§([a-z-]+)§\s*/;

export function tagZoneName(style: ZoneVisualStyle, name: string): string {
  return `§${style}§ ${name}`;
}

export function parseZoneVisualStyle(zone: Pick<WarehouseZone, 'name' | 'zoneType'>): ZoneVisualStyle {
  const m = zone.name.match(STYLE_TAG);
  if (m) return m[1] as ZoneVisualStyle;

  const n = zone.name.toLowerCase();
  if (n.includes('outside') || n.includes('esterno') || n.includes('stockage')) return 'striped-outdoor';
  if (n.includes('showroom') || n.includes('office') || n.includes('bagno') || n.includes('bathroom')) return 'striped-room';
  if (n.includes('export') || n.includes('riserv') || n.includes('reserved')) return n.includes('riserv') || n.includes('reserved') ? 'reserved' : 'aisle';
  if (n.includes('pick') || n.includes('prelievo')) return 'pick-area';
  if (n.includes('staging')) return 'striped-room';
  if (n.includes('resi') || n.includes('return')) return 'plain';
  if (n.includes('imball') || n.includes('pack')) return 'plain';
  if (zone.zoneType === 'AISLE' || n.includes('corsia') || n.includes('passaggio')) return 'aisle';
  if (zone.zoneType === 'DOCK') return 'aisle';
  return 'plain';
}

export function zoneDisplayName(name: string): string {
  return name.replace(STYLE_TAG, '');
}

export type SlotVisualKind = 'gres' | 'pick' | 'reserved' | 'default';

export function resolveSlotVisualKind(code: string, mapLabel?: string | null): SlotVisualKind {
  const c = code.toUpperCase();
  const label = (mapLabel || '').toUpperCase();
  const hay = `${c} ${label}`;
  if (hay.includes('PICK') || hay.includes('PRELIEVO')) return 'pick';
  if (hay.startsWith('RSV') || hay.includes('RISERV') || hay.includes('RES-')) return 'reserved';
  if (hay.startsWith('G') || hay.includes('GRES')) return 'gres';
  return 'default';
}

export const SLOT_VISUAL = {
  gres: MAP_SLOT.gres,
  pick: MAP_SLOT.pick,
  reserved: MAP_SLOT.reserved,
  default: MAP_SLOT.default,
} as const;
