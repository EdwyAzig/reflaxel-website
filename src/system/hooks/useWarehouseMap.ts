import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { api } from '@cms/services/api';
import { serverUtils } from '@cms/services/api';
import { getSocketClientOptions } from '@cms/utils/backendUrl';
import { applyGeometryPatches, zoneToSnapshot, locationPlacementSnapshot, buildRackBatchSnapshot, mergeRackCompoundSnapshots } from '@cms/hooks/mapHistory/types';
import { useMapCommandHistory } from '@cms/hooks/useMapCommandHistory';
import { pickGeometry } from '@cms/hooks/warehouseMap/mapGeometryHelpers';
import { useMapUndoRedo } from '@cms/hooks/warehouseMap/useMapUndoRedo';
import type {
  MapLayerVisibility,
  MapLocation,
  MapSelection,
  RackGeneratePayload,
  WarehouseFloor,
  WarehouseMapPayload,
  WarehouseZone,
} from '@cms/types/warehouseMap';
import { DEFAULT_LAYERS } from '@cms/types/warehouseMap';
import { clampSlotToFloor, floorDimensionsFromImage, readImageDimensions } from '@cms/utils/warehouseMapView';
import {
  createFillBackgroundMeta,
  fitFloorLayoutToBackground,
  floorDimensionsFromImageAspect,
} from '@cms/utils/mapEditor';
import type { FloorBackgroundMeta } from '@cms/types/warehouseMap';
import { snapValue, pathBounds, buildDuplicatePatches, buildArrayPayload, alignRects, alignToFloor, distributeRects, applyDelta, zoneGeometryAfterDelta, buildZoneMetadata, corridorPath, corridorWidth, getZoneMetadata, hasCollisionForNew, isCorridorZone, isLabelZone, isSlotOccupied, snapAngle, nextZoneZIndex, type Point, type Rect } from '@cms/utils/mapEditor';
import type { GeometryPatch } from '@cms/hooks/useMapCommandHistory';
import type { AlignMode, DistributeMode, RackArrayOptions, RackDuplicateOptions, RackGroupInfo } from '@cms/types/mapEditor';
import type { GeometryClipboardPayload } from '@cms/hooks/useMapGeometryClipboard';
import type { MapSelectionItem } from '@cms/types/warehouseMap';
import { selectionItems as getSelectionItems } from '@cms/types/warehouseMap';
import { metersToUnits } from '@cms/utils/warehouseMapScale';
import { zoneDisplayName } from '@cms/utils/warehouseZoneVisuals';
import {
  ALDEM_SHOWROOM_FLOOR,
  ALDEM_SHOWROOM_RACKS,
  ALDEM_SHOWROOM_ZONES,
  layoutZonePayload,
} from '@cms/data/aldemShowroomLayoutTemplate';
import { tagZoneName } from '@cms/utils/warehouseZoneVisuals';
import { getAssetById } from '@cms/data/warehouseAssetLibrary';
import type { WarehouseMapAsset } from '@cms/types/warehouseAssets';

function snap(value: number, grid: number) {
  return snapValue(value, grid);
}

export function useWarehouseMap(options: { editMode: boolean; highlightId?: string | null }) {
  const { editMode } = options;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapData, setMapData] = useState<WarehouseMapPayload | null>(null);
  const [activeFloorId, setActiveFloorId] = useState<string | null>(null);
  const [selection, setSelection] = useState<MapSelection>(null);
  const [layers, setLayers] = useState<MapLayerVisibility>({ ...DEFAULT_LAYERS });
  const [pendingUpdates, setPendingUpdates] = useState<Map<string, Partial<MapLocation>>>(new Map());
  const [autosaving, setAutosaving] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    pushGeometry,
    pushZoneLifecycle,
    pushLocationLifecycle,
    pushRackBatch,
    pushRackArrayCompound,
    popUndo,
    popRedo,
    makeGeometryPatch,
    canUndo,
    canRedo,
    reset: resetHistory,
  } = useMapCommandHistory();

  const activeFloor = mapData?.floors.find((f) => f.id === activeFloorId) ?? mapData?.floors[0] ?? null;
  const activeFloorStats = mapData?.floorStats.find((s) => s.floorId === activeFloorId);

  const loadMap = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await api.getWarehouseMap();
      setMapData(data);
      setActiveFloorId((prev) => {
        if (prev && data.floors.some((f) => f.id === prev)) return prev;
        return data.floors[0]?.id ?? null;
      });
      if (!silent) resetHistory();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Errore caricamento mappa');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [resetHistory]);

  useEffect(() => {
    loadMap();
  }, [loadMap]);

  useEffect(() => {
    const token = api.getAuthToken();
    const apiBase = serverUtils.getServerUrl();
    const { url: socketUrl, transports, upgrade, secure, rejectUnauthorized } = getSocketClientOptions(apiBase);
    const socket = io(socketUrl, {
      auth: { token: token || '' },
      transports,
      upgrade,
      secure,
      rejectUnauthorized,
    });
    socketRef.current = socket;
    socket.emit('warehouse:map:join');

    const scheduleRefresh = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => loadMap(true), 400);
    };

    socket.on('warehouse:pallet-moved', scheduleRefresh);
    socket.on('warehouse:map-updated', scheduleRefresh);

    return () => {
      socket.emit('warehouse:map:leave');
      socket.disconnect();
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [loadMap]);

  const floorLocations = (mapData?.locations ?? []).filter((l) => l.floorId === activeFloorId);
  const floorZones = (mapData?.zones ?? []).filter((z) => z.floorId === activeFloorId);
  const unplaced = (mapData?.unplacedLocations ?? []).filter(
    (l) => !l.floorId || l.floorId === activeFloorId,
  );

  const savePendingUpdates = useCallback(async () => {
    if (pendingUpdates.size === 0) return;
    const updates = [...pendingUpdates.entries()].map(([id, patch]) => ({ id, ...patch }));
    setAutosaving(true);
    try {
      await api.bulkLocationGeometry(updates);
      setPendingUpdates(new Map());
      await loadMap(true);
    } finally {
      setAutosaving(false);
    }
  }, [pendingUpdates, loadMap]);

  useEffect(() => {
    if (!editMode || pendingUpdates.size === 0) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      savePendingUpdates();
    }, 2000);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [pendingUpdates, editMode, savePendingUpdates]);

  const applyLocationPatchLocal = useCallback((id: string, patch: Partial<MapLocation>) => {
    setMapData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        locations: prev.locations.map((loc) => (loc.id === id ? { ...loc, ...patch } : loc)),
      };
    });
  }, []);

  const applyZonePatchLocal = useCallback((id: string, patch: Partial<WarehouseZone>) => {
    setMapData((prev) => {
      if (!prev) return prev;
      return { ...prev, zones: prev.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) };
    });
  }, []);

  /** Commit geometry after pointer-up — records command history and queues autosave. */
  const commitLocationGeometry = useCallback(
    (id: string, before: Partial<MapLocation>, after: Partial<MapLocation>) => {
      const patch = makeGeometryPatch('location', id, before, after);
      if (patch) pushGeometry([patch]);
      applyLocationPatchLocal(id, after);
      setPendingUpdates((prev) => {
        const next = new Map(prev);
        next.set(id, { ...(next.get(id) || {}), ...after });
        return next;
      });
    },
    [makeGeometryPatch, pushGeometry, applyLocationPatchLocal],
  );

  const commitZoneGeometry = useCallback(
    (id: string, before: Partial<WarehouseZone>, after: Partial<WarehouseZone>) => {
      const patch = makeGeometryPatch('zone', id, before, after);
      if (patch) pushGeometry([patch]);
      applyZonePatchLocal(id, after);
    },
    [makeGeometryPatch, pushGeometry, applyZonePatchLocal],
  );

  /** @deprecated Use commitLocationGeometry — kept for drop placement */
  const queueLocationUpdate = useCallback((id: string, patch: Partial<MapLocation>) => {
    const loc = mapData?.locations.find((l) => l.id === id);
    const before = loc ? pickGeometry(loc) : {};
    commitLocationGeometry(id, before, { ...before, ...patch });
  }, [mapData?.locations, commitLocationGeometry]);

  const updateZoneLocal = useCallback((id: string, patch: Partial<WarehouseZone>) => {
    applyZonePatchLocal(id, patch);
  }, [applyZonePatchLocal]);

  const persistZone = useCallback(async (zone: WarehouseZone) => {
    await api.updateWarehouseZone(zone.id, zone);
    await loadMap(true);
  }, [loadMap]);

  const createZone = useCallback(async () => {
    if (!activeFloorId) return;
      const zone = await api.createWarehouseZone({
        floorId: activeFloorId,
        name: 'Nuova zona',
        zoneType: 'RACK',
        x: 100,
        y: 100,
        width: 240,
        height: 120,
        color: '#6366f1',
        rotation: null,
      });
      pushZoneLifecycle({ forward: 'add', snapshot: zoneToSnapshot(zone), liveZoneId: zone.id });
      await loadMap(true);
    setSelection({ kind: 'zone', id: zone.id });
  }, [activeFloorId, loadMap, pushZoneLifecycle]);

  const deleteZone = useCallback(async (id: string) => {
    const zone = mapData?.zones.find((z) => z.id === id);
    if (!zone) return;
    pushZoneLifecycle({
      forward: 'remove',
      snapshot: zoneToSnapshot(zone),
      liveZoneId: null,
    });
    await api.deleteWarehouseZone(id);
    setSelection(null);
    await loadMap(true);
  }, [mapData?.zones, pushZoneLifecycle, loadMap]);

  const unplaceSlot = useCallback(async (id: string) => {
    const loc = mapData?.locations.find((l) => l.id === id);
    if (loc) {
      const before: Partial<MapLocation> = {
        floorId: loc.floorId,
        zoneId: loc.zoneId,
        x: loc.x,
        y: loc.y,
        width: loc.width,
        height: loc.height,
        rotation: loc.rotation,
      };
      const after: Partial<MapLocation> = {
        floorId: null,
        zoneId: null,
        x: null,
        y: null,
        width: null,
        height: null,
        rotation: loc.rotation ?? null,
      };
      const patch = makeGeometryPatch('location', id, before, after);
      if (patch) pushGeometry([patch]);
    }
    await api.patchLocationGeometry(id, {
      floorId: null,
      zoneId: null,
      x: null,
      y: null,
      width: null,
      height: null,
    });
    setSelection(null);
    await loadMap(true);
  }, [mapData?.locations, makeGeometryPatch, pushGeometry, loadMap]);

  const deleteSlot = useCallback(async (id: string) => {
    const loc = mapData?.locations.find((l) => l.id === id);
    if (!loc) return;
    if (isSlotOccupied(loc)) {
      throw new Error('Slot occupato: rimuovilo dalla mappa o svuota i bancali prima di eliminarlo.');
    }
    pushLocationLifecycle({
      forward: 'remove',
      snapshot: { ...loc },
      liveLocationId: null,
    });
    await api.deleteLocation(id);
    setSelection(null);
    await loadMap(true);
  }, [mapData?.locations, pushLocationLifecycle, loadMap]);

  const deleteSelection = useCallback(async () => {
    if (!selection) return;
    const items = getSelectionItems(selection);
    for (const item of items) {
      if (item.kind === 'zone') {
        await deleteZone(item.id);
      } else {
        const loc = mapData?.locations.find((l) => l.id === item.id);
        if (isSlotOccupied(loc)) {
          await unplaceSlot(item.id);
        } else {
          await deleteSlot(item.id);
        }
      }
    }
    setSelection(null);
  }, [selection, deleteZone, deleteSlot, unplaceSlot, mapData?.locations]);

  const clearCurrentFloor = useCallback(async () => {
    if (!activeFloorId) return;
    const zones = (mapData?.zones ?? []).filter((z) => z.floorId === activeFloorId);
    const placed = (mapData?.locations ?? []).filter(
      (l) => l.floorId === activeFloorId && l.x != null && l.y != null,
    );
    for (const z of zones) {
      await api.deleteWarehouseZone(z.id);
    }
    for (const loc of placed) {
      if (isSlotOccupied(loc)) {
        await api.patchLocationGeometry(loc.id, {
          floorId: null,
          x: null,
          y: null,
          width: null,
          height: null,
        });
      } else {
        await api.deleteLocation(loc.id);
      }
    }
    setSelection(null);
    await loadMap(true);
  }, [activeFloorId, mapData?.zones, mapData?.locations, loadMap]);

  const placeLocationOnFloor = useCallback(
    (locationId: string, x: number, y: number) => {
      if (!activeFloor) return;
      const grid = activeFloor.gridSize || 20;
      const width = 80;
      const height = 48;
      const snapped = clampSlotToFloor(
        snap(x, grid),
        snap(y, grid),
        width,
        height,
        activeFloor.widthUnits,
        activeFloor.heightUnits,
      );
      const rect = { x: snapped.x, y: snapped.y, width, height };
      const floorLocs = (mapData?.locations ?? []).filter((l) => l.floorId === activeFloor.id);
      const floorZones = (mapData?.zones ?? []).filter((z) => z.floorId === activeFloor.id);
      if (hasCollisionForNew(rect, floorZones, floorLocs)) return;
      queueLocationUpdate(locationId, {
        floorId: activeFloor.id,
        x: snapped.x,
        y: snapped.y,
        width,
        height,
      });
    },
    [activeFloor, mapData?.locations, mapData?.zones, queueLocationUpdate],
  );

  const uploadBackground = useCallback(
    async (file: File) => {
      if (!activeFloorId) return;
      try {
        const dims = await readImageDimensions(file);
        const { widthUnits, heightUnits } = floorDimensionsFromImageAspect(dims.width, dims.height);
        const backgroundMeta = createFillBackgroundMeta(dims.width, dims.height, widthUnits, heightUnits);
        await api.uploadWarehouseFloorBackground(activeFloorId, file);
        await api.updateWarehouseFloor(activeFloorId, { widthUnits, heightUnits, backgroundMeta });
      } catch {
        await api.uploadWarehouseFloorBackground(activeFloorId, file);
      }
      await loadMap(true);
    },
    [activeFloorId, loadMap],
  );

  const fitFloorToBackground = useCallback(async () => {
    if (!activeFloorId || !activeFloor?.backgroundMeta) return false;
    const layout = fitFloorLayoutToBackground(activeFloor.backgroundMeta);
    await api.updateWarehouseFloor(activeFloorId, layout);
    await loadMap(true);
    return true;
  }, [activeFloorId, activeFloor?.backgroundMeta, loadMap]);

  const updateBackgroundMeta = useCallback(
    async (patch: Partial<FloorBackgroundMeta>) => {
      if (!activeFloorId || !activeFloor) return;
      const base =
        activeFloor.backgroundMeta ??
        createFillBackgroundMeta(
          activeFloor.widthUnits,
          activeFloor.heightUnits,
          activeFloor.widthUnits,
          activeFloor.heightUnits,
        );
      const backgroundMeta = { ...base, ...patch };
      await api.updateWarehouseFloor(activeFloorId, { backgroundMeta });
      setMapData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          floors: prev.floors.map((f) => (f.id === activeFloorId ? { ...f, backgroundMeta } : f)),
        };
      });
    },
    [activeFloorId, activeFloor],
  );

  const addFloor = useCallback(async () => {
    const count = mapData?.floors.length ?? 0;
    await api.createWarehouseFloor({ name: `Piano ${count + 1}`, sortOrder: count, widthUnits: 1200, heightUnits: 800, isDraft: true });
    await loadMap(true);
  }, [mapData?.floors.length, loadMap]);

  const generateRack = useCallback(async (payload: RackGeneratePayload, opts?: { skipReload?: boolean; skipHistory?: boolean }) => {
    const beforeLocations = mapData?.locations ?? [];
    const result = await api.generateWarehouseRack(payload);
    const locations = result.locations ?? [];
    const batch = buildRackBatchSnapshot(beforeLocations, payload, locations);

    if (batch && !opts?.skipHistory) {
      pushRackBatch(batch);
    }
    if (!opts?.skipReload) await loadMap(true);
    return result;
  }, [mapData?.locations, pushRackBatch, loadMap]);

  const updateFloorScale = useCallback(async (metersPerUnit: number | null) => {
    if (!activeFloorId) return;
    await api.updateWarehouseFloor(activeFloorId, { metersPerUnit });
    await loadMap(true);
  }, [activeFloorId, loadMap]);

  const clearFloorBackground = useCallback(async () => {
    if (!activeFloorId) return;
    await api.updateWarehouseFloor(activeFloorId, { backgroundUrl: null, backgroundMeta: null });
    await loadMap(true);
  }, [activeFloorId, loadMap]);

  const placeAssetAt = useCallback(
    async (asset: WarehouseMapAsset, x: number, y: number) => {
      if (!activeFloor || !activeFloorId) return;
      const grid = activeFloor.gridSize || 20;
      const mpu = activeFloor.metersPerUnit;
      const width = metersToUnits(asset.widthM, mpu);
      const height = metersToUnits(asset.depthM, mpu);
      const snapped = clampSlotToFloor(
        snap(x, grid),
        snap(y, grid),
        width,
        height,
        activeFloor.widthUnits,
        activeFloor.heightUnits,
      );

      if (asset.kind === 'zone') {
        const zoneName = asset.visualStyle
          ? tagZoneName(asset.visualStyle, asset.name)
          : asset.name;
        const zoneRect = { x: snapped.x, y: snapped.y, width, height };
        const floorLocs = (mapData?.locations ?? []).filter((l) => l.floorId === activeFloorId);
        const floorZones = (mapData?.zones ?? []).filter((z) => z.floorId === activeFloorId);
        if (hasCollisionForNew(zoneRect, floorZones, floorLocs)) return;
        const zone = await api.createWarehouseZone({
          floorId: activeFloorId,
          name: zoneName,
          zoneType: asset.zoneType ?? 'OTHER',
          x: snapped.x,
          y: snapped.y,
          width,
          height,
          color: asset.color ?? '#6366f1',
          rotation: null,
          metadata: buildZoneMetadata({
            zoneType: asset.zoneType ?? 'OTHER',
            visualStyle: asset.visualStyle ?? null,
            kind: asset.mapKind,
          }),
        });
        pushZoneLifecycle({ forward: 'add', snapshot: zoneToSnapshot(zone), liveZoneId: zone.id });
        await loadMap(true);
        setSelection({ kind: 'zone', id: zone.id });
        return;
      }

      if (asset.kind === 'rack' && asset.rack) {
        const rack = asset.rack;
        const slotW = metersToUnits(rack.bayWidthM, mpu);
        const slotH = metersToUnits(rack.bayDepthM, mpu);
        const gap = metersToUnits(rack.gapM ?? 0.05, mpu);
        const rackRect = {
          x: snapped.x,
          y: snapped.y,
          width: rack.cols * slotW + Math.max(0, rack.cols - 1) * gap,
          height: rack.rows * slotH + Math.max(0, rack.rows - 1) * gap,
        };
        const floorLocs = (mapData?.locations ?? []).filter((l) => l.floorId === activeFloorId);
        const floorZones = (mapData?.zones ?? []).filter((z) => z.floorId === activeFloorId);
        if (hasCollisionForNew(rackRect, floorZones, floorLocs)) return;
        await generateRack({
          floorId: activeFloorId,
          prefix: rack.prefix,
          rows: rack.rows,
          cols: rack.cols,
          levels: rack.levels,
          binsPerLevel: rack.binsPerLevel,
          startX: snapped.x,
          startY: snapped.y,
          slotWidth: slotW,
          slotHeight: slotH,
          gap,
        });
        return;
      }
    },
    [activeFloor, activeFloorId, mapData?.locations, mapData?.zones, loadMap, pushZoneLifecycle, generateRack],
  );

  const placeAssetById = useCallback(
    async (assetId: string, x: number, y: number) => {
      const asset = getAssetById(assetId);
      if (!asset) return;
      await placeAssetAt(asset, x, y);
    },
    [placeAssetAt],
  );

  const placeAssetAtCenter = useCallback(
    async (asset: WarehouseMapAsset) => {
      if (!activeFloor) return;
      const cx = activeFloor.widthUnits / 2 - metersToUnits(asset.widthM, activeFloor.metersPerUnit) / 2;
      const cy = activeFloor.heightUnits / 2 - metersToUnits(asset.depthM, activeFloor.metersPerUnit) / 2;
      await placeAssetAt(asset, cx, cy);
    },
    [activeFloor, placeAssetAt],
  );

  const applyShowroomTemplate = useCallback(async () => {
    if (!activeFloorId) return;
    const zonesOnFloor = (mapData?.zones ?? []).filter((z) => z.floorId === activeFloorId);
    const placedOnFloor = (mapData?.locations ?? []).filter(
      (l) => l.floorId === activeFloorId && l.x != null && l.y != null,
    );
    if (zonesOnFloor.length > 0 || placedOnFloor.length > 0) {
      const ok = window.confirm(
        'Il piano contiene già zone o slot posizionati.\n\nIl template Aldem verrà AGGIUNTO al contenuto esistente (non sostituisce).\n\nContinuare?',
      );
      if (!ok) return;
    }
    await api.updateWarehouseFloor(activeFloorId, {
      widthUnits: ALDEM_SHOWROOM_FLOOR.widthUnits,
      heightUnits: ALDEM_SHOWROOM_FLOOR.heightUnits,
    });
    for (const spec of ALDEM_SHOWROOM_ZONES) {
      await api.createWarehouseZone(layoutZonePayload(activeFloorId, spec));
    }
    for (const rack of ALDEM_SHOWROOM_RACKS) {
      await api.generateWarehouseRack({
        floorId: activeFloorId,
        prefix: rack.prefix,
        rows: rack.rows,
        cols: rack.cols,
        levels: rack.levels,
        binsPerLevel: 1,
        startX: rack.startX,
        startY: rack.startY,
        slotWidth: rack.slotWidth,
        slotHeight: rack.slotHeight,
        gap: rack.gap,
      });
    }
    await loadMap(true);
  }, [activeFloorId, mapData?.zones, mapData?.locations, loadMap]);

  const publishFloor = useCallback(async () => {
    if (!activeFloorId) return;
    await api.publishWarehouseFloor(activeFloorId);
    await loadMap(true);
  }, [activeFloorId, loadMap]);

  const syncPendingForUndo = useCallback((patches: import('@cms/hooks/useMapCommandHistory').GeometryPatch[]) => {
    setPendingUpdates((prev) => {
      const next = new Map(prev);
      for (const patch of patches) {
        if (patch.kind !== 'location') continue;
        next.set(patch.id, { ...(next.get(patch.id) || {}), ...patch.before });
      }
      return next;
    });
  }, []);

  const syncPendingForRedo = useCallback((patches: import('@cms/hooks/useMapCommandHistory').GeometryPatch[]) => {
    setPendingUpdates((prev) => {
      const next = new Map(prev);
      for (const patch of patches) {
        if (patch.kind !== 'location') continue;
        next.set(patch.id, { ...(next.get(patch.id) || {}), ...patch.after });
      }
      return next;
    });
  }, []);

  const { handleUndo, handleRedo } = useMapUndoRedo({
    mapData,
    popUndo,
    popRedo,
    setMapData,
    setSelection,
    loadMap,
    syncPendingForUndo,
    syncPendingForRedo,
  });

  const toggleLayer = useCallback((key: keyof MapLayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const createDrawnZone = useCallback(
    async (
      rect: Rect,
      name = 'Nuova area',
      zoneType: WarehouseZone['zoneType'] = 'OTHER',
      extra?: { metadata?: Record<string, unknown>; rotation?: number | null },
    ) => {
      if (!activeFloorId) return;
      const floorLocs = (mapData?.locations ?? []).filter((l) => l.floorId === activeFloorId);
      const floorZones = (mapData?.zones ?? []).filter((z) => z.floorId === activeFloorId);
      if (hasCollisionForNew(rect, floorZones, floorLocs)) return null;
      const metadata = (extra?.metadata ?? buildZoneMetadata({ zoneType })) as Record<string, unknown>;
      const zone = await api.createWarehouseZone({
        floorId: activeFloorId,
        name,
        zoneType,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        color: '#6366f1',
        rotation: extra?.rotation ?? null,
        metadata,
      });
      pushZoneLifecycle({ forward: 'add', snapshot: zoneToSnapshot(zone), liveZoneId: zone.id });
      await loadMap(true);
      setSelection({ kind: 'zone', id: zone.id });
      return zone;
    },
    [activeFloorId, mapData?.locations, mapData?.zones, loadMap, pushZoneLifecycle],
  );

  const createCorridorZone = useCallback(
    async (path: Point[], corridorWidth: number, name = 'Corsia') => {
      if (!activeFloorId || path.length < 2) return;
      const bounds = pathBounds(path, corridorWidth);
      const metadata = { kind: 'corridor', path, corridorWidth } as Record<string, unknown>;
      const zone = await api.createWarehouseZone({
        floorId: activeFloorId,
        name,
        zoneType: 'AISLE',
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        color: '#9ca3af',
        rotation: null,
        metadata,
      });
      pushZoneLifecycle({ forward: 'add', snapshot: zoneToSnapshot(zone), liveZoneId: zone.id });
      await loadMap(true);
      setSelection({ kind: 'zone', id: zone.id });
      return zone;
    },
    [activeFloorId, loadMap, pushZoneLifecycle],
  );

  const createMapLabel = useCallback(
    async (point: Point, text: string) => {
      if (!activeFloorId || !text.trim()) return;
      const metadata = { kind: 'label', mapLabel: text.trim(), fontSize: 14 } as Record<string, unknown>;
      const zone = await api.createWarehouseZone({
        floorId: activeFloorId,
        name: text.trim(),
        zoneType: 'OTHER',
        x: point.x,
        y: point.y,
        width: 1,
        height: 1,
        color: 'transparent',
        rotation: null,
        metadata,
      });
      pushZoneLifecycle({ forward: 'add', snapshot: zoneToSnapshot(zone), liveZoneId: zone.id });
      await loadMap(true);
      setSelection({ kind: 'zone', id: zone.id });
      return zone;
    },
    [activeFloorId, loadMap, pushZoneLifecycle],
  );

  const duplicateZone = useCallback(
    async (zoneId: string, offset: { x: number; y: number } = { x: 24, y: 24 }) => {
      const zone = mapData?.zones.find((z) => z.id === zoneId);
      if (!zone || !activeFloorId) return;
      if (isCorridorZone(zone)) {
        const path = corridorPath(zone).map((p) => ({ x: p.x + offset.x, y: p.y + offset.y }));
        await createCorridorZone(path, corridorWidth(zone), `${zone.name} (copia)`);
        return;
      }
      if (isLabelZone(zone)) {
        const meta = getZoneMetadata(zone);
        await createMapLabel({ x: zone.x + offset.x, y: zone.y + offset.y }, meta.mapLabel ?? zone.name);
        return;
      }
      await createDrawnZone(
        { x: zone.x + offset.x, y: zone.y + offset.y, width: zone.width, height: zone.height },
        `${zoneDisplayName(zone.name)} (copia)`,
        zone.zoneType,
        {
          metadata: (zone.metadata ?? buildZoneMetadata({ zoneType: zone.zoneType })) as Record<string, unknown>,
          rotation: zone.rotation,
        },
      );
    },
    [mapData?.zones, activeFloorId, createCorridorZone, createMapLabel, createDrawnZone],
  );

  const batchCommitGeometry = useCallback(
    (
      locPatches: Array<{ id: string; before: Partial<MapLocation>; after: Partial<MapLocation> }>,
      zonePatches: Array<{ id: string; before: Partial<WarehouseZone>; after: Partial<WarehouseZone> }> = [],
      options?: { persistZones?: boolean },
    ) => {
      const geometryPatches = [
        ...locPatches.map((p) => makeGeometryPatch('location', p.id, p.before, p.after)),
        ...zonePatches.map((p) => makeGeometryPatch('zone', p.id, p.before, p.after)),
      ].filter((p): p is GeometryPatch => p != null);
      if (geometryPatches.length) pushGeometry(geometryPatches);
      for (const p of locPatches) {
        applyLocationPatchLocal(p.id, p.after);
        setPendingUpdates((prev) => {
          const next = new Map(prev);
          next.set(p.id, { ...(next.get(p.id) || {}), ...p.after });
          return next;
        });
      }
      for (const p of zonePatches) {
        applyZonePatchLocal(p.id, p.after);
      }
      if (options?.persistZones && zonePatches.length) {
        void Promise.all(
          zonePatches.map(async (u) => {
            const zone = mapData?.zones.find((z) => z.id === u.id);
            if (zone) await persistZone({ ...zone, ...u.after } as WarehouseZone);
          }),
        );
      }
    },
    [makeGeometryPatch, pushGeometry, applyLocationPatchLocal, applyZonePatchLocal, mapData?.zones, persistZone],
  );

  const batchCommitLocations = useCallback(
    (patches: Array<{ id: string; before: Partial<MapLocation>; after: Partial<MapLocation> }>) => {
      batchCommitGeometry(patches, []);
    },
    [batchCommitGeometry],
  );

  const duplicateRackGroup = useCallback(
    async (group: RackGroupInfo, options: RackDuplicateOptions) => {
      if (!mapData) return;
      const patches = buildDuplicatePatches(mapData.locations, group, options);
      if (patches.length === 0) return;
      batchCommitLocations(patches);
    },
    [mapData, batchCommitLocations],
  );

  const arrayRackGroup = useCallback(
    async (
      group: RackGroupInfo,
      base: {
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
    ) => {
      if (!activeFloorId) return;
      const payloads = buildArrayPayload(
        { floorId: activeFloorId, prefix: group.prefix, ...base },
        options,
      );
      let compound: Omit<import('@cms/hooks/mapHistory/types').RackArrayCompoundCommand, 'type'> = {
        payloads: [],
        newLocationIds: [],
        updatedPlacements: [],
      };
      let workingLocations = [...(mapData?.locations ?? [])];

      for (const payload of payloads) {
        const result = await api.generateWarehouseRack(payload);
        const resultLocs = result.locations ?? [];
        const batch = buildRackBatchSnapshot(workingLocations, payload, resultLocs);
        if (batch) {
          compound = mergeRackCompoundSnapshots(compound, batch);
        }
        const byId = new Map(resultLocs.map((l) => [l.id, l]));
        workingLocations = workingLocations.map((l) => byId.get(l.id) ?? l);
        for (const l of resultLocs) {
          if (!workingLocations.some((w) => w.id === l.id)) workingLocations.push(l);
        }
      }

      if (compound.payloads.length > 0) {
        pushRackArrayCompound(compound);
      }
      await loadMap(true);
    },
    [activeFloorId, mapData?.locations, pushRackArrayCompound, loadMap],
  );

  const updateFloorGridSize = useCallback(
    async (gridSize: number) => {
      if (!activeFloorId) return;
      await api.updateWarehouseFloor(activeFloorId, { gridSize });
      await loadMap(true);
    },
    [activeFloorId, loadMap],
  );

  const updateZoneMeta = useCallback(
    async (id: string, metadata: Record<string, unknown>) => {
      await api.updateWarehouseZone(id, { metadata });
      await loadMap(true);
    },
    [loadMap],
  );

  const reorderZone = useCallback(
    async (zoneId: string, direction: 'front' | 'back') => {
      const zone = mapData?.zones.find((z) => z.id === zoneId);
      if (!zone || !activeFloorId) return;
      const floorZones = (mapData?.zones ?? []).filter((z) => z.floorId === activeFloorId);
      const meta = getZoneMetadata(zone);
      const before = { metadata: zone.metadata };
      const newZ =
        direction === 'front'
          ? nextZoneZIndex(floorZones)
          : Math.min(0, ...floorZones.map((z) => getZoneMetadata(z).zIndex ?? 0)) - 1;
      const metadata = { ...(zone.metadata as Record<string, unknown> ?? {}), ...meta, zIndex: newZ };
      commitZoneGeometry(zoneId, before, { metadata });
      await persistZone({ ...zone, metadata });
    },
    [mapData?.zones, activeFloorId, commitZoneGeometry, persistZone],
  );

  const updateZoneDimensions = useCallback(
    async (zoneId: string, width: number, height: number) => {
      const zone = mapData?.zones.find((z) => z.id === zoneId);
      if (!zone) return;
      const w = Math.max(16, Math.round(width));
      const h = Math.max(16, Math.round(height));
      const before = pickGeometry(zone);
      commitZoneGeometry(zoneId, before, { width: w, height: h });
      await persistZone({ ...zone, width: w, height: h });
    },
    [mapData?.zones, commitZoneGeometry, persistZone],
  );

  const updateSlotDimensions = useCallback(
    (slotId: string, width: number, height: number) => {
      const loc = mapData?.locations.find((l) => l.id === slotId);
      if (!loc || loc.x == null) return;
      const w = Math.max(8, Math.round(width));
      const h = Math.max(8, Math.round(height));
      const before = pickGeometry(loc as MapLocation & WarehouseZone);
      commitLocationGeometry(slotId, before, { width: w, height: h });
    },
    [mapData?.locations, commitLocationGeometry],
  );

  const getItemRect = useCallback(
    (item: MapSelectionItem): Rect | null => {
      if (!mapData) return null;
      if (item.kind === 'zone') {
        const z = mapData.zones.find((x) => x.id === item.id);
        return z ? { x: z.x, y: z.y, width: z.width, height: z.height } : null;
      }
      const l = mapData.locations.find((x) => x.id === item.id);
      if (l?.x == null || l.y == null || l.width == null || l.height == null) return null;
      return { x: l.x, y: l.y, width: l.width, height: l.height };
    },
    [mapData],
  );

  const alignItems = useCallback(
    (items: MapSelectionItem[], mode: AlignMode) => {
      if (!mapData || !activeFloor || items.length === 0) return;
      const alignables = items
        .map((item) => {
          const rect = getItemRect(item);
          return rect ? { id: `${item.kind}:${item.id}`, item, rect } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x != null);

      let deltas: Map<string, { dx: number; dy: number }>;
      if (alignables.length === 1) {
        const d = alignToFloor(alignables[0].rect, activeFloor.widthUnits, activeFloor.heightUnits, mode);
        deltas = new Map([[alignables[0].id, d]]);
      } else {
        deltas = alignRects(
          alignables.map((a) => ({ id: a.id, rect: a.rect })),
          mode,
        );
      }

      const locPatches: Array<{ id: string; before: Partial<MapLocation>; after: Partial<MapLocation> }> = [];
      const zonePatches: Array<{ id: string; before: Partial<WarehouseZone>; after: Partial<WarehouseZone> }> = [];
      for (const a of alignables) {
        const delta = deltas.get(a.id);
        if (!delta) continue;
        const next = applyDelta(a.rect, delta);
        if (a.item.kind === 'slot') {
          const loc = mapData.locations.find((l) => l.id === a.item.id);
          if (!loc) continue;
          locPatches.push({
            id: a.item.id,
            before: { x: loc.x!, y: loc.y! },
            after: { x: next.x, y: next.y },
          });
        } else {
          const zone = mapData.zones.find((z) => z.id === a.item.id);
          if (!zone) continue;
          zonePatches.push({
            id: a.item.id,
            before: { x: zone.x, y: zone.y, width: zone.width, height: zone.height, metadata: zone.metadata },
            after: zoneGeometryAfterDelta(zone, delta, next),
          });
        }
      }
      batchCommitGeometry(locPatches, zonePatches, { persistZones: true });
    },
    [mapData, activeFloor, getItemRect, batchCommitGeometry],
  );

  const distributeItems = useCallback(
    (items: MapSelectionItem[], mode: DistributeMode) => {
      if (!mapData || items.length < 3) return;
      const alignables = items
        .map((item) => {
          const rect = getItemRect(item);
          return rect ? { id: `${item.kind}:${item.id}`, item, rect } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x != null);
      const deltas = distributeRects(
        alignables.map((a) => ({ id: a.id, rect: a.rect })),
        mode,
      );
      const locPatches: Array<{ id: string; before: Partial<MapLocation>; after: Partial<MapLocation> }> = [];
      const zonePatches: Array<{ id: string; before: Partial<WarehouseZone>; after: Partial<WarehouseZone> }> = [];
      for (const a of alignables) {
        const delta = deltas.get(a.id);
        if (!delta) continue;
        const next = applyDelta(a.rect, delta);
        if (a.item.kind === 'slot') {
          const loc = mapData.locations.find((l) => l.id === a.item.id);
          if (!loc) continue;
          locPatches.push({ id: a.item.id, before: { x: loc.x!, y: loc.y! }, after: { x: next.x, y: next.y } });
        } else {
          const zone = mapData.zones.find((z) => z.id === a.item.id);
          if (!zone) continue;
          zonePatches.push({
            id: a.item.id,
            before: { x: zone.x, y: zone.y, width: zone.width, height: zone.height, metadata: zone.metadata },
            after: zoneGeometryAfterDelta(zone, delta, next),
          });
        }
      }
      batchCommitGeometry(locPatches, zonePatches, { persistZones: true });
    },
    [mapData, getItemRect, batchCommitGeometry],
  );

  const updateCorridorPath = useCallback(
    async (zoneId: string, path: Point[], corridorW: number) => {
      const zone = mapData?.zones.find((z) => z.id === zoneId);
      if (!zone) return;
      const metadata = { ...((zone.metadata as Record<string, unknown>) ?? {}), kind: 'corridor', path, corridorWidth: corridorW };
      const bounds = pathBounds(path, corridorW);
      await api.updateWarehouseZone(zoneId, { ...bounds, metadata });
      await loadMap(true);
    },
    [mapData?.zones, loadMap],
  );

  const commitRotation = useCallback(
    (item: MapSelectionItem, before: number | null | undefined, after: number) => {
      const normalized = snapAngle(after, 1);
      if (item.kind === 'slot') {
        const loc = mapData?.locations.find((l) => l.id === item.id);
        if (!loc) return;
        commitLocationGeometry(item.id, { rotation: before ?? null }, { rotation: normalized });
      } else {
        const zone = mapData?.zones.find((z) => z.id === item.id);
        if (!zone) return;
        commitZoneGeometry(item.id, { rotation: zone.rotation ?? null }, { rotation: normalized });
        void persistZone({ ...zone, rotation: normalized });
      }
    },
    [mapData, commitLocationGeometry, commitZoneGeometry, persistZone],
  );

  const pasteGeometry = useCallback(
    async (payload: GeometryClipboardPayload) => {
      if (payload.metadata?.kind === 'label' && payload.metadata.mapLabel) {
        await createMapLabel({ x: payload.x, y: payload.y }, String(payload.metadata.mapLabel));
        return;
      }
      if (payload.path && payload.path.length >= 2) {
        await createCorridorZone(payload.path, (payload.metadata?.corridorWidth as number) ?? 48);
        return;
      }
      if (payload.kind === 'zone') {
        await createDrawnZone(
          { x: payload.x, y: payload.y, width: payload.width, height: payload.height },
          (payload.metadata?.mapLabel as string) || 'Nuova area',
          'OTHER',
          { metadata: payload.metadata, rotation: payload.rotation ?? null },
        );
        return;
      }
      const primary = selection ? getSelectionItems(selection)[0] : null;
      if (primary?.kind === 'slot') {
        const loc = mapData?.locations.find((l) => l.id === primary.id);
        if (!loc) return;
        commitLocationGeometry(primary.id, pickGeometry(loc as MapLocation), {
          x: payload.x,
          y: payload.y,
          width: payload.width,
          height: payload.height,
          rotation: payload.rotation ?? null,
        });
      }
    },
    [createCorridorZone, createDrawnZone, createMapLabel, selection, mapData?.locations, commitLocationGeometry],
  );

  return {
    loading,
    error,
    mapData,
    activeFloor,
    activeFloorStats,
    activeFloorId,
    setActiveFloorId,
    floorLocations,
    floorZones,
    unplaced,
    selection,
    setSelection,
    layers,
    toggleLayer,
    loadMap,
    queueLocationUpdate,
    commitLocationGeometry,
    commitZoneGeometry,
    applyLocationPatchLocal,
    applyZonePatchLocal,
    updateZoneLocal,
    savePendingUpdates,
    pendingUpdates,
    autosaving,
    persistZone,
    createZone,
    deleteZone,
    unplaceSlot,
    deleteSlot,
    deleteSelection,
    clearCurrentFloor,
    placeLocationOnFloor,
    uploadBackground,
    fitFloorToBackground,
    updateBackgroundMeta,
    addFloor,
    generateRack,
    updateFloorScale,
    clearFloorBackground,
    placeAssetAt,
    placeAssetById,
    placeAssetAtCenter,
    applyShowroomTemplate,
    publishFloor,
    createDrawnZone,
    createCorridorZone,
    createMapLabel,
    duplicateRackGroup,
    duplicateZone,
    arrayRackGroup,
    updateFloorGridSize,
    updateZoneMeta,
    reorderZone,
    updateZoneDimensions,
    updateSlotDimensions,
    updateCorridorPath,
    alignItems,
    distributeItems,
    commitRotation,
    pasteGeometry,
    batchCommitLocations,
    editMode,
    canUndo,
    canRedo,
    undo: handleUndo,
    redo: handleRedo,
    snap: (v: number) => snap(v, activeFloor?.gridSize || 20),
  };
}
