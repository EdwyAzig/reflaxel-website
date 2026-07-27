import type { MapLocation, WarehouseZone } from '@cms/types/warehouseMap';
import type { Rect } from './types';
import { rectsOverlap } from './bounds';
import { isCorridorZone, isLabelZone, isBlockingZone } from './zoneMetadata';

export interface CollisionTarget {
  id: string;
  kind: 'zone' | 'slot';
  rect: Rect;
  /** Walls/obstacles block movement; all slots are solid. */
  blocking: boolean;
}

export function slotRect(loc: MapLocation): Rect | null {
  if (loc.x == null || loc.y == null || loc.width == null || loc.height == null) return null;
  return { x: loc.x, y: loc.y, width: loc.width, height: loc.height };
}

export function zoneCollisionRect(zone: WarehouseZone): Rect | null {
  if (isCorridorZone(zone) || isLabelZone(zone)) return null;
  return { x: zone.x, y: zone.y, width: zone.width, height: zone.height };
}

/** Collect solid collision targets for overlap tests (excludes corridors & labels). */
export function collectCollisionTargets(
  zones: WarehouseZone[],
  locations: MapLocation[],
  exclude?: { kind: 'zone' | 'slot'; id: string },
): CollisionTarget[] {
  const out: CollisionTarget[] = [];
  for (const zone of zones) {
    if (exclude?.kind === 'zone' && exclude.id === zone.id) continue;
    const rect = zoneCollisionRect(zone);
    if (!rect) continue;
    out.push({
      id: zone.id,
      kind: 'zone',
      rect,
      blocking: isBlockingZone(zone),
    });
  }
  for (const loc of locations) {
    if (exclude?.kind === 'slot' && exclude.id === loc.id) continue;
    const rect = slotRect(loc);
    if (!rect) continue;
    out.push({ id: loc.id, kind: 'slot', rect, blocking: true });
  }
  return out;
}

/** Returns targets that overlap `rect` (excluding `mover`). */
export function findCollisionOverlaps(
  rect: Rect,
  targets: CollisionTarget[],
  mover: { kind: 'zone' | 'slot'; id: string },
): CollisionTarget[] {
  return targets.filter((t) => {
    if (t.kind === mover.kind && t.id === mover.id) return false;
    return rectsOverlap(rect, t.rect);
  });
}

export function hasCollision(
  rect: Rect,
  zones: WarehouseZone[],
  locations: MapLocation[],
  mover: { kind: 'zone' | 'slot'; id: string },
): boolean {
  const targets = collectCollisionTargets(zones, locations, mover);
  return findCollisionOverlaps(rect, targets, mover).length > 0;
}

/** Collision test for a new element (not yet on map). */
export function hasCollisionForNew(
  rect: Rect,
  zones: WarehouseZone[],
  locations: MapLocation[],
): boolean {
  const targets = collectCollisionTargets(zones, locations);
  return targets.some((t) => rectsOverlap(rect, t.rect));
}

/** If `candidate` overlaps, return `fallback` (typically drag start rect). */
export function resolveRectCollision(
  candidate: Rect,
  fallback: Rect,
  zones: WarehouseZone[],
  locations: MapLocation[],
  mover: { kind: 'zone' | 'slot'; id: string },
): Rect {
  if (!hasCollision(candidate, zones, locations, mover)) return candidate;
  return fallback;
}
