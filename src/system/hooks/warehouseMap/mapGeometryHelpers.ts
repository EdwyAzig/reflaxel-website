import type { MapLocation, WarehouseZone } from '@cms/types/warehouseMap';

export const GEOMETRY_KEYS = ['x', 'y', 'width', 'height', 'rotation'] as const;

export function pickGeometry<T extends MapLocation | WarehouseZone>(item: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of GEOMETRY_KEYS) {
    if (item[key] != null) (out as Record<string, unknown>)[key] = item[key];
  }
  return out;
}
