import type { WarehouseFloor } from '@cms/types/warehouseMap';
import type { FloorBackgroundMeta } from '@cms/types/warehouseMap';
import type { Point, Rect } from './types';

/** Floor dimensions preserving exact image aspect ratio (long edge = maxEdge). */
export function floorDimensionsFromImageAspect(
  naturalWidth: number,
  naturalHeight: number,
  maxEdge = 1600,
): { widthUnits: number; heightUnits: number } {
  if (naturalWidth <= 0 || naturalHeight <= 0) {
    return { widthUnits: 1200, heightUnits: 800 };
  }
  if (naturalWidth >= naturalHeight) {
    const widthUnits = maxEdge;
    const heightUnits = Math.max(400, Math.round((maxEdge * naturalHeight) / naturalWidth));
    return { widthUnits, heightUnits };
  }
  const heightUnits = maxEdge;
  const widthUnits = Math.max(400, Math.round((maxEdge * naturalWidth) / naturalHeight));
  return { widthUnits, heightUnits };
}

export function createFillBackgroundMeta(
  naturalWidth: number,
  naturalHeight: number,
  floorW: number,
  floorH: number,
): FloorBackgroundMeta {
  return {
    naturalWidth,
    naturalHeight,
    x: 0,
    y: 0,
    width: floorW,
    height: floorH,
    fit: 'fill',
  };
}

export function createContainBackgroundMeta(
  naturalWidth: number,
  naturalHeight: number,
  floorW: number,
  floorH: number,
): FloorBackgroundMeta {
  const scale = Math.min(floorW / naturalWidth, floorH / naturalHeight);
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  return {
    naturalWidth,
    naturalHeight,
    x: (floorW - width) / 2,
    y: (floorH - height) / 2,
    width,
    height,
    fit: 'contain',
  };
}

export function resolveBackgroundDrawRect(
  floor: Pick<WarehouseFloor, 'widthUnits' | 'heightUnits' | 'backgroundMeta'>,
): Rect & { fit: FloorBackgroundMeta['fit'] } {
  const meta = floor.backgroundMeta;
  if (meta && meta.width > 0 && meta.height > 0) {
    return { x: meta.x, y: meta.y, width: meta.width, height: meta.height, fit: meta.fit };
  }
  const floorW = floor.widthUnits;
  const floorH = floor.heightUnits;
  return { x: 0, y: 0, width: floorW, height: floorH, fit: 'fill' };
}

export function distanceBetweenPoints(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function metersPerUnitFromCalibration(
  pointA: Point,
  pointB: Point,
  realMeters: number,
): number | null {
  const units = distanceBetweenPoints(pointA, pointB);
  if (units < 1 || realMeters <= 0) return null;
  return realMeters / units;
}

/** Resize floor to image aspect and fill background rect to full floor. */
export function fitFloorLayoutToBackground(
  meta: FloorBackgroundMeta,
): { widthUnits: number; heightUnits: number; backgroundMeta: FloorBackgroundMeta } {
  const { widthUnits, heightUnits } = floorDimensionsFromImageAspect(
    meta.naturalWidth,
    meta.naturalHeight,
  );
  return {
    widthUnits,
    heightUnits,
    backgroundMeta: createFillBackgroundMeta(meta.naturalWidth, meta.naturalHeight, widthUnits, heightUnits),
  };
}
