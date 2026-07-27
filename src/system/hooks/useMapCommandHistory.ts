import { useCallback, useRef, useState } from 'react';
import type { MapLocation, WarehouseZone } from '@cms/types/warehouseMap';
import type {
  GeometryPatch,
  MapHistoryCommand,
  RackBatchCommand,
  RackArrayCompoundCommand,
  ZoneLifecycleCommand,
  LocationLifecycleCommand,
} from './mapHistory/types';

export type {
  GeometryPatch,
  GeometryTargetKind,
  MapHistoryCommand,
  ZoneLifecycleCommand,
  LocationLifecycleCommand,
  RackBatchCommand,
  RackArrayCompoundCommand,
} from './mapHistory/types';

export {
  zoneToSnapshot,
  applyGeometryPatches,
  locationPlacementSnapshot,
  buildRackBatchSnapshot,
  mergeRackCompoundSnapshots,
} from './mapHistory/types';

const MAX_COMMANDS = 50;

export function useMapCommandHistory() {
  const undoStack = useRef<MapHistoryCommand[]>([]);
  const redoStack = useRef<MapHistoryCommand[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const syncFlags = useCallback(() => {
    setCanUndo(undoStack.current.length > 0);
    setCanRedo(redoStack.current.length > 0);
  }, []);

  const push = useCallback((cmd: MapHistoryCommand) => {
    undoStack.current.push(cmd);
    if (undoStack.current.length > MAX_COMMANDS) undoStack.current.shift();
    redoStack.current = [];
    syncFlags();
  }, [syncFlags]);

  const pushGeometry = useCallback((patches: GeometryPatch[]) => {
    if (patches.length === 0) return;
    push({ type: 'geometry', patches });
  }, [push]);

  const pushZoneLifecycle = useCallback((cmd: Omit<ZoneLifecycleCommand, 'type'>) => {
    push({ type: 'zone-lifecycle', ...cmd });
  }, [push]);

  const pushLocationLifecycle = useCallback((cmd: Omit<LocationLifecycleCommand, 'type'>) => {
    push({ type: 'location-lifecycle', ...cmd });
  }, [push]);

  const pushRackBatch = useCallback((cmd: Omit<RackBatchCommand, 'type'>) => {
    push({ type: 'rack-batch', ...cmd });
  }, [push]);

  const pushRackArrayCompound = useCallback((cmd: Omit<RackArrayCompoundCommand, 'type'>) => {
    push({ type: 'rack-array-compound', ...cmd });
  }, [push]);

  const popUndo = useCallback((): MapHistoryCommand | null => {
    const cmd = undoStack.current.pop();
    if (!cmd) return null;
    redoStack.current.push(cmd);
    syncFlags();
    return cmd;
  }, [syncFlags]);

  const popRedo = useCallback((): MapHistoryCommand | null => {
    const cmd = redoStack.current.pop();
    if (!cmd) return null;
    undoStack.current.push(cmd);
    syncFlags();
    return cmd;
  }, [syncFlags]);

  const reset = useCallback(() => {
    undoStack.current = [];
    redoStack.current = [];
    syncFlags();
  }, [syncFlags]);

  const makeGeometryPatch = useCallback((
    kind: GeometryPatch['kind'],
    id: string,
    before: Partial<MapLocation | WarehouseZone>,
    after: Partial<MapLocation | WarehouseZone>,
  ): GeometryPatch | null => {
    const keys = ['x', 'y', 'width', 'height', 'rotation'] as const;
    const changed: Partial<MapLocation | WarehouseZone> = {};
    const prev: Partial<MapLocation | WarehouseZone> = {};
    let hasChange = false;
    for (const key of keys) {
      const b = before[key];
      const a = after[key];
      if (b !== a && (b != null || a != null)) {
        hasChange = true;
        (prev as Record<string, unknown>)[key] = b;
        (changed as Record<string, unknown>)[key] = a;
      }
    }
    if (kind === 'zone') {
      const bMeta = before.metadata;
      const aMeta = after.metadata;
      if (JSON.stringify(bMeta ?? null) !== JSON.stringify(aMeta ?? null)) {
        hasChange = true;
        prev.metadata = bMeta;
        changed.metadata = aMeta;
      }
    }
    if (kind === 'location') {
      const placementKeys = ['floorId', 'zoneId', 'mapLabel'] as const;
      for (const key of placementKeys) {
        const b = before[key as keyof MapLocation];
        const a = after[key as keyof MapLocation];
        if (b !== a && (b != null || a != null)) {
          hasChange = true;
          (prev as Record<string, unknown>)[key] = b;
          (changed as Record<string, unknown>)[key] = a;
        }
      }
    }
    if (!hasChange) return null;
    return { kind, id, before: prev, after: changed };
  }, []);

  return {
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
    reset,
  };
}
