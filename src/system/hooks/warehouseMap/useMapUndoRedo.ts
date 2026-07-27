import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { api } from '@cms/services/api';
import { applyGeometryPatches } from '@cms/hooks/mapHistory/types';
import { executeHistoryRedo, executeHistoryUndo } from '@cms/hooks/mapHistory/executeMapHistoryCommand';
import type { GeometryPatch } from '@cms/hooks/useMapCommandHistory';
import type { MapSelection, WarehouseMapPayload } from '@cms/types/warehouseMap';

interface UseMapUndoRedoOptions {
  mapData: WarehouseMapPayload | null;
  popUndo: () => import('@cms/hooks/mapHistory/types').MapHistoryCommand | null;
  popRedo: () => import('@cms/hooks/mapHistory/types').MapHistoryCommand | null;
  setMapData: Dispatch<SetStateAction<WarehouseMapPayload | null>>;
  setSelection: Dispatch<SetStateAction<MapSelection>>;
  loadMap: (silent?: boolean) => Promise<void>;
  syncPendingForUndo: (patches: GeometryPatch[]) => void;
  syncPendingForRedo: (patches: GeometryPatch[]) => void;
}

export function useMapUndoRedo({
  mapData,
  popUndo,
  popRedo,
  setMapData,
  setSelection,
  loadMap,
  syncPendingForUndo,
  syncPendingForRedo,
}: UseMapUndoRedoOptions) {
  const syncZonePatchesToApi = useCallback(async (patches: GeometryPatch[], useAfter: boolean) => {
    for (const patch of patches) {
      if (patch.kind !== 'zone') continue;
      const values = useAfter ? patch.after : patch.before;
      await api.updateWarehouseZone(patch.id, values);
    }
  }, []);

  const handleUndo = useCallback(async () => {
    if (!mapData) return;
    const cmd = popUndo();
    if (!cmd) return;

    if (cmd.type === 'geometry') {
      setMapData((prev) => (prev ? applyGeometryPatches(prev, cmd.patches, 'before') : prev));
      syncPendingForUndo(cmd.patches);
      await syncZonePatchesToApi(cmd.patches, false);
      return;
    }

    await executeHistoryUndo(cmd);
    setSelection(null);
    await loadMap(true);
  }, [mapData, popUndo, setMapData, syncPendingForUndo, syncZonePatchesToApi, setSelection, loadMap]);

  const handleRedo = useCallback(async () => {
    if (!mapData) return;
    const cmd = popRedo();
    if (!cmd) return;

    if (cmd.type === 'geometry') {
      setMapData((prev) => (prev ? applyGeometryPatches(prev, cmd.patches, 'after') : prev));
      syncPendingForRedo(cmd.patches);
      await syncZonePatchesToApi(cmd.patches, true);
      return;
    }

    const { selectionZoneId } = await executeHistoryRedo(cmd);
    if (selectionZoneId) setSelection({ kind: 'zone', id: selectionZoneId });
    else setSelection(null);
    await loadMap(true);
  }, [mapData, popRedo, setMapData, syncPendingForRedo, syncZonePatchesToApi, setSelection, loadMap]);

  return { handleUndo, handleRedo };
}
