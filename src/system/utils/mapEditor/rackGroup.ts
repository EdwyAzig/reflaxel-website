import type { MapLocation } from '@cms/types/warehouseMap';
import type { RackGroupInfo, RackArrayOptions, RackDuplicateOptions } from '@cms/types/mapEditor';
import type { Rect } from './types';
import {
  extractRackPrefix,
  inferRackGrid,
  parseRackCode,
} from './rackNaming';

export { extractRackPrefix, formatRackDisplayLabel, isSlotOccupied, suggestNextRackPrefix } from './rackNaming';

const LEGACY_RACK_RE = /^(.+?)-R(\d+)C(\d+)/i;

export function detectRackGroup(locations: MapLocation[], prefix: string): RackGroupInfo | null {
  const clean = prefix.toUpperCase();
  const slots = locations.filter((l) => extractRackPrefix(l.code) === clean && l.x != null && l.y != null);
  if (slots.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxRow = 0;
  let maxCol = 0;

  for (const s of slots) {
    const legacy = s.code.match(LEGACY_RACK_RE);
    if (legacy) {
      maxRow = Math.max(maxRow, Number(legacy[2]));
      maxCol = Math.max(maxCol, Number(legacy[3]));
    }
    minX = Math.min(minX, s.x!);
    minY = Math.min(minY, s.y!);
    maxX = Math.max(maxX, s.x! + (s.width ?? 0));
    maxY = Math.max(maxY, s.y! + (s.height ?? 0));
  }

  const grid = maxRow > 0 && maxCol > 0 ? { rows: maxRow, cols: maxCol } : inferRackGrid(slots);
  const parsed = slots.map((s) => parseRackCode(s.code));
  const levels = Math.max(1, ...parsed.map((p) => p.level ?? 1));

  return {
    prefix: clean,
    slotIds: slots.map((s) => s.id),
    bounds: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
    rows: grid.rows,
    cols: grid.cols,
    levels,
    occupiedCount: slots.filter(
      (s) => (s.occupancy?.palletCount ?? 0) > 0 || s.occupancy?.level === 'partial' || s.occupancy?.level === 'full',
    ).length,
  };
}

export function listRackGroups(locations: MapLocation[]): RackGroupInfo[] {
  const prefixes = new Set<string>();
  for (const l of locations) {
    const p = extractRackPrefix(l.code);
    if (p) prefixes.add(p);
  }
  return [...prefixes]
    .map((p) => detectRackGroup(locations, p))
    .filter((g): g is RackGroupInfo => g != null)
    .sort((a, b) => a.prefix.localeCompare(b.prefix));
}

export function buildDuplicatePatches(
  locations: MapLocation[],
  group: RackGroupInfo,
  options: RackDuplicateOptions,
): Array<{ id: string; before: Partial<MapLocation>; after: Partial<MapLocation> }> {
  const patches: Array<{ id: string; before: Partial<MapLocation>; after: Partial<MapLocation> }> = [];
  for (const id of group.slotIds) {
    const loc = locations.find((l) => l.id === id);
    if (!loc || loc.x == null || loc.y == null) continue;
    const before = { x: loc.x, y: loc.y };
    const after = { x: loc.x + options.offsetX, y: loc.y + options.offsetY };
    if (before.x !== after.x || before.y !== after.y) {
      patches.push({ id, before, after });
    }
  }
  return patches;
}

export function buildArrayPayload(
  base: {
    floorId: string;
    prefix: string;
    rows: number;
    cols: number;
    levels: number;
    binsPerLevel: number;
    startX: number;
    startY: number;
    slotWidth: number;
    slotHeight: number;
    gap: number;
  },
  options: RackArrayOptions,
): import('@cms/types/warehouseMap').RackGeneratePayload[] {
  const payloads: import('@cms/types/warehouseMap').RackGeneratePayload[] = [];
  const groupW = base.cols * (base.slotWidth + base.gap);
  const groupH = base.rows * (base.slotHeight + base.gap);

  for (let iy = 0; iy < options.copiesY; iy++) {
    for (let ix = 0; ix < options.copiesX; ix++) {
      if (ix === 0 && iy === 0) continue;
      payloads.push({
        ...base,
        prefix: `${base.prefix}-${ix + 1}x${iy + 1}`,
        startX: base.startX + ix * (groupW + options.spacingX),
        startY: base.startY + iy * (groupH + options.spacingY),
      });
    }
  }
  return payloads;
}

export function normalizeDrawRect(start: { x: number; y: number }, end: { x: number; y: number }, minSize = 32): Rect {
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const width = Math.max(minSize, Math.abs(end.x - start.x));
  const height = Math.max(minSize, Math.abs(end.y - start.y));
  return { x, y, width, height };
}
