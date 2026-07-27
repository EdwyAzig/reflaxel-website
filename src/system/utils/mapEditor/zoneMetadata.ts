import type { Point } from './types';
import type { WarehouseZoneType, ZoneVisualStyle } from '@cms/types/warehouseMap';

export type ZoneMapKind = 'area' | 'corridor' | 'label' | 'dock' | 'staging' | 'obstacle' | 'wall';

export interface ZoneMetadata {
  kind?: ZoneMapKind;
  path?: Point[];
  corridorWidth?: number;
  mapLabel?: string;
  fontSize?: number;
  locked?: boolean;
  /** Draw order on the floor plan (higher = on top). */
  zIndex?: number;
  /** When true, slots/zones cannot overlap this element. */
  blocking?: boolean;
  visualStyle?: string;
}

export function getZoneMetadata(zone: { metadata?: Record<string, unknown> | null }): ZoneMetadata {
  const raw = zone.metadata;
  if (raw && typeof raw === 'object') return raw as ZoneMetadata;
  return {};
}

export function isCorridorZone(zone: { metadata?: Record<string, unknown> | null }): boolean {
  const meta = getZoneMetadata(zone);
  return meta.kind === 'corridor' || (Array.isArray(meta.path) && meta.path.length >= 2);
}

export function isLabelZone(zone: { metadata?: Record<string, unknown> | null }): boolean {
  const meta = getZoneMetadata(zone);
  return meta.kind === 'label' && !!meta.mapLabel;
}

export function isDockZone(zone: { metadata?: Record<string, unknown> | null; zoneType?: string }): boolean {
  const meta = getZoneMetadata(zone);
  return meta.kind === 'dock' || zone.zoneType === 'DOCK';
}

export function isStagingZone(zone: { metadata?: Record<string, unknown> | null; zoneType?: string }): boolean {
  const meta = getZoneMetadata(zone);
  return meta.kind === 'staging' || zone.zoneType === 'STAGING';
}

export function isWallZone(zone: { metadata?: Record<string, unknown> | null }): boolean {
  return getZoneMetadata(zone).kind === 'wall';
}

export function isObstacleZone(zone: { metadata?: Record<string, unknown> | null }): boolean {
  const meta = getZoneMetadata(zone);
  return meta.kind === 'obstacle' || meta.kind === 'wall';
}

/** Solid zones/slots cannot overlap blocking elements (walls, obstacles, all slots). */
export function isBlockingZone(zone: { metadata?: Record<string, unknown> | null }): boolean {
  const meta = getZoneMetadata(zone);
  if (meta.blocking === true) return true;
  if (meta.blocking === false) return false;
  return meta.kind === 'wall' || meta.kind === 'obstacle';
}

export function metadataKindForZoneType(
  zoneType: WarehouseZoneType,
  visualStyle?: ZoneVisualStyle | string | null,
): ZoneMapKind {
  if (visualStyle === 'building-shell') return 'wall';
  switch (zoneType) {
    case 'DOCK':
      return 'dock';
    case 'STAGING':
      return 'staging';
    case 'AISLE':
      return 'area';
    default:
      return 'area';
  }
}

export function buildZoneMetadata(input: {
  zoneType: WarehouseZoneType;
  visualStyle?: ZoneVisualStyle | string | null;
  kind?: ZoneMapKind;
  extra?: Partial<ZoneMetadata>;
}): Record<string, unknown> {
  const kind = input.kind ?? metadataKindForZoneType(input.zoneType, input.visualStyle);
  const blocking = kind === 'wall' || kind === 'obstacle';
  return {
    kind,
    blocking,
    ...(input.visualStyle ? { visualStyle: input.visualStyle } : {}),
    ...input.extra,
  } as Record<string, unknown>;
}

/** Sort zones for SVG paint order (lower zIndex drawn first). */
export function sortZonesByZIndex<T extends { metadata?: Record<string, unknown> | null }>(zones: T[]): T[] {
  return [...zones].sort((a, b) => {
    const za = getZoneMetadata(a).zIndex ?? 0;
    const zb = getZoneMetadata(b).zIndex ?? 0;
    return za - zb;
  });
}

export function nextZoneZIndex(zones: { metadata?: Record<string, unknown> | null }[]): number {
  let max = 0;
  for (const z of zones) {
    const v = getZoneMetadata(z).zIndex ?? 0;
    if (v > max) max = v;
  }
  return max + 1;
}

export function corridorPath(zone: { metadata?: Record<string, unknown> | null }): Point[] {
  return getZoneMetadata(zone).path ?? [];
}

export function corridorWidth(zone: { metadata?: Record<string, unknown> | null }, fallback = 48): number {
  return getZoneMetadata(zone).corridorWidth ?? fallback;
}

export function pathBounds(points: Point[], strokeWidth: number): { x: number; y: number; width: number; height: number } {
  if (points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const pad = strokeWidth / 2;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return {
    x: minX - pad,
    y: minY - pad,
    width: Math.max(strokeWidth, maxX - minX + pad * 2),
    height: Math.max(strokeWidth, maxY - minY + pad * 2),
  };
}

/** Apply a positional delta to zone geometry (corridors translate path, labels move point). */
export function zoneGeometryAfterDelta(
  zone: { x: number; y: number; width: number; height: number; metadata?: Record<string, unknown> | null },
  delta: { dx: number; dy: number },
  nextRect: { x: number; y: number; width: number; height: number },
): { x: number; y: number; width: number; height: number; metadata?: Record<string, unknown> } {
  if (isCorridorZone(zone)) {
    const path = corridorPath(zone).map((p) => ({ x: p.x + delta.dx, y: p.y + delta.dy }));
    const metadata = { ...getZoneMetadata(zone), kind: 'corridor' as const, path };
    return { ...pathBounds(path, corridorWidth(zone)), metadata: metadata as Record<string, unknown> };
  }
  if (isLabelZone(zone)) {
    return { x: nextRect.x, y: nextRect.y, width: zone.width, height: zone.height };
  }
  return { x: nextRect.x, y: nextRect.y, width: nextRect.width, height: nextRect.height };
}
