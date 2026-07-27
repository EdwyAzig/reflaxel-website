import type { MapLocation } from '@cms/types/warehouseMap';
import type { WarehouseZone } from '@cms/types/warehouseMap';
import { getZoneMetadata } from './zoneMetadata';

const SLOT_LOCKS_KEY = 'warehouse-map-slot-locks';

export function isZoneLocked(zone: { metadata?: Record<string, unknown> | null } | null | undefined): boolean {
  if (!zone) return false;
  return getZoneMetadata(zone).locked === true;
}

export function withZoneLockMetadata(
  zone: WarehouseZone,
  locked: boolean,
): Record<string, unknown> {
  return { ...getZoneMetadata(zone), locked } as Record<string, unknown>;
}

export function loadSlotLocks(): Set<string> {
  if (typeof localStorage === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(SLOT_LOCKS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function saveSlotLocks(locks: Set<string>): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(SLOT_LOCKS_KEY, JSON.stringify([...locks]));
}

export function isSlotLocked(slotId: string, locks: Set<string>): boolean {
  return locks.has(slotId);
}

export function isLocationLocked(loc: MapLocation | null | undefined, locks: Set<string>): boolean {
  return loc ? locks.has(loc.id) : false;
}
