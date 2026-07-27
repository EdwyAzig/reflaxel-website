import type { ZoneVisualStyle } from '@cms/types/warehouseMap';
import { tagZoneName } from '@cms/utils/warehouseZoneVisuals';
import { buildZoneMetadata } from '@cms/utils/mapEditor';

/** Layout planimetria showroom Aldem — proporzioni come reference utente */
export const ALDEM_SHOWROOM_FLOOR = { widthUnits: 1600, heightUnits: 900 };

export interface LayoutZoneSpec {
  name: string;
  zoneType: 'AISLE' | 'RACK' | 'STAGING' | 'DOCK' | 'OTHER';
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  visualStyle: ZoneVisualStyle;
}

export interface LayoutRackSpec {
  prefix: string;
  rows: number;
  cols: number;
  levels: number;
  startX: number;
  startY: number;
  slotWidth: number;
  slotHeight: number;
  gap: number;
}

export const ALDEM_SHOWROOM_ZONES: LayoutZoneSpec[] = [
  {
    name: 'Outside stockage',
    visualStyle: 'striped-outdoor',
    zoneType: 'OTHER',
    x: 24,
    y: 48,
    width: 260,
    height: 804,
    color: '#fbbf24',
  },
  {
    name: 'Capannone',
    visualStyle: 'building-shell',
    zoneType: 'OTHER',
    x: 284,
    y: 48,
    width: 1292,
    height: 804,
    color: '#ffffff',
  },
  {
    name: 'Showroom Area',
    visualStyle: 'striped-room',
    zoneType: 'STAGING',
    x: 304,
    y: 68,
    width: 1252,
    height: 96,
    color: '#fef9c3',
  },
  {
    name: 'Export Area',
    visualStyle: 'aisle',
    zoneType: 'DOCK',
    x: 284,
    y: 68,
    width: 72,
    height: 220,
    color: '#c8c8c8',
  },
  {
    name: 'Bath Showroom',
    visualStyle: 'striped-room',
    zoneType: 'STAGING',
    x: 304,
    y: 180,
    width: 200,
    height: 260,
    color: '#fef9c3',
  },
  {
    name: 'Office',
    visualStyle: 'striped-room',
    zoneType: 'OTHER',
    x: 304,
    y: 560,
    width: 280,
    height: 272,
    color: '#fef9c3',
  },
  {
    name: 'Bathroom',
    visualStyle: 'striped-room',
    zoneType: 'OTHER',
    x: 588,
    y: 680,
    width: 88,
    height: 152,
    color: '#fef9c3',
  },
  {
    name: 'Pick Stock Area',
    visualStyle: 'pick-area',
    zoneType: 'STAGING',
    x: 520,
    y: 180,
    width: 720,
    height: 112,
    color: '#f59e0b',
  },
  {
    name: 'Reserved',
    visualStyle: 'reserved',
    zoneType: 'OTHER',
    x: 1480,
    y: 320,
    width: 72,
    height: 400,
    color: '#2563eb',
  },
];

export const ALDEM_SHOWROOM_RACKS: LayoutRackSpec[] = [
  {
    prefix: 'PICK',
    rows: 2,
    cols: 8,
    levels: 1,
    startX: 528,
    startY: 188,
    slotWidth: 86,
    slotHeight: 48,
    gap: 4,
  },
  {
    prefix: 'GRES',
    rows: 3,
    cols: 6,
    levels: 1,
    startX: 528,
    startY: 320,
    slotWidth: 108,
    slotHeight: 56,
    gap: 6,
  },
  {
    prefix: 'GRES',
    rows: 2,
    cols: 6,
    levels: 1,
    startX: 528,
    startY: 520,
    slotWidth: 108,
    slotHeight: 56,
    gap: 6,
  },
  {
    prefix: 'GRES',
    rows: 2,
    cols: 3,
    levels: 1,
    startX: 1240,
    startY: 520,
    slotWidth: 108,
    slotHeight: 56,
    gap: 6,
  },
  {
    prefix: 'RSV',
    rows: 8,
    cols: 1,
    levels: 1,
    startX: 1492,
    startY: 328,
    slotWidth: 56,
    slotHeight: 44,
    gap: 4,
  },
];

export function layoutZonePayload(floorId: string, spec: LayoutZoneSpec) {
  return {
    floorId,
    name: tagZoneName(spec.visualStyle, spec.name),
    zoneType: spec.zoneType,
    x: spec.x,
    y: spec.y,
    width: spec.width,
    height: spec.height,
    color: spec.color,
    rotation: null,
    metadata: buildZoneMetadata({
      zoneType: spec.zoneType,
      visualStyle: spec.visualStyle,
    }),
  };
}
