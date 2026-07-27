import { api } from '@cms/services/api';
import type { MapHistoryCommand } from './types';

async function undoRackPlacement(cmd: {
  newLocationIds: string[];
  updatedPlacements: Array<{ id: string; before: Partial<MapLocation> }>;
}): Promise<void> {
  for (const id of cmd.newLocationIds) {
    try {
      await api.deleteLocation(id);
    } catch {
      /* slot may be occupied */
    }
  }
  for (const { id, before } of cmd.updatedPlacements) {
    await api.patchLocationGeometry(id, before);
  }
}

/** Apply undo side of a history command (mutates lifecycle commands in place). */
export async function executeHistoryUndo(cmd: MapHistoryCommand): Promise<void> {
  if (cmd.type === 'geometry') return;

  if (cmd.type === 'zone-lifecycle') {
    if (cmd.forward === 'add') {
      if (cmd.liveZoneId) {
        await api.deleteWarehouseZone(cmd.liveZoneId);
        cmd.liveZoneId = null;
      }
    } else {
      const created = await api.createWarehouseZone(cmd.snapshot);
      cmd.liveZoneId = created.id;
    }
    return;
  }

  if (cmd.type === 'location-lifecycle') {
    const id = cmd.snapshot.id;
    if (cmd.forward === 'remove') {
      await api.updateLocation(id, {
        isActive: true,
        floorId: cmd.snapshot.floorId,
        zoneId: cmd.snapshot.zoneId,
        label: cmd.snapshot.label,
        mapLabel: cmd.snapshot.mapLabel,
        aisle: cmd.snapshot.aisle,
        rack: cmd.snapshot.rack,
        slot: cmd.snapshot.slot,
      });
      await api.patchLocationGeometry(id, {
        floorId: cmd.snapshot.floorId,
        zoneId: cmd.snapshot.zoneId,
        x: cmd.snapshot.x,
        y: cmd.snapshot.y,
        width: cmd.snapshot.width,
        height: cmd.snapshot.height,
        rotation: cmd.snapshot.rotation,
        mapLabel: cmd.snapshot.mapLabel,
      });
      cmd.liveLocationId = id;
    } else if (cmd.liveLocationId) {
      await api.deleteLocation(cmd.liveLocationId);
      cmd.liveLocationId = null;
    }
    return;
  }

  if (cmd.type === 'rack-batch') {
    await undoRackPlacement(cmd);
    return;
  }

  if (cmd.type === 'rack-array-compound') {
    await undoRackPlacement(cmd);
  }
}

/** Apply redo side of a history command (mutates lifecycle commands in place). */
export async function executeHistoryRedo(cmd: MapHistoryCommand): Promise<{ selectionZoneId?: string }> {
  if (cmd.type === 'geometry') return {};

  if (cmd.type === 'zone-lifecycle') {
    if (cmd.forward === 'add') {
      const created = await api.createWarehouseZone(cmd.snapshot);
      cmd.liveZoneId = created.id;
      return { selectionZoneId: created.id };
    }
    if (cmd.liveZoneId) {
      await api.deleteWarehouseZone(cmd.liveZoneId);
      cmd.liveZoneId = null;
    }
    return {};
  }

  if (cmd.type === 'location-lifecycle') {
    if (cmd.forward === 'remove' && cmd.liveLocationId) {
      await api.deleteLocation(cmd.liveLocationId);
      cmd.liveLocationId = null;
    }
    return {};
  }

  if (cmd.type === 'rack-batch') {
    await api.generateWarehouseRack(cmd.payload);
    return {};
  }

  if (cmd.type === 'rack-array-compound') {
    for (const payload of cmd.payloads) {
      await api.generateWarehouseRack(payload);
    }
  }

  return {};
}
