import type { MapLocation } from '@cms/types/warehouseMap';
import type { Rect } from './types';
import { detectRackGroup, extractRackPrefix, listRackGroups } from './rackGroup';

export const RACK_LOD_ZOOM_THRESHOLD = 0.42;
export const RACK_SLOT_LABEL_ZOOM_THRESHOLD = 0.52;
export const RACK_LOD_MIN_SLOTS = 4;

export interface RackLodGroup {
  prefix: string;
  bounds: Rect;
  slotIds: string[];
  rows: number;
  cols: number;
  occupiedCount: number;
  avgActivity: number;
}

export function computeRackLodGroups(locations: MapLocation[]): RackLodGroup[] {
  return listRackGroups(locations)
    .filter((g) => g.slotIds.length >= RACK_LOD_MIN_SLOTS)
    .map((g) => {
      const slots = locations.filter((l) => g.slotIds.includes(l.id));
      const avgActivity =
        slots.reduce((s, l) => s + (l.activityIntensity ?? 0), 0) / Math.max(1, slots.length);
      return {
        prefix: g.prefix,
        bounds: g.bounds,
        slotIds: g.slotIds,
        rows: g.rows,
        cols: g.cols,
        occupiedCount: g.occupiedCount,
        avgActivity,
      };
    });
}

export function shouldUseRackLod(zoom: number, slotCount: number): boolean {
  return zoom < RACK_LOD_ZOOM_THRESHOLD && slotCount >= RACK_LOD_MIN_SLOTS;
}

/** Slot IDs that should be hidden because their rack group is rendered as LOD block. */
export function hiddenSlotIdsForLod(locations: MapLocation[], zoom: number): Set<string> {
  const hidden = new Set<string>();
  if (!shouldUseRackLod(zoom, locations.length)) return hidden;
  for (const g of computeRackLodGroups(locations)) {
    for (const id of g.slotIds) hidden.add(id);
  }
  return hidden;
}

export function isRackSlot(code: string): boolean {
  return extractRackPrefix(code) != null;
}

export function rackGroupForSlotId(locations: MapLocation[], slotId: string): RackLodGroup | null {
  const loc = locations.find((l) => l.id === slotId);
  if (!loc) return null;
  const prefix = extractRackPrefix(loc.code);
  if (!prefix) return null;
  const g = detectRackGroup(locations, prefix);
  if (!g || g.slotIds.length < RACK_LOD_MIN_SLOTS) return null;
  const slots = locations.filter((l) => g.slotIds.includes(l.id));
  const avgActivity =
    slots.reduce((s, l) => s + (l.activityIntensity ?? 0), 0) / Math.max(1, slots.length);
  return { prefix: g.prefix, bounds: g.bounds, slotIds: g.slotIds, rows: g.rows, cols: g.cols, occupiedCount: g.occupiedCount, avgActivity };
}
