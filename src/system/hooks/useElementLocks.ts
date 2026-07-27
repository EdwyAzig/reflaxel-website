import { useCallback, useEffect, useState } from 'react';
import type { MapSelectionItem } from '@cms/types/warehouseMap';
import type { MapLocation, WarehouseZone } from '@cms/types/warehouseMap';
import {
  isLocationLocked,
  isZoneLocked,
  loadSlotLocks,
  saveSlotLocks,
  withZoneLockMetadata,
} from '@cms/utils/mapEditor';

export function useElementLocks(options: {
  zones: WarehouseZone[];
  locations: MapLocation[];
  persistZone: (zone: WarehouseZone) => Promise<void>;
}) {
  const { zones, locations, persistZone } = options;
  const [slotLocks, setSlotLocks] = useState<Set<string>>(() => loadSlotLocks());

  useEffect(() => {
    saveSlotLocks(slotLocks);
  }, [slotLocks]);

  const isLocked = useCallback(
    (item: MapSelectionItem): boolean => {
      if (item.kind === 'zone') {
        const zone = zones.find((z) => z.id === item.id);
        return isZoneLocked(zone);
      }
      return isLocationLocked(locations.find((l) => l.id === item.id), slotLocks);
    },
    [zones, locations, slotLocks],
  );

  const toggleLock = useCallback(
    async (item: MapSelectionItem) => {
      if (item.kind === 'zone') {
        const zone = zones.find((z) => z.id === item.id);
        if (!zone) return;
        const locked = !isZoneLocked(zone);
        await persistZone({
          ...zone,
          metadata: withZoneLockMetadata(zone, locked),
        });
        return;
      }
      setSlotLocks((prev) => {
        const next = new Set(prev);
        if (next.has(item.id)) next.delete(item.id);
        else next.add(item.id);
        return next;
      });
    },
    [zones, persistZone],
  );

  return { slotLocks, isLocked, toggleLock };
}
