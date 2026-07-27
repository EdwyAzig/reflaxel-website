import type { MapLocation, RackGeneratePayload, WarehouseMapPayload, WarehouseZone } from '@cms/types/warehouseMap';

export type GeometryTargetKind = 'location' | 'zone';

export interface GeometryPatch {
  kind: GeometryTargetKind;
  id: string;
  before: Partial<MapLocation | WarehouseZone>;
  after: Partial<MapLocation | WarehouseZone>;
}

export type ZoneLifecycleCommand = {
  type: 'zone-lifecycle';
  forward: 'add' | 'remove';
  snapshot: Omit<WarehouseZone, 'id'>;
  liveZoneId: string | null;
};

export type LocationLifecycleCommand = {
  type: 'location-lifecycle';
  forward: 'add' | 'remove';
  snapshot: MapLocation;
  liveLocationId: string | null;
};

export type RackBatchCommand = {
  type: 'rack-batch';
  payload: RackGeneratePayload;
  newLocationIds: string[];
  updatedPlacements: Array<{ id: string; before: Partial<MapLocation> }>;
};

/** Single undo step for multi-payload rack array generation */
export type RackArrayCompoundCommand = {
  type: 'rack-array-compound';
  payloads: RackGeneratePayload[];
  newLocationIds: string[];
  updatedPlacements: Array<{ id: string; before: Partial<MapLocation> }>;
};

export type MapHistoryCommand =
  | { type: 'geometry'; patches: GeometryPatch[] }
  | ZoneLifecycleCommand
  | LocationLifecycleCommand
  | RackBatchCommand
  | RackArrayCompoundCommand;

export function zoneToSnapshot(zone: WarehouseZone): Omit<WarehouseZone, 'id'> {
  const { id: _id, ...snapshot } = zone;
  return snapshot;
}

export function locationPlacementSnapshot(loc: MapLocation): Partial<MapLocation> {
  return {
    floorId: loc.floorId,
    zoneId: loc.zoneId,
    x: loc.x,
    y: loc.y,
    width: loc.width,
    height: loc.height,
    rotation: loc.rotation,
    mapLabel: loc.mapLabel,
    isActive: loc.isActive,
  };
}

export function buildRackBatchSnapshot(
  beforeLocations: MapLocation[],
  payload: RackGeneratePayload,
  resultLocations: MapLocation[],
): Omit<RackBatchCommand, 'type'> | null {
  if (resultLocations.length === 0) return null;
  const beforeCodes = new Set(beforeLocations.map((l) => l.code));
  const beforeById = new Map(beforeLocations.map((l) => [l.id, l]));
  const newLocationIds = resultLocations.filter((l) => !beforeCodes.has(l.code)).map((l) => l.id);
  const updatedPlacements = resultLocations
    .filter((l) => beforeCodes.has(l.code) && beforeById.has(l.id))
    .map((l) => ({
      id: l.id,
      before: locationPlacementSnapshot(beforeById.get(l.id)!),
    }));
  return { payload, newLocationIds, updatedPlacements };
}

export function mergeRackCompoundSnapshots(
  compound: Omit<RackArrayCompoundCommand, 'type'>,
  batch: Omit<RackBatchCommand, 'type'>,
): Omit<RackArrayCompoundCommand, 'type'> {
  const seen = new Set(compound.updatedPlacements.map((p) => p.id));
  const mergedPlacements = [...compound.updatedPlacements];
  for (const p of batch.updatedPlacements) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      mergedPlacements.push(p);
    }
  }
  return {
    payloads: [...compound.payloads, batch.payload],
    newLocationIds: [...compound.newLocationIds, ...batch.newLocationIds],
    updatedPlacements: mergedPlacements,
  };
}

export function applyGeometryPatches(
  data: WarehouseMapPayload,
  patches: GeometryPatch[],
  direction: 'after' | 'before',
): WarehouseMapPayload {
  let locations = data.locations;
  let zones = data.zones;

  for (const patch of patches) {
    const values = direction === 'after' ? patch.after : patch.before;
    if (patch.kind === 'location') {
      locations = locations.map((loc) =>
        loc.id === patch.id ? { ...loc, ...values } : loc,
      );
    } else {
      zones = zones.map((z) =>
        z.id === patch.id ? { ...z, ...values } : z,
      );
    }
  }

  return { ...data, locations, zones };
}
