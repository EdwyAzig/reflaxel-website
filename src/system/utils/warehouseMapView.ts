import type { MapLocation, WarehouseFloor, WarehouseZone } from '@cms/types/warehouseMap';
import { floorDimensionsFromImageAspect } from '@cms/utils/mapEditor';

export interface MapBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Impossibile leggere immagine'));
    };
    img.src = url;
  });
}

export function floorDimensionsFromImage(
  width: number,
  height: number,
): { widthUnits: number; heightUnits: number } {
  return floorDimensionsFromImageAspect(width, height);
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

export function computeFitTransform(
  bounds: MapBounds,
  viewportW: number,
  viewportH: number,
  minZoom = 0.35,
  maxZoom = 2.5,
  margin = 48,
): { zoom: number; pan: { x: number; y: number } } {
  const availW = Math.max(200, viewportW - margin * 2);
  const availH = Math.max(160, viewportH - margin * 2);
  const scaleX = availW / bounds.width;
  const scaleY = availH / bounds.height;
  const zoom = Math.min(maxZoom, Math.max(minZoom, Math.min(scaleX, scaleY)));
  const panX = (viewportW - bounds.width * zoom) / 2 - bounds.x * zoom;
  const panY = (viewportH - bounds.height * zoom) / 2 - bounds.y * zoom;
  return { zoom, pan: { x: panX, y: panY } };
}

export function clampSlotToFloor(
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

export function computeFloorStatsFromLocations(locations: MapLocation[]) {
  const placed = locations.filter(
    (l) => l.x != null && l.y != null && l.width != null && l.height != null,
  );
  const occupied = placed.filter(
    (l) => (l.occupancy?.palletCount ?? 0) > 0 || l.occupancy?.level === 'partial' || l.occupancy?.level === 'full',
  );
  const totalBoxes = placed.reduce((s, l) => s + (l.occupancy?.totalBoxes ?? 0), 0);
  return {
    slotCount: placed.length,
    totalSlots: locations.length,
    occupiedCount: occupied.length,
    totalBoxes,
    utilizationPct: placed.length ? Math.round((occupied.length / placed.length) * 100) : 0,
  };
}
