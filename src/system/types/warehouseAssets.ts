import type { RackGeneratePayload, WarehouseZoneType, ZoneVisualStyle } from '@cms/types/warehouseMap';
import type { ZoneMapKind } from '@cms/utils/mapEditor';

/** Ambiente: interno capannone, esterno piazzale, flussi logistici */
export type AssetEnvironment = 'indoor' | 'outdoor' | 'flow';

/** Tipo di elemento posizionabile */
export type AssetKind = 'zone' | 'rack';

export interface RackAssetConfig {
  prefix: string;
  rows: number;
  cols: number;
  levels: number;
  binsPerLevel: number;
  bayWidthM: number;
  bayDepthM: number;
  gapM?: number;
}

export interface WarehouseMapAsset {
  id: string;
  name: string;
  description: string;
  environment: AssetEnvironment;
  kind: AssetKind;
  /** Larghezza in metri (asse X sulla mappa) */
  widthM: number;
  /** Profondità in metri (asse Y sulla mappa) */
  depthM: number;
  /** Altezza utile in metri (solo informativa) */
  heightM?: number;
  zoneType?: WarehouseZoneType;
  color?: string;
  visualStyle?: ZoneVisualStyle;
  /** Explicit map metadata kind (wall, obstacle, dock, …). */
  mapKind?: ZoneMapKind;
  rack?: RackAssetConfig;
  /** Capacità indicativa bancali EUR */
  palletCapacity?: number;
  tags?: string[];
}

export interface CustomAssetInput {
  name: string;
  environment: AssetEnvironment;
  kind: AssetKind;
  widthM: number;
  depthM: number;
  heightM?: number;
  zoneType?: WarehouseZoneType;
  rack?: Partial<RackAssetConfig>;
}

export type RackGenerateAtPayload = RackGeneratePayload & { assetName?: string };

export const ASSET_DRAG_MIME = 'application/x-warehouse-asset-id';

export const ENVIRONMENT_LABELS: Record<AssetEnvironment, string> = {
  indoor: 'Interno',
  outdoor: 'Esterno',
  flow: 'Flussi',
};
