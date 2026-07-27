import type { MapLocation, MapSearchResult, WarehouseMapPayload } from '@cms/types/warehouseMap';
import type { MapSelection } from '@cms/types/warehouseMap';
import { extractRackPrefix } from '@cms/utils/mapEditor';
import { zoneDisplayName } from '@cms/utils/warehouseZoneVisuals';

export interface MapSearchHighlight {
  kind: 'zone' | 'slot';
  id: string;
  label?: string;
}

export interface SearchNavigationResult {
  floorId?: string | null;
  flyTo?: { x: number; y: number; width: number; height: number } | null;
  selection?: MapSelection;
  highlight?: MapSearchHighlight | null;
  bannerLabel?: string;
  warning?: string;
}

function boundsFromRects(
  items: Array<{ x?: number | null; y?: number | null; width?: number | null; height?: number | null }>,
  padding = 24,
): { x: number; y: number; width: number; height: number } | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const item of items) {
    if (item.x == null || item.y == null) continue;
    const w = item.width ?? 80;
    const h = item.height ?? 48;
    minX = Math.min(minX, item.x);
    minY = Math.min(minY, item.y);
    maxX = Math.max(maxX, item.x + w);
    maxY = Math.max(maxY, item.y + h);
  }
  if (!Number.isFinite(minX)) return null;
  return {
    x: Math.max(0, minX - padding),
    y: Math.max(0, minY - padding),
    width: Math.max(80, maxX - minX + padding * 2),
    height: Math.max(48, maxY - minY + padding * 2),
  };
}

export function resolveSearchNavigation(
  result: MapSearchResult,
  mapData: WarehouseMapPayload | null | undefined,
): SearchNavigationResult {
  if (!mapData) return { warning: 'Mappa non caricata' };

  if (result.type === 'zone' || result.zoneId) {
    const zone = mapData.zones.find((z) => z.id === (result.zoneId ?? result.id));
    if (!zone) return { warning: 'Zona non trovata' };
    return {
      floorId: zone.floorId,
      flyTo: { x: zone.x, y: zone.y, width: zone.width, height: zone.height },
      selection: { kind: 'zone', id: zone.id },
      highlight: { kind: 'zone', id: zone.id, label: zoneDisplayName(zone.name) },
      bannerLabel: zoneDisplayName(zone.name),
    };
  }

  if (result.type === 'rack' && result.rackPrefix) {
    const prefix = result.rackPrefix.toUpperCase();
    const slots = mapData.locations.filter((l) => {
      const p = l.aisle?.toUpperCase() || extractRackPrefix(l.code);
      return p === prefix && l.x != null && l.y != null;
    });
    if (slots.length === 0) {
      return { warning: `Rack ${prefix}: nessuno slot posizionato sulla mappa` };
    }
    const fly = boundsFromRects(slots);
    const floorId = result.floorId ?? slots[0]?.floorId;
    return {
      floorId,
      flyTo: fly,
      selection:
        slots.length === 1
          ? { kind: 'slot', id: slots[0].id }
          : { kind: 'multi', items: slots.map((s) => ({ kind: 'slot' as const, id: s.id })) },
      highlight: { kind: 'slot', id: slots[0].id, label: `Rack ${prefix}` },
      bannerLabel: `Rack ${prefix}`,
    };
  }

  const loc =
    mapData.locations.find((l) => l.id === result.id)
    ?? (result.code ? mapData.locations.find((l) => l.code === result.code) : undefined);

  if (loc) {
    if (loc.x == null || loc.y == null) {
      return {
        floorId: loc.floorId,
        selection: { kind: 'slot', id: loc.id },
        highlight: { kind: 'slot', id: loc.id, label: loc.code },
        warning: `Slot ${loc.code} non è ancora posizionato sulla mappa`,
      };
    }
    return {
      floorId: loc.floorId,
      flyTo: {
        x: loc.x,
        y: loc.y,
        width: loc.width ?? result.width ?? 80,
        height: loc.height ?? result.height ?? 48,
      },
      selection: { kind: 'slot', id: loc.id },
      highlight: { kind: 'slot', id: loc.id, label: loc.mapLabel || loc.code },
      bannerLabel: loc.code,
    };
  }

  if (result.x != null && result.y != null) {
    return {
      floorId: result.floorId,
      flyTo: {
        x: result.x,
        y: result.y,
        width: result.width ?? 80,
        height: result.height ?? 48,
      },
      bannerLabel: result.label,
    };
  }

  return { warning: 'Risultato non localizzabile sulla mappa' };
}

export function resolveLocationHighlight(
  codeOrId: string,
  mapData: WarehouseMapPayload | null | undefined,
): SearchNavigationResult | null {
  if (!mapData) return null;
  const upper = codeOrId.replace(/^LOC:/i, '').trim().toUpperCase();
  const loc = mapData.locations.find((l) => l.code.toUpperCase() === upper || l.id === codeOrId);
  if (!loc) return null;
  return resolveSearchNavigation(
    { type: 'location', id: loc.id, label: loc.code, code: loc.code, floorId: loc.floorId, x: loc.x, y: loc.y, width: loc.width, height: loc.height },
    mapData,
  );
}

export function searchResultTypeLabel(type: MapSearchResult['type']): string {
  switch (type) {
    case 'zone': return 'Zona';
    case 'rack': return 'Rack';
    case 'pallet': return 'Bancale';
    case 'product': return 'Prodotto';
    default: return 'Slot';
  }
}
