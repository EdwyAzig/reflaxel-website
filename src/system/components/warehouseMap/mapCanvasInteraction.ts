import type { MapEditorDrawingState, MapEditorSettings } from '@cms/types/mapEditor';
import type { MapLocation, WarehouseZone } from '@cms/types/warehouseMap';
import {
  applyAlignmentSnap,
  collectSnapTargets,
  moveRect,
  normalizeDrawRect,
  pathToSvgD,
  resizeRectWithHandle,
  resolveRectCollision,
  snapPathPoint,
  snapValue,
  type Point,
  type Rect,
  type ResizeHandle,
} from '@cms/utils/mapEditor';

export function effectiveGrid(gridSize: number, settings: MapEditorSettings): number {
  return settings.snapEnabled ? gridSize : 1;
}

export function worldPointFromEvent(
  e: { clientX: number; clientY: number },
  viewportRect: DOMRect,
  viewport: { pan: { x: number; y: number }; zoom: number },
): Point {
  return {
    x: (e.clientX - viewportRect.left - viewport.pan.x) / viewport.zoom,
    y: (e.clientY - viewportRect.top - viewport.pan.y) / viewport.zoom,
  };
}

export function applyMoveWithGuides(
  startRect: Rect,
  worldDelta: Point,
  grid: number,
  settings: MapEditorSettings,
  excludeId: string,
  zones: WarehouseZone[],
  locations: MapLocation[],
  floorW?: number,
  floorH?: number,
  mover?: { kind: 'zone' | 'slot'; id: string },
): { rect: Rect; guides: import('@cms/types/mapEditor').AlignmentGuide[]; blocked: boolean } {
  let rect = moveRect(startRect, worldDelta, grid, floorW, floorH);
  let guides: import('@cms/types/mapEditor').AlignmentGuide[] = [];
  if (settings.showAlignmentGuides) {
    const others = collectSnapTargets(zones, locations, excludeId);
    const result = applyAlignmentSnap(rect, others);
    rect = result.rect;
    guides = result.guides;
  }
  let blocked = false;
  if (mover) {
    const before = rect;
    rect = resolveRectCollision(rect, startRect, zones, locations, mover);
    blocked =
      (before.x !== startRect.x || before.y !== startRect.y || before.width !== startRect.width || before.height !== startRect.height)
      && rect.x === startRect.x && rect.y === startRect.y && rect.width === startRect.width && rect.height === startRect.height;
  }
  return { rect, guides, blocked };
}

export function zoneDrawPreview(drawing: MapEditorDrawingState, grid: number): Rect | null {
  if (!drawing.zoneDrawStart || !drawing.zoneDrawCurrent) return null;
  const start = {
    x: snapValue(drawing.zoneDrawStart.x, grid),
    y: snapValue(drawing.zoneDrawStart.y, grid),
  };
  const end = {
    x: snapValue(drawing.zoneDrawCurrent.x, grid),
    y: snapValue(drawing.zoneDrawCurrent.y, grid),
  };
  return normalizeDrawRect(start, end);
}

export function corridorPreviewPath(drawing: MapEditorDrawingState, cursor: Point | null, grid: number): Point[] {
  const pts = [...drawing.corridorPoints];
  if (cursor && pts.length > 0) {
    const prev = pts[pts.length - 1];
    pts.push(snapPathPoint(prev, cursor, grid));
  }
  return pts;
}

export { pathToSvgD, resizeRectWithHandle, snapPathPoint, normalizeDrawRect };
export type { Point, Rect, ResizeHandle };
