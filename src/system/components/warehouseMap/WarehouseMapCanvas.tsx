import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { MapEditorDrawingState, MapEditorSettings, MapTool } from '@cms/types/mapEditor';
import type {
  MapLayerVisibility,
  MapLocation,
  MapSelection,
  MapSelectionItem,
  WarehouseFloor,
  WarehouseZone,
  FloorBackgroundMeta,
} from '@cms/types/warehouseMap';
import { selectionPrimary, selectionItems } from '@cms/types/warehouseMap';
import { ASSET_DRAG_MIME } from '@cms/types/warehouseAssets';
import { OCCUPANCY_COLORS, OCCUPANCY_DOT_COLORS } from '@cms/types/warehouseMap';
import { resolveSlotVisualKind, SLOT_VISUAL } from '@cms/utils/warehouseZoneVisuals';
import { isCorridorZone, isLabelZone, corridorPath, corridorWidth, getZoneMetadata, pathBounds, sortZonesByZIndex } from '@cms/utils/mapEditor';
import { WarehouseMapSvgDefs } from './WarehouseMapSvgDefs';
import { WarehouseMapZoneShape } from './WarehouseMapZoneShape';
import { WarehouseMapCanvasToolbar } from './WarehouseMapCanvasToolbar';
import { WarehouseMapLegend } from './WarehouseMapLegend';
import { MapEditorBackground, useBackgroundImageState } from './MapEditorBackground';
import { MapEditorCalibrationOverlay } from './MapEditorCalibrationOverlay';
import { MapEditorSelectionHandles } from './MapEditorSelectionHandles';
import { MapEditorAlignmentGuides } from './MapEditorAlignmentGuides';
import { MapEditorCorridorShape } from './MapEditorCorridorShape';
import { MapEditorLabelShape } from './MapEditorLabelShape';
import { MapEditorMeasureOverlay } from './MapEditorMeasureOverlay';
import { MapEditorMinimap } from './MapEditorMinimap';
import { MapEditorRackLodLayer } from './MapEditorRackLodLayer';
import { MapEditorCorridorVertexHandles } from './MapEditorCorridorVertexHandles';
import { MapEditorActivityOverlay } from './MapEditorActivityOverlay';
import { MapEditorCollisionFlash } from './MapEditorCollisionFlash';
import { useMapEditorViewport, useMapEditorWheel } from '@cms/hooks/useMapEditorViewport';
import {
  effectiveGrid,
  pathToSvgD,
} from './mapCanvasInteraction';
import {
  computeContentBounds,
  computeRackLodGroups,
  extractRackPrefix,
  formatRackDisplayLabel,
  hiddenSlotIdsForLod,
  isRectVisible,
  isSlotOccupied,
  RACK_SLOT_LABEL_ZOOM_THRESHOLD,
  screenToWorld,
  svgTransformRotate,
  viewBoxString,
  viewportToViewBox,
} from '@cms/utils/mapEditor';
import { MapEditorRulerFrame } from './MapEditorRulerFrame';
import { MapEditorFloatingControls } from './MapEditorFloatingControls';
import { MapEditorScaleIndicator } from './MapEditorScaleIndicator';
import { MapEditorLabelInput } from './MapEditorLabelInput';
import { WarehouseMapEmptyState } from './WarehouseMapEmptyState';
import { MAP_CANVAS, MAP_SELECTION, MAP_CORRIDOR } from './mapEditorTheme';
import type { MapViewportControls } from './WarehouseMapHeader';
import { useMapCanvasDrag } from './canvas/useMapCanvasDrag';
import type { Rect } from '@cms/utils/mapEditor';
import type { Point } from '@cms/utils/mapEditor';

interface WarehouseMapCanvasProps {
  floor: WarehouseFloor;
  zones: WarehouseZone[];
  locations: MapLocation[];
  editMode: boolean;
  tool: MapTool;
  editorSettings: MapEditorSettings;
  drawing: MapEditorDrawingState;
  onDrawingChange: (patch: Partial<MapEditorDrawingState>) => void;
  onGuidesChange: (guides: import('@cms/types/mapEditor').AlignmentGuide[]) => void;
  activeGuides: import('@cms/types/mapEditor').AlignmentGuide[];
  layers: MapLayerVisibility;
  selection: MapSelection;
  highlightId?: string | null;
  searchHighlight?: { kind: 'zone' | 'slot'; id: string } | null;
  flyTo?: { key?: number; x: number; y: number; width?: number; height?: number } | null;
  fitToViewKey?: string | number;
  canvasId?: string;
  metersPerUnit?: number | null;
  onSelect: (sel: MapSelection, additive?: boolean) => void;
  isSelected: (sel: MapSelection, kind: 'zone' | 'slot', id: string) => boolean;
  isElementLocked?: (kind: 'zone' | 'slot', id: string) => boolean;
  onLocationCommit: (id: string, before: Partial<MapLocation>, after: Partial<MapLocation>) => void;
  onZoneCommit: (id: string, before: Partial<WarehouseZone>, after: Partial<WarehouseZone>) => void;
  onZonePersist: (zone: WarehouseZone) => void;
  onCommitRotation: (item: MapSelectionItem, before: number | null | undefined, after: number) => void;
  onUpdateCorridorPath: (zoneId: string, path: Point[], width: number) => void;
  corridorVertexIndex: number | null;
  onCorridorVertexIndexChange: (index: number | null) => void;
  onCreateZone: (rect: Rect) => void;
  onCreateCorridor: (path: Point[], width: number) => void;
  onCreateLabel: (point: Point, text: string) => void;
  onDropLocation: (locationId: string, x: number, y: number) => void;
  onDropAsset?: (assetId: string, x: number, y: number) => void;
  onEditorSettingsChange: (patch: Partial<MapEditorSettings>) => void;
  onGridSizeChange?: (size: number) => void;
  selectedZone?: WarehouseZone | null;
  selectedSlot?: MapLocation | null;
  onDeleteSelection?: () => void;
  onUnplaceSlot?: () => void;
  onReuploadBackground?: () => void;
  onClearBackground?: () => void;
  onUpdateBackgroundMeta?: (patch: Partial<FloorBackgroundMeta>) => void;
  calibrating?: boolean;
  onCalibrationPoint?: (point: Point) => void;
  calibrationPoints?: Point[];
  onUploadPlanimetry?: () => void;
  onAddZone?: () => void;
  onOpenRackWizard?: () => void;
  onApplyTemplate?: () => void;
  showSnapBar?: boolean;
  onToggleLayer?: (key: keyof MapLayerVisibility) => void;
  onViewportControls?: (controls: MapViewportControls | null) => void;
}

function toRect(item: { x: number; y: number; width: number; height: number }): Rect {
  return { x: item.x, y: item.y, width: item.width, height: item.height };
}

export const WarehouseMapCanvas: React.FC<WarehouseMapCanvasProps> = ({
  floor,
  zones,
  locations,
  editMode,
  tool,
  editorSettings,
  drawing,
  onDrawingChange,
  onGuidesChange,
  activeGuides,
  layers,
  selection,
  highlightId,
  searchHighlight,
  flyTo,
  fitToViewKey,
  canvasId = 'warehouse-map-canvas',
  metersPerUnit,
  onSelect,
  isSelected,
  isElementLocked,
  onLocationCommit,
  onZoneCommit,
  onZonePersist,
  onCommitRotation,
  onUpdateCorridorPath,
  corridorVertexIndex,
  onCorridorVertexIndexChange,
  onCreateZone,
  onCreateCorridor,
  onCreateLabel,
  onDropLocation,
  onDropAsset,
  onEditorSettingsChange,
  onGridSizeChange,
  selectedZone,
  selectedSlot,
  onDeleteSelection,
  onUnplaceSlot,
  onReuploadBackground,
  onClearBackground,
  onUpdateBackgroundMeta,
  calibrating = false,
  onCalibrationPoint,
  calibrationPoints = [],
  onUploadPlanimetry,
  onAddZone,
  onOpenRackWizard,
  onApplyTemplate,
  showSnapBar = true,
  onToggleLayer,
  onViewportControls,
}) => {
  const gridSize = floor.gridSize || 20;
  const snapGrid = effectiveGrid(gridSize, editorSettings);

  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ w: 1200, h: 800 });
  const { viewport, setViewport, fitToBounds, flyTo: flyToViewport, handleWheel, zoomIn, zoomOut } = useMapEditorViewport({
    onViewportChange: () => {
      // viewport sync handled via effect below
    },
  });
  useMapEditorWheel(viewportRef, handleWheel);

  useEffect(() => {
    if (!onViewportControls) return;
    onViewportControls({
      zoom: viewport.zoom,
      zoomIn,
      zoomOut,
      fitToView: () => fitToBounds(computeContentBounds(floor, zones, locations), viewportSize.w, viewportSize.h),
    });
    return () => onViewportControls(null);
  }, [onViewportControls, viewport.zoom, zoomIn, zoomOut, fitToBounds, floor, zones, locations, viewportSize.w, viewportSize.h]);

  const drag = useMapCanvasDrag({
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
    calibrating,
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
  });

  const [pulseId, setPulseId] = useState<string | null>(null);
  const lastFitKey = useRef<string | number | undefined>(undefined);

  const { hasBackground, backgroundError } = useBackgroundImageState(floor);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setViewportSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (searchHighlight?.kind === 'slot') {
      setPulseId(searchHighlight.id);
      const t = setTimeout(() => setPulseId(null), 4000);
      return () => clearTimeout(t);
    }
    if (!highlightId) return;
    setPulseId(highlightId);
    const t = setTimeout(() => setPulseId(null), 4000);
    return () => clearTimeout(t);
  }, [highlightId, searchHighlight]);

  useEffect(() => {
    if (!flyTo || flyTo.x == null || flyTo.y == null) return;
    flyToViewport(
      { x: flyTo.x, y: flyTo.y, width: flyTo.width ?? 80, height: flyTo.height ?? 48 },
      viewportSize.w,
      viewportSize.h,
    );
  }, [flyTo?.key, flyTo, flyToViewport, viewportSize.w, viewportSize.h]);

  useEffect(() => {
    if (fitToViewKey === lastFitKey.current) return;
    lastFitKey.current = fitToViewKey;
    fitToBounds(computeContentBounds(floor, zones, locations), viewportSize.w, viewportSize.h);
  }, [fitToViewKey, floor, zones, locations, fitToBounds, viewportSize.w, viewportSize.h]);

  const showLabels = layers.labels && viewport.zoom >= RACK_SLOT_LABEL_ZOOM_THRESHOLD;
  const viewBox = viewportToViewBox(viewportSize.w, viewportSize.h, viewport);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const world = screenToWorld(e.clientX, e.clientY, rect, viewport);
    const assetId = e.dataTransfer.getData(ASSET_DRAG_MIME);
    if (assetId && onDropAsset) {
      onDropAsset(assetId, world.x, world.y);
      return;
    }
    const id = e.dataTransfer.getData('text/location-id');
    if (!id) return;
    onDropLocation(id, world.x, world.y);
  };

  const placedLocations = locations.filter((l) => l.x != null && l.y != null && l.width != null && l.height != null);
  const lodHidden = useMemo(() => hiddenSlotIdsForLod(placedLocations, viewport.zoom), [placedLocations, viewport.zoom]);
  const rackLodGroups = useMemo(() => computeRackLodGroups(placedLocations), [placedLocations]);
  const useLod = lodHidden.size > 0;
  const primary = selectionPrimary(selection);
  const hasMapContent = zones.length > 0 || placedLocations.length > 0;

  const visibleLocations = useMemo(() => {
    let list = placedLocations;
    if (useLod) list = list.filter((l) => !lodHidden.has(l.id));
    if (list.length <= 80) return list;
    return list.filter((loc) =>
      isRectVisible({ x: loc.x!, y: loc.y!, width: loc.width!, height: loc.height! }, viewBox),
    );
  }, [placedLocations, viewBox, useLod, lodHidden]);

  const selectedRect = useMemo(() => {
    if (primary?.kind === 'zone' && selectedZone && !isCorridorZone(selectedZone) && !isLabelZone(selectedZone)) {
      return drag.getZoneRect(selectedZone);
    }
    if (primary?.kind === 'slot' && selectedSlot?.x != null) return drag.getSlotRect(selectedSlot);
    return null;
  }, [primary, selectedZone, selectedSlot, drag]);

  const selectedRotation = drag.rotationPreview ?? (primary?.kind === 'slot' ? selectedSlot?.rotation : selectedZone?.rotation) ?? 0;

  const previewRotationFor = (kind: 'zone' | 'slot', id: string, base?: number | null) => {
    if (primary?.kind === kind && primary.id === id && drag.rotationPreview != null) return drag.rotationPreview;
    return base ?? 0;
  };

  const selectedLodPrefix = useMemo(() => {
    const slotIds = selectionItems(selection).filter((i) => i.kind === 'slot').map((i) => i.id);
    if (!slotIds.length) return null;
    const loc = placedLocations.find((l) => l.id === slotIds[0]);
    return loc ? extractRackPrefix(loc.code) : null;
  }, [selection, placedLocations]);

  const selectedCorridorZone = primary?.kind === 'zone' ? zones.find((z) => z.id === primary.id && isCorridorZone(z)) : null;
  const corridorEditPath =
    drag.pathPreview ??
    (selectedCorridorZone ? corridorPath(selectedCorridorZone) : null);

  const areaZones = useMemo(
    () => sortZonesByZIndex(zones).filter((z) => !isCorridorZone(z) && !isLabelZone(z)),
    [zones],
  );
  const corridorZones = useMemo(
    () => sortZonesByZIndex(zones).filter((z) => isCorridorZone(z)),
    [zones],
  );
  const labelZones = useMemo(
    () => sortZonesByZIndex(zones).filter((z) => isLabelZone(z)),
    [zones],
  );

  const labelScreenPos = useMemo(() => {
    if (!drawing.pendingLabelPoint) return null;
    const p = drawing.pendingLabelPoint;
    return { x: p.x * viewport.zoom + viewport.pan.x, y: p.y * viewport.zoom + viewport.pan.y };
  }, [drawing.pendingLabelPoint, viewport]);

  const zonePreview = drag.zonePreview;
  const corridorPreview = drag.corridorPreview;
  const measurePreview = drag.measurePreview;

  return (
    <div id={canvasId} className="absolute inset-0 bg-[#dfe2e8] overflow-hidden">
      <MapEditorRulerFrame
        viewport={viewport}
        viewportW={viewportSize.w}
        viewportH={viewportSize.h}
        metersPerUnit={metersPerUnit}
      >
        <div
          ref={viewportRef}
          className={`absolute inset-0 touch-none ${drag.viewportCursorClass}`}
          onPointerDown={drag.startPan}
          onPointerMove={drag.onPointerMove}
          onPointerUp={drag.endDrag}
          onPointerCancel={drag.endDrag}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <svg
            width={viewportSize.w}
            height={viewportSize.h}
            viewBox={viewBoxString(viewBox)}
            className="block select-none"
            style={{ background: MAP_CANVAS.floor }}
            shapeRendering="geometricPrecision"
            data-canvas-bg="true"
          >
          <WarehouseMapSvgDefs />
          <rect
            data-canvas-bg="true"
            x={viewBox.x - 200}
            y={viewBox.y - 200}
            width={viewBox.width + 400}
            height={viewBox.height + 400}
            fill={MAP_CANVAS.surround}
          />
          <rect
            x={0}
            y={0}
            width={floor.widthUnits}
            height={floor.heightUnits}
            fill={MAP_CANVAS.floor}
            data-canvas-bg="true"
            onPointerDown={drag.handleFloorPointerDown}
          />

          {layers.grid && (
            <>
              <defs>
                <pattern id="wm-grid" width={gridSize} height={gridSize} patternUnits="userSpaceOnUse">
                  <path
                    d={`M ${gridSize} 0 L 0 0 0 ${gridSize}`}
                    fill="none"
                    stroke={MAP_CANVAS.grid}
                    strokeWidth={0.4}
                    opacity={MAP_CANVAS.gridOpacity}
                  />
                </pattern>
                <pattern id="wm-grid-major" width={gridSize * MAP_CANVAS.gridMajorEvery} height={gridSize * MAP_CANVAS.gridMajorEvery} patternUnits="userSpaceOnUse">
                  <rect width={gridSize * MAP_CANVAS.gridMajorEvery} height={gridSize * MAP_CANVAS.gridMajorEvery} fill="url(#wm-grid)" />
                  <path
                    d={`M ${gridSize * MAP_CANVAS.gridMajorEvery} 0 L 0 0 0 ${gridSize * MAP_CANVAS.gridMajorEvery}`}
                    fill="none"
                    stroke={MAP_CANVAS.gridMajor}
                    strokeWidth={0.6}
                    opacity={0.45}
                  />
                </pattern>
              </defs>
              <rect width={floor.widthUnits} height={floor.heightUnits} fill="url(#wm-grid-major)" pointerEvents="none" />
            </>
          )}

          <rect x={0} y={0} width={floor.widthUnits} height={floor.heightUnits} fill="none" stroke={MAP_CANVAS.floorBorder} strokeWidth={1} pointerEvents="none" />

          {hasBackground && (
            <MapEditorBackground
              floor={drag.displayFloor}
              opacity={editorSettings.backgroundOpacity}
              locked={editorSettings.backgroundLocked}
              onBackgroundPointerDown={drag.startBackgroundDrag}
            />
          )}

          {calibrating && calibrationPoints.length > 0 && (
            <MapEditorCalibrationOverlay
              points={calibrationPoints}
              previewPoint={calibrationPoints.length === 1 ? measurePreview : null}
            />
          )}

          {layers.zones && corridorZones.map((zone) => (
            <MapEditorCorridorShape
              key={zone.id}
              zone={zone}
              selected={isSelected(selection, 'zone', zone.id)}
              editMode={editMode}
              pathOverride={drag.pathPreview && selectedCorridorZone?.id === zone.id ? drag.pathPreview : undefined}
              onPointerDown={(e) => drag.startElementDrag(e, { kind: 'zone', id: zone.id }, 'move', toRect(zone))}
            />
          ))}

          {layers.zones && areaZones.map((zone) => {
            const rect = drag.getZoneRect(zone);
            const selected = isSelected(selection, 'zone', zone.id);
            const locked = drag.isLocked('zone', zone.id);
            const zoneHighlighted =
              searchHighlight?.kind === 'zone' && searchHighlight.id === zone.id;
            return (
              <WarehouseMapZoneShape
                key={zone.id}
                zone={{ ...zone, ...rect, rotation: previewRotationFor('zone', zone.id, zone.rotation) }}
                selected={selected}
                highlighted={zoneHighlighted}
                showLabel={layers.labels && showLabels}
                editMode={editMode && !locked}
                onPointerDown={(e) => drag.startElementDrag(e, { kind: 'zone', id: zone.id }, 'move', rect)}
              />
            );
          })}

          {useLod && (
            <MapEditorRackLodLayer
              groups={rackLodGroups}
              showOccupancy={layers.occupancy}
              showActivity={layers.activity}
              showLabels={layers.labels && showLabels}
              selectedPrefix={selectedLodPrefix}
              onSelectGroup={(prefix) => {
                const group = rackLodGroups.find((g) => g.prefix === prefix);
                if (!group?.slotIds.length) return;
                if (group.slotIds.length === 1) {
                  onSelect({ kind: 'slot', id: group.slotIds[0] });
                  return;
                }
                onSelect({
                  kind: 'multi',
                  items: group.slotIds.map((id) => ({ kind: 'slot' as const, id })),
                });
              }}
            />
          )}

          {visibleLocations.map((loc) => {
            const rect = drag.getSlotRect(loc);
            const level = loc.occupancy?.level || 'empty';
            const slotKind = resolveSlotVisualKind(loc.code, loc.mapLabel);
            const base = SLOT_VISUAL[slotKind];
            let fill = layers.occupancy ? OCCUPANCY_COLORS[level] : base.fill;
            const selected = isSelected(selection, 'slot', loc.id);
            const locked = drag.isLocked('slot', loc.id);
            const highlighted =
              pulseId === loc.id
              || pulseId === loc.code
              || (searchHighlight?.kind === 'slot' && searchHighlight.id === loc.id);
            const labelText = formatRackDisplayLabel(loc.code, loc.mapLabel);
            const rot = previewRotationFor('slot', loc.id, loc.rotation);
            const transform = svgTransformRotate(rect, rot);
            const showSlotLabel = layers.labels && showLabels && rect.width >= 28 && rect.height >= 16;

            return (
              <g key={loc.id} filter="url(#wm-slot-shadow)" transform={transform}>
                <rect
                  x={rect.x}
                  y={rect.y}
                  width={rect.width}
                  height={rect.height}
                  fill={fill}
                  stroke={selected || highlighted ? MAP_SELECTION.stroke : locked ? '#a88448' : base.stroke}
                  strokeWidth={selected || highlighted ? MAP_SELECTION.strokeWidth : locked ? 1.5 : 0.75}
                  strokeDasharray={locked ? '4 2' : undefined}
                  rx={1}
                  filter={highlighted ? 'url(#wm-selection-glow)' : undefined}
                  onPointerDown={(e) => {
                    onSelect({ kind: 'slot', id: loc.id }, e.shiftKey);
                    if (editMode) drag.startElementDrag(e, { kind: 'slot', id: loc.id }, 'move', rect, undefined, e.shiftKey);
                  }}
                  style={{ cursor: editMode && tool === 'select' ? 'move' : 'pointer' }}
                />
                {showSlotLabel && (
                  <text
                    x={rect.x + rect.width / 2}
                    y={rect.y + rect.height / 2 + 3}
                    textAnchor="middle"
                    fill={layers.occupancy ? '#f8fafc' : base.label}
                    fontSize={Math.max(7, Math.min(10, rect.width / 7))}
                    fontWeight={600}
                    pointerEvents="none"
                  >
                    {labelText}
                  </text>
                )}
                {layers.occupancy && isSlotOccupied(loc) && !showSlotLabel && (
                  <circle
                    cx={rect.x + rect.width - 4}
                    cy={rect.y + 4}
                    r={2.5}
                    fill={OCCUPANCY_DOT_COLORS[loc.occupancy?.level || 'partial']}
                    stroke="#fff"
                    strokeWidth={0.75}
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

          {layers.activity && (
            <MapEditorActivityOverlay locations={visibleLocations} getSlotRect={drag.getSlotRect} />
          )}

          {layers.labels && showLabels && labelZones.map((zone) => (
            <MapEditorLabelShape
              key={zone.id}
              zone={zone}
              selected={isSelected(selection, 'zone', zone.id)}
              editMode={editMode}
              showLabel
              onPointerDown={(e) => drag.startElementDrag(e, { kind: 'zone', id: zone.id }, 'move', toRect(zone))}
            />
          ))}

          {zonePreview && (
            <rect x={zonePreview.x} y={zonePreview.y} width={zonePreview.width} height={zonePreview.height} fill="rgba(59, 111, 217, 0.1)" stroke={MAP_SELECTION.stroke} strokeWidth={1.5} strokeDasharray="5 4" pointerEvents="none" />
          )}

          {corridorPreview.length >= 1 && (
            <path d={pathToSvgD(corridorPreview)} fill="none" stroke={MAP_CORRIDOR.guide} strokeWidth={editorSettings.corridorWidth} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} pointerEvents="none" />
          )}

          {tool === 'measure' && (
            <MapEditorMeasureOverlay points={drawing.measurePoints} metersPerUnit={metersPerUnit} previewPoint={measurePreview} />
          )}

          <MapEditorAlignmentGuides guides={activeGuides} />

          <MapEditorCollisionFlash
            rect={drag.dragPreview?.rect ?? null}
            visible={drag.collisionBlocked}
          />

          {editMode && selectedCorridorZone && corridorEditPath && tool === 'select' && !drag.isLocked('zone', selectedCorridorZone.id) && (
            <MapEditorCorridorVertexHandles
              points={corridorEditPath}
              selectedIndex={corridorVertexIndex}
              onVertexSelect={onCorridorVertexIndexChange}
              onVertexPointerDown={(index, e) => drag.startCorridorVertexDrag(e, selectedCorridorZone, index)}
            />
          )}

          {editMode && selectedRect && primary && tool === 'select' && !drag.isLocked(primary.kind, primary.id) && (
            <MapEditorSelectionHandles
              rect={selectedRect}
              rotation={selectedRotation}
              onResizeStart={(handle, e) => {
                drag.startElementDrag(e, { kind: primary.kind, id: primary.id }, 'resize', selectedRect, handle);
              }}
              onRotateStart={(e) => {
                drag.startRotate(e, { kind: primary.kind, id: primary.id }, selectedRect, selectedRotation);
              }}
            />
          )}
        </svg>

        {editMode && showSnapBar && onToggleLayer && (
          <div data-map-export-hide>
            <MapEditorFloatingControls
              settings={editorSettings}
              layers={layers}
              gridSize={gridSize}
              onSettingsChange={onEditorSettingsChange}
              onToggleLayer={onToggleLayer}
              onGridSizeChange={onGridSizeChange}
            />
          </div>
        )}

        <div data-map-export-hide>
          <MapEditorMinimap
            floor={floor}
            locations={locations}
            viewport={viewport}
            viewportW={viewportSize.w}
            viewportH={viewportSize.h}
            onViewportChange={setViewport}
          />
        </div>

        <div data-map-export-hide>
          <MapEditorScaleIndicator viewport={viewport} metersPerUnit={metersPerUnit} />
        </div>

        <div data-map-export-hide>
          <WarehouseMapLegend showActivity={layers.activity} />
        </div>

        {editMode && drawing.pendingLabelPoint && labelScreenPos && (
          <MapEditorLabelInput
            worldPoint={drawing.pendingLabelPoint}
            screenPoint={labelScreenPos}
            onConfirm={(text) => {
              onCreateLabel(drawing.pendingLabelPoint!, text);
              onDrawingChange({ pendingLabelPoint: null });
            }}
            onCancel={() => onDrawingChange({ pendingLabelPoint: null })}
          />
        )}
      </div>
      </MapEditorRulerFrame>

      {tool === 'corridor' && editMode && drawing.corridorPoints.length >= 1 && (
        <div data-map-export-hide className="absolute top-12 left-1/2 -translate-x-1/2 rounded-lg bg-[#1a1f2b]/95 border border-[#2d3548] text-[#e8ebf2] text-xs px-3 py-2 shadow-lg z-10">
          Clicca per aggiungere punti · Doppio clic o <kbd className="px-1 bg-white/10 rounded">Enter</kbd> per terminare · <kbd className="px-1 bg-white/10 rounded">Esc</kbd> annulla
        </div>
      )}

      {!hasMapContent && !hasBackground && editMode && (
        <WarehouseMapEmptyState
          onUploadPlanimetry={onUploadPlanimetry}
          onAddZone={onAddZone}
          onOpenRackWizard={onOpenRackWizard}
          onApplyTemplate={onApplyTemplate}
        />
      )}

      <div data-map-export-hide>
      <WarehouseMapCanvasToolbar
        editMode={editMode}
        selection={selection}
        selectedZone={selectedZone}
        selectedSlot={selectedSlot}
        backgroundError={backgroundError}
        onDelete={() => onDeleteSelection?.()}
        onUnplace={onUnplaceSlot}
        onReuploadBackground={onReuploadBackground}
        onClearBackground={onClearBackground}
      />
      </div>
    </div>
  );
};
