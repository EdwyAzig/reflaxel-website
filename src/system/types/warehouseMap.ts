export type WarehouseZoneType = 'AISLE' | 'RACK' | 'STAGING' | 'DOCK' | 'OTHER';

export type OccupancyLevel = 'empty' | 'partial' | 'full';

export interface SlotOccupancy {
  palletCount: number;
  totalBoxes: number;
  productCodes: string[];
  level: OccupancyLevel;
  pallets?: Array<{
    palletId: string;
    qrCode: string;
    totalBoxes: number;
    productCodes: string[];
    loads?: Array<{
      productId: string;
      productCode?: string;
      description?: string;
      boxesQty: number;
      sqmQty?: number;
    }>;
  }>;
}

export interface FloorBackgroundMeta {
  naturalWidth: number;
  naturalHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
  fit: 'fill' | 'contain';
}

export interface WarehouseFloor {
  id: string;
  name: string;
  sortOrder: number;
  backgroundUrl?: string | null;
  backgroundMeta?: FloorBackgroundMeta | null;
  widthUnits: number;
  heightUnits: number;
  gridSize: number;
  metersPerUnit?: number | null;
  isDraft?: boolean;
  isActive: boolean;
}

export interface WarehouseZone {
  id: string;
  floorId: string;
  name: string;
  zoneType: WarehouseZoneType;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  rotation?: number | null;
  metadata?: Record<string, unknown> | null;
}

export interface MapLocation {
  id: string;
  code: string;
  aisle?: string | null;
  rack?: string | null;
  slot?: string | null;
  label?: string | null;
  mapLabel?: string | null;
  isActive: boolean;
  floorId?: string | null;
  zoneId?: string | null;
  x?: number | null;
  y?: number | null;
  width?: number | null;
  height?: number | null;
  rotation?: number | null;
  occupancy?: SlotOccupancy | null;
  activityIntensity?: number;
  moveCount30d?: number;
}

export interface FloorStats {
  floorId: string;
  slotCount: number;
  totalSlots?: number;
  occupiedCount: number;
  totalBoxes?: number;
  utilizationPct?: number;
}

export interface OrphanPallet {
  palletId: string;
  qrCode: string;
  locationCode: string;
  reason: 'unregistered' | 'unplaced';
  locationId?: string;
}

export interface SlottingSuggestion {
  type: 'dead_stock' | 'hot_zone';
  locationCode: string;
  message: string;
  moveCount?: number;
}

export interface WarehouseMapPayload {
  floors: WarehouseFloor[];
  zones: WarehouseZone[];
  locations: MapLocation[];
  floorStats: FloorStats[];
  unplacedLocations: MapLocation[];
  orphans?: {
    orphanPallets: OrphanPallet[];
    unregisteredLocationCodes: string[];
  };
  slottingSuggestions?: SlottingSuggestion[];
  activityByCode?: Record<string, { moveCount: number; intensity: number }>;
}

export type MapSearchResultType = 'location' | 'pallet' | 'product' | 'zone' | 'rack';

export interface MapSearchResult {
  type: MapSearchResultType;
  id: string;
  label: string;
  subtitle?: string;
  code?: string | null;
  floorId?: string | null;
  zoneId?: string | null;
  rackPrefix?: string | null;
  slotIds?: string[];
  x?: number | null;
  y?: number | null;
  width?: number | null;
  height?: number | null;
  productCode?: string;
  palletCode?: string;
  occupancy?: SlotOccupancy;
}

export interface RackGeneratePayload {
  floorId: string;
  prefix: string;
  rows?: number;
  cols?: number;
  levels?: number;
  binsPerLevel?: number;
  startX?: number;
  startY?: number;
  slotWidth?: number;
  slotHeight?: number;
  gap?: number;
}

export type MapTool = import('@cms/types/mapEditor').MapTool;

export interface MapLayerVisibility {
  zones: boolean;
  labels: boolean;
  occupancy: boolean;
  activity: boolean;
  grid: boolean;
}

export type MapSelectionItem = { kind: 'zone' | 'slot'; id: string };

export type MapSelection = MapSelectionItem | { kind: 'multi'; items: MapSelectionItem[] } | null;

export function selectionItems(sel: MapSelection): MapSelectionItem[] {
  if (!sel) return [];
  if (sel.kind === 'multi') return sel.items;
  return [sel];
}

export function selectionPrimary(sel: MapSelection): MapSelectionItem | null {
  const items = selectionItems(sel);
  return items[0] ?? null;
}

export function isMapSelected(sel: MapSelection, kind: 'zone' | 'slot', id: string): boolean {
  return selectionItems(sel).some((i) => i.kind === kind && i.id === id);
}

export function toggleMultiSelection(sel: MapSelection, item: MapSelectionItem): MapSelection {
  const items = selectionItems(sel);
  const exists = items.some((i) => i.kind === item.kind && i.id === item.id);
  if (exists) {
    const next = items.filter((i) => !(i.kind === item.kind && i.id === item.id));
    if (next.length === 0) return null;
    if (next.length === 1) return next[0];
    return { kind: 'multi', items: next };
  }
  const next = [...items, item];
  if (next.length === 1) return next[0];
  return { kind: 'multi', items: next };
}

export const ZONE_TYPE_LABELS: Record<WarehouseZoneType, string> = {
  AISLE: 'Corsia',
  RACK: 'Scaffale',
  STAGING: 'Staging',
  DOCK: 'Banchina',
  OTHER: 'Altro',
};

export const OCCUPANCY_COLORS: Record<OccupancyLevel, string> = {
  empty: 'rgba(72, 155, 108, 0.72)',
  partial: 'rgba(184, 142, 62, 0.78)',
  full: 'rgba(180, 82, 82, 0.82)',
};

export const OCCUPANCY_DOT_COLORS: Record<OccupancyLevel, string> = {
  empty: '#4caf82',
  partial: '#c9a050',
  full: '#c45c5c',
};

export function activityColor(intensity: number): string {
  const t = Math.max(0, Math.min(1, intensity));
  const r = Math.round(59 + t * (239 - 59));
  const g = Math.round(130 - t * 80);
  const b = Math.round(246 - t * 180);
  return `rgba(${r}, ${g}, ${b}, ${0.22 + t * 0.42})`;
}

/** Stronger stroke for activity heat ring. */
export function activityStrokeColor(intensity: number): string {
  const t = Math.max(0, Math.min(1, intensity));
  const r = Math.round(37 + t * (220 - 37));
  const g = Math.round(99 - t * 60);
  const b = Math.round(235 - t * 170);
  return `rgba(${r}, ${g}, ${b}, ${0.45 + t * 0.45})`;
}

export const DEFAULT_LAYERS: MapLayerVisibility = {
  zones: true,
  labels: true,
  occupancy: true,
  activity: false,
  grid: true,
};

export const MAP_ONBOARDING_KEY = 'aldem-warehouse-map-onboarding-done';

/** Stili planimetria (righe gialle, corsie grigie, GRES, ecc.) */
export type ZoneVisualStyle =
  | 'striped-outdoor'
  | 'striped-room'
  | 'aisle'
  | 'pick-area'
  | 'reserved'
  | 'building-shell'
  | 'plain';
