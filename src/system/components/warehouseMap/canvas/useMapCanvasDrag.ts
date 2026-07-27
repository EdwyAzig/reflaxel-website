import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';
import type { MapEditorDrawingState, MapEditorSettings, MapTool } from '@cms/types/mapEditor';
import type { MapLocation, MapSelection, MapSelectionItem, WarehouseFloor, WarehouseZone } from '@cms/types/warehouseMap';
import { pickGeometry } from '@cms/hooks/warehouseMap/mapGeometryHelpers';
import {
  applyMoveWithGuides,
  corridorPreviewPath,
  effectiveGrid,
  resizeRectWithHandle,
  worldPointFromEvent,
  zoneDrawPreview,
} from '../mapCanvasInteraction';
import type { DragKind, DragSession, DragTarget } from './mapCanvasTypes';
import {
  corridorPath,
  corridorWidth,
  getZoneMetadata,
  hasCollisionForNew,
  isCorridorZone,
  pathBounds,
  rectCenter,
  resolveRectCollision,
  rotationDuringDrag,
  snapPathPoint,
  worldDeltaFromScreenDelta,
  type Point,
  type Rect,
  type ResizeHandle,
} from '@cms/utils/mapEditor';

function toRect(item: { x: number; y: number; width: number; height: number }): Rect {
  return { x: item.x, y: item.y, width: item.width, height: item.height };
}

export interface MapCanvasViewport {
  zoom: number;
  pan: { x: number; y: number };
}

export interface UseMapCanvasDragOptions {
  editMode: boolean;
  tool: MapTool;
  editorSettings: MapEditorSettings;
  drawing: MapEditorDrawingState;
  onDrawingChange: (patch: Partial<MapEditorDrawingState>) => void;
  floor: WarehouseFloor;
  zones: WarehouseZone[];
  locations: MapLocation[];
  viewport: MapCanvasViewport;
  viewportRef: RefObject<HTMLDivElement | null>;
  setViewport: (v: MapCanvasViewport) => void;
  calibrating?: boolean;
  onCalibrationPoint?: (point: Point) => void;
  onSelect: (sel: MapSelection, additive?: boolean) => void;
  onGuidesChange: (guides: import('@cms/types/mapEditor').AlignmentGuide[]) => void;
  onLocationCommit: (id: string, before: Partial<MapLocation>, after: Partial<MapLocation>) => void;
  onZoneCommit: (id: string, before: Partial<WarehouseZone>, after: Partial<WarehouseZone>) => void;
  onZonePersist: (zone: WarehouseZone) => void;
  onCommitRotation: (item: MapSelectionItem, before: number | null | undefined, after: number) => void;
  onUpdateCorridorPath: (zoneId: string, path: Point[], width: number) => void;
  onCorridorVertexIndexChange: (index: number | null) => void;
  onCreateZone: (rect: Rect) => void;
  onCreateCorridor: (path: Point[], width: number) => void;
  onUpdateBackgroundMeta?: (patch: Partial<import('@cms/types/warehouseMap').FloorBackgroundMeta>) => void;
  isElementLocked?: (kind: 'zone' | 'slot', id: string) => boolean;
}

export function useMapCanvasDrag({
  editMode,
  tool,
  editorSettings,
  drawing,
  onDrawingChange,
  floor,
  zones,
  locations,
  viewport,
  viewportRef,
  setViewport,
  calibrating = false,
  onCalibrationPoint,
  onSelect,
  onGuidesChange,
  onLocationCommit,
  onZoneCommit,
  onZonePersist,
  onCommitRotation,
  onUpdateCorridorPath,
  onCorridorVertexIndexChange,
  onCreateZone,
  onCreateCorridor,
  onUpdateBackgroundMeta,
  isElementLocked,
}: UseMapCanvasDragOptions) {
  const gridSize = floor.gridSize || 20;
  const snapGrid = effectiveGrid(gridSize, editorSettings);

  const [dragKind, setDragKind] = useState<DragKind>(null);
  const dragSession = useRef<DragSession | null>(null);
  const panStart = useRef<{ clientX: number; clientY: number; pan: { x: number; y: number } } | null>(null);
  const [dragPreview, setDragPreview] = useState<{ target: DragTarget; rect: Rect } | null>(null);
  const [cursorWorld, setCursorWorld] = useState<Point | null>(null);
  const [pathPreview, setPathPreview] = useState<Point[] | null>(null);
  const [rotationPreview, setRotationPreview] = useState<number | null>(null);
  const rotationPreviewRef = useRef<number | null>(null);
  const [collisionBlocked, setCollisionBlocked] = useState(false);
  const [bgPreview, setBgPreview] = useState<{ x: number; y: number } | null>(null);
  const lastCorridorClick = useRef(0);

  const getWorld = useCallback(
    (e: React.PointerEvent | React.MouseEvent) => {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return worldPointFromEvent(e, rect, viewport);
    },
    [viewport, viewportRef],
  );

  const isLocked = useCallback(
    (kind: 'zone' | 'slot', id: string) => isElementLocked?.(kind, id) ?? false,
    [isElementLocked],
  );

  const finishCorridor = useCallback(() => {
    if (drawing.corridorPoints.length >= 2) {
      onCreateCorridor(drawing.corridorPoints, editorSettings.corridorWidth);
    }
    onDrawingChange({ corridorPoints: [] });
  }, [drawing.corridorPoints, editorSettings.corridorWidth, onCreateCorridor, onDrawingChange]);

  const displayFloor = useMemo((): WarehouseFloor => {
    if (!bgPreview || !floor.backgroundMeta) return floor;
    return {
      ...floor,
      backgroundMeta: { ...floor.backgroundMeta, x: bgPreview.x, y: bgPreview.y },
    };
  }, [floor, bgPreview]);

  const getZoneRect = useCallback(
    (zone: WarehouseZone): Rect => {
      if (dragPreview?.target?.kind === 'zone' && dragPreview.target.id === zone.id) {
        return dragPreview.rect;
      }
      return toRect(zone);
    },
    [dragPreview],
  );

  const getSlotRect = useCallback(
    (loc: MapLocation): Rect => {
      if (dragPreview?.target?.kind === 'slot' && dragPreview.target.id === loc.id) {
        return dragPreview.rect;
      }
      return toRect({ x: loc.x!, y: loc.y!, width: loc.width!, height: loc.height! });
    },
    [dragPreview],
  );

  const handleFloorPointerDown = (e: React.PointerEvent) => {
    if (!editMode) return;
    const world = getWorld(e);

    if (calibrating && onCalibrationPoint) {
      e.stopPropagation();
      onCalibrationPoint(world);
      return;
    }

    if (tool === 'zone') {
      e.stopPropagation();
      onDrawingChange({ zoneDrawStart: world, zoneDrawCurrent: world });
      setDragKind('zone-draw');
      return;
    }

    if (tool === 'corridor') {
      e.stopPropagation();
      const now = Date.now();
      if (now - lastCorridorClick.current < 350 && drawing.corridorPoints.length >= 1) {
        finishCorridor();
        lastCorridorClick.current = 0;
        return;
      }
      lastCorridorClick.current = now;
      const pts = [...drawing.corridorPoints];
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        pts.push(snapPathPoint(prev, world, snapGrid));
      } else {
        pts.push({
          x: snapGrid > 1 ? Math.round(world.x / snapGrid) * snapGrid : world.x,
          y: snapGrid > 1 ? Math.round(world.y / snapGrid) * snapGrid : world.y,
        });
      }
      onDrawingChange({ corridorPoints: pts });
      return;
    }

    if (tool === 'measure') {
      e.stopPropagation();
      const pts = [...drawing.measurePoints];
      if (pts.length >= 2) pts.length = 0;
      pts.push(world);
      onDrawingChange({ measurePoints: pts });
      return;
    }

    if (tool === 'label') {
      e.stopPropagation();
      onDrawingChange({ pendingLabelPoint: world });
      return;
    }
  };

  const startBackgroundDrag = (e: React.PointerEvent) => {
    if (!editMode || editorSettings.backgroundLocked || !floor.backgroundMeta || !onUpdateBackgroundMeta) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragKind('background');
    dragSession.current = {
      kind: 'background',
      target: null,
      startRect: { x: 0, y: 0, width: 0, height: 0 },
      startClient: { x: e.clientX, y: e.clientY },
      startBackground: { x: floor.backgroundMeta.x, y: floor.backgroundMeta.y },
    };
    setBgPreview({ x: floor.backgroundMeta.x, y: floor.backgroundMeta.y });
  };

  const startPan = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    const target = e.target as Element;
    const onCanvasBg = target.getAttribute('data-canvas-bg') === 'true' || target.tagName === 'svg';

    const isPanTool = tool === 'pan';
    const isDrawTool = tool === 'zone' || tool === 'corridor' || tool === 'measure' || tool === 'label';
    if (calibrating) return;
    if (isDrawTool && onCanvasBg) return;

    const isPanGesture = isPanTool || (tool !== 'select' && tool !== 'rack') || e.altKey || e.button === 1 || onCanvasBg;
    if (editMode && tool === 'select' && !isPanGesture) return;
    if (!editMode && !onCanvasBg) return;
    if (onCanvasBg && editMode && tool === 'select') onSelect(null);

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragKind('pan');
    panStart.current = { clientX: e.clientX, clientY: e.clientY, pan: { ...viewport.pan } };
  };

  const startElementDrag = (
    e: React.PointerEvent,
    target: DragTarget,
    kind: 'move' | 'resize',
    rect: Rect,
    resizeHandle?: ResizeHandle,
    additive = false,
  ) => {
    if (!editMode || tool !== 'select') return;
    if (target && isLocked(target.kind, target.id)) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragKind(kind);
    dragSession.current = {
      kind,
      target,
      startRect: { ...rect },
      resizeHandle,
      startClient: { x: e.clientX, y: e.clientY },
    };
    if (target) onSelect({ kind: target.kind, id: target.id }, additive || e.shiftKey);
    setDragPreview({ target, rect: { ...rect } });
    onGuidesChange([]);
  };

  const startRotate = (e: React.PointerEvent, target: DragTarget, rect: Rect, currentRotation: number) => {
    if (!editMode || tool !== 'select' || !target) return;
    if (isLocked(target.kind, target.id)) return;
    e.stopPropagation();
    viewportRef.current?.setPointerCapture(e.pointerId);
    const startPointerWorld = getWorld(e);
    setDragKind('rotate');
    dragSession.current = {
      kind: 'rotate',
      target,
      startRect: { ...rect },
      startClient: { x: e.clientX, y: e.clientY },
      startRotation: currentRotation,
      startPointerWorld,
    };
    rotationPreviewRef.current = currentRotation;
    setRotationPreview(currentRotation);
  };

  const startCorridorVertexDrag = (e: React.PointerEvent, zone: WarehouseZone, index: number) => {
    if (!editMode || tool !== 'select') return;
    if (isLocked('zone', zone.id)) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const path = corridorPath(zone);
    setDragKind('corridor-vertex');
    dragSession.current = {
      kind: 'corridor-vertex',
      target: { kind: 'zone', id: zone.id },
      startRect: toRect(zone),
      startClient: { x: e.clientX, y: e.clientY },
      corridorVertexIndex: index,
      startPath: path.map((p) => ({ ...p })),
    };
    setPathPreview(path);
    onCorridorVertexIndexChange(index);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    setCursorWorld(getWorld(e));

    if (dragKind === 'pan' && panStart.current) {
      const dx = e.clientX - panStart.current.clientX;
      const dy = e.clientY - panStart.current.clientY;
      setViewport({ zoom: viewport.zoom, pan: { x: panStart.current.pan.x + dx, y: panStart.current.pan.y + dy } });
      return;
    }

    if (dragKind === 'zone-draw') {
      onDrawingChange({ zoneDrawCurrent: getWorld(e) });
      return;
    }

    const session = dragSession.current;
    if (session?.kind === 'background' && session.startBackground) {
      const dx = e.clientX - session.startClient.x;
      const dy = e.clientY - session.startClient.y;
      const worldDelta = worldDeltaFromScreenDelta(dx, dy, viewport.zoom);
      setBgPreview({
        x: session.startBackground.x + worldDelta.x,
        y: session.startBackground.y + worldDelta.y,
      });
      return;
    }

    if (!session?.target) return;

    if (session.kind === 'rotate' && session.startPointerWorld) {
      const center = rectCenter(session.startRect);
      const world = getWorld(e);
      const angle = rotationDuringDrag(
        session.startRotation ?? 0,
        center,
        session.startPointerWorld,
        world,
        15,
      );
      rotationPreviewRef.current = angle;
      setRotationPreview(angle);
      return;
    }

    if (session.kind === 'corridor-vertex' && session.startPath && session.corridorVertexIndex != null) {
      const world = getWorld(e);
      const idx = session.corridorVertexIndex;
      const path = session.startPath.map((p, i) => {
        if (i !== idx) return { ...p };
        if (idx > 0) {
          return snapPathPoint(session.startPath![idx - 1], world, snapGrid);
        }
        return {
          x: snapGrid > 1 ? Math.round(world.x / snapGrid) * snapGrid : world.x,
          y: snapGrid > 1 ? Math.round(world.y / snapGrid) * snapGrid : world.y,
        };
      });
      setPathPreview(path);
      return;
    }

    const dx = e.clientX - session.startClient.x;
    const dy = e.clientY - session.startClient.y;
    const worldDelta = worldDeltaFromScreenDelta(dx, dy, viewport.zoom);

    let nextRect: Rect;
    if (session.kind === 'move') {
      const excludeId = session.target.id;
      const guided = applyMoveWithGuides(
        session.startRect,
        worldDelta,
        snapGrid,
        editorSettings,
        excludeId,
        zones,
        locations,
        session.target.kind === 'slot' ? floor.widthUnits : undefined,
        session.target.kind === 'slot' ? floor.heightUnits : undefined,
        session.target,
      );
      nextRect = guided.rect;
      setCollisionBlocked(guided.blocked);
      onGuidesChange(guided.guides);
    } else if (session.kind === 'resize') {
      const resized = resizeRectWithHandle(session.startRect, session.resizeHandle ?? 'se', worldDelta, snapGrid);
      nextRect = resolveRectCollision(resized, session.startRect, zones, locations, session.target);
      const blocked =
        (resized.x !== session.startRect.x || resized.y !== session.startRect.y
          || resized.width !== session.startRect.width || resized.height !== session.startRect.height)
        && nextRect.x === session.startRect.x && nextRect.y === session.startRect.y
        && nextRect.width === session.startRect.width && nextRect.height === session.startRect.height;
      setCollisionBlocked(blocked);
      onGuidesChange([]);
    } else {
      return;
    }

    setDragPreview({ target: session.target, rect: nextRect });
  };

  const endDrag = () => {
    if (dragKind === 'pan') {
      panStart.current = null;
      setDragKind(null);
      return;
    }

    if (dragKind === 'zone-draw') {
      const preview = zoneDrawPreview(drawing, snapGrid);
      if (preview && preview.width >= 32 && preview.height >= 24) {
        if (!hasCollisionForNew(preview, zones, locations)) {
          onCreateZone(preview);
        }
      }
      onDrawingChange({ zoneDrawStart: null, zoneDrawCurrent: null });
      setDragKind(null);
      return;
    }

    const session = dragSession.current;

    if (session?.kind === 'background' && session.startBackground && bgPreview && onUpdateBackgroundMeta) {
      void onUpdateBackgroundMeta({ x: bgPreview.x, y: bgPreview.y });
      setBgPreview(null);
      dragSession.current = null;
      setDragKind(null);
      return;
    }

    if (session?.kind === 'rotate' && session.target) {
      const angle = rotationPreviewRef.current ?? rotationPreview;
      if (angle != null) {
        onCommitRotation(session.target, session.startRotation ?? 0, angle);
      }
      rotationPreviewRef.current = null;
      setRotationPreview(null);
      dragSession.current = null;
      setDragKind(null);
      return;
    }

    if (session?.kind === 'corridor-vertex' && session.target && pathPreview) {
      const zone = zones.find((z) => z.id === session.target!.id);
      if (zone) {
        onUpdateCorridorPath(zone.id, pathPreview, corridorWidth(zone));
      }
      setPathPreview(null);
      dragSession.current = null;
      setDragKind(null);
      return;
    }

    const preview = dragPreview;

    if (session?.target && preview) {
      const { target } = session;
      const before = session.startRect;
      const after = preview.rect;

      if (target.kind === 'zone') {
        const zone = zones.find((z) => z.id === target.id);
        if (zone) {
          if (isCorridorZone(zone)) {
            const dx = after.x - before.x;
            const dy = after.y - before.y;
            const path = corridorPath(zone).map((p) => ({ x: p.x + dx, y: p.y + dy }));
            const meta = { ...getZoneMetadata(zone), kind: 'corridor' as const, path };
            const bounds = pathBounds(path, corridorWidth(zone));
            const afterZone = { ...bounds, metadata: meta };
            onZoneCommit(
              target.id,
              { ...pickGeometry({ ...zone, ...before } as WarehouseZone), metadata: zone.metadata },
              afterZone,
            );
            onZonePersist({ ...zone, ...bounds, metadata: meta });
          } else {
            onZoneCommit(target.id, pickGeometry({ ...zone, ...before } as WarehouseZone), after);
            onZonePersist({ ...zone, ...after });
          }
        }
      } else {
        const loc = locations.find((l) => l.id === target.id);
        if (loc) {
          onLocationCommit(target.id, pickGeometry({ ...loc, ...before } as MapLocation), after);
        }
      }
    }

    dragSession.current = null;
    setDragPreview(null);
    setDragKind(null);
    panStart.current = null;
    onGuidesChange([]);
    setPathPreview(null);
    setRotationPreview(null);
    setCollisionBlocked(false);
  };

  const zonePreview = zoneDrawPreview(drawing, snapGrid);
  const corridorPreview = corridorPreviewPath(drawing, cursorWorld, snapGrid);
  const measurePreview = drawing.measurePoints.length === 1 ? cursorWorld : null;

  const viewportCursorClass =
    dragKind === 'pan' ? 'cursor-grabbing' : calibrating ? 'cursor-crosshair' : tool === 'pan' ? 'cursor-grab' : '';

  return {
    dragKind,
    dragPreview,
    cursorWorld,
    pathPreview,
    rotationPreview,
    collisionBlocked,
    bgPreview,
    displayFloor,
    getZoneRect,
    getSlotRect,
    finishCorridor,
    isLocked,
    handleFloorPointerDown,
    startBackgroundDrag,
    startPan,
    startElementDrag,
    startRotate,
    startCorridorVertexDrag,
    onPointerMove,
    endDrag,
    zonePreview,
    corridorPreview,
    measurePreview,
    viewportCursorClass,
  };
}
