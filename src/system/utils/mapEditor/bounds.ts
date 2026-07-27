import type { MapLocation, WarehouseFloor, WarehouseZone } from '@cms/types/warehouseMap';
import type { Rect } from './types';

export type MapBounds = Rect;

export function clampPointToFloor(
  x: number,
  y: number,
  width: number,
  height: number,
  floorW: number,
  floorH: number,
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(x, floorW - width)),
    y: Math.max(0, Math.min(y, floorH - height)),
  };
}

export function clampRectToFloor(rect: Rect, floorW: number, floorH: number): Rect {
  const clamped = clampPointToFloor(rect.x, rect.y, rect.width, rect.height, floorW, floorH);
  return { ...rect, x: clamped.x, y: clamped.y };
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width
    && a.x + a.width > b.x
    && a.y < b.y + b.height
    && a.y + a.height > b.y
  );
}

export function unionBounds(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const maxX = Math.max(a.x + a.width, b.x + b.width);
  const maxY = Math.max(a.y + a.height, b.y + b.height);
  return { x, y, width: maxX - x, height: maxY - y };
}

export function computeContentBounds(
  floor: Pick<WarehouseFloor, 'widthUnits' | 'heightUnits'>,
  zones: WarehouseZone[],
  locations: MapLocation[],
  padding = 48,
): MapBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let hasContent = false;

  for (const loc of locations) {
    if (loc.x == null || loc.y == null || loc.width == null || loc.height == null) continue;
    hasContent = true;
    minX = Math.min(minX, loc.x);
    minY = Math.min(minY, loc.y);
    maxX = Math.max(maxX, loc.x + loc.width);
    maxY = Math.max(maxY, loc.y + loc.height);
  }

  for (const zone of zones) {
    hasContent = true;
    minX = Math.min(minX, zone.x);
    minY = Math.min(minY, zone.y);
    maxX = Math.max(maxX, zone.x + zone.width);
    maxY = Math.max(maxY, zone.y + zone.height);
  }

  if (!hasContent) {
    return { x: 0, y: 0, width: floor.widthUnits, height: floor.heightUnits };
  }

  minX = Math.max(0, minX - padding);
  minY = Math.max(0, minY - padding);
  maxX = Math.min(floor.widthUnits, maxX + padding);
  maxY = Math.min(floor.heightUnits, maxY + padding);

  return {
    x: minX,
    y: minY,
    width: Math.max(120, maxX - minX),
    height: Math.max(80, maxY - minY),
  };
}
