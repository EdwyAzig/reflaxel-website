import React, { useMemo, useState } from 'react';
import { Search, GripVertical } from 'lucide-react';
import type { WarehouseMapAsset } from '@cms/types/warehouseAssets';
import { ASSET_DRAG_MIME } from '@cms/types/warehouseAssets';
import { getAssetsByEnvironment } from '@cms/data/warehouseAssetLibrary';
import { AssetThumbnail } from './assets/AssetThumbnail';

interface WarehouseAssetLibraryProps {
  metersPerUnit?: number | null;
  onOpenCustomWizard: () => void;
  onPlaceAsset?: (assetId: string) => void;
}

type AssetCategoryId =
  | 'rack'
  | 'scaffale'
  | 'slot'
  | 'pallet'
  | 'stock'
  | 'staging'
  | 'zone'
  | 'corridor'
  | 'wall'
  | 'dock'
  | 'ramp'
  | 'label'
  | 'plan'
  | 'grid';

const CATEGORY_ORDER: { id: AssetCategoryId; label: string }[] = [
  { id: 'rack', label: 'Rack' },
  { id: 'scaffale', label: 'Scaffale' },
  { id: 'slot', label: 'Slot / Bin' },
  { id: 'pallet', label: 'Bancale' },
  { id: 'stock', label: 'Area stock' },
  { id: 'staging', label: 'Staging' },
  { id: 'zone', label: 'Zona' },
  { id: 'corridor', label: 'Corsia' },
  { id: 'wall', label: 'Muro / Ostacolo' },
  { id: 'dock', label: 'Porta / Dock' },
  { id: 'ramp', label: 'Rampa' },
  { id: 'label', label: 'Etichetta' },
  { id: 'plan', label: 'Planimetria' },
  { id: 'grid', label: 'Griglia' },
];

function categorizeAsset(asset: WarehouseMapAsset): AssetCategoryId {
  const tags = asset.tags ?? [];
  const name = asset.name.toLowerCase();
  if (asset.kind === 'rack') {
    if (tags.includes('scaffale') || name.includes('scaffale')) return 'scaffale';
    return 'rack';
  }
  if (asset.mapKind === 'obstacle' || asset.mapKind === 'wall' || tags.includes('muro') || tags.includes('ostacolo')) {
    return 'wall';
  }
  if (asset.mapKind === 'dock' || asset.zoneType === 'DOCK' || tags.includes('dock') || tags.includes('porta')) {
    return 'dock';
  }
  if (asset.visualStyle === 'aisle' || tags.includes('corsia') || name.includes('corsia')) return 'corridor';
  if (tags.includes('rampa') || name.includes('rampa')) return 'ramp';
  if (tags.includes('etichetta') || asset.mapKind === 'label') return 'label';
  if (tags.includes('planimetria') || tags.includes('griglia') || name.includes('griglia')) return 'grid';
  if (tags.includes('plan') || name.includes('planimetria')) return 'plan';
  if (tags.includes('pick') || asset.visualStyle === 'pick-area' || name.includes('stock')) return 'stock';
  if (asset.zoneType === 'STAGING' || tags.includes('staging') || tags.includes('showroom')) return 'staging';
  if (tags.includes('bancale') || tags.includes('pallet')) return 'pallet';
  if (tags.includes('slot') || tags.includes('bin')) return 'slot';
  if (asset.kind === 'zone') return 'zone';
  return 'zone';
}

export const WarehouseAssetLibrary: React.FC<WarehouseAssetLibraryProps> = ({
  onOpenCustomWizard,
  onPlaceAsset,
}) => {
  const [query, setQuery] = useState('');
  const assets = getAssetsByEnvironment('all').filter((a) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      a.tags?.some((t) => t.includes(q))
    );
  });

  const grouped = useMemo(() => {
    const map = new Map<AssetCategoryId, WarehouseMapAsset[]>();
    for (const cat of CATEGORY_ORDER) map.set(cat.id, []);
    for (const asset of assets) {
      const cat = categorizeAsset(asset);
      map.get(cat)?.push(asset);
    }
    return CATEGORY_ORDER.map((c) => ({ ...c, items: map.get(c.id) ?? [] })).filter((g) => g.items.length > 0);
  }, [assets]);

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="p-3 border-b border-[#252b3a] shrink-0 space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#5c6478]">
            Libreria asset
          </h3>
          <button
            type="button"
            onClick={onOpenCustomWizard}
            className="text-[10px] font-semibold text-[#6b9df5] hover:underline"
          >
            + Custom
          </button>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#5c6478]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca asset…"
            className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#2d3548] bg-[#13161f] text-xs text-[#e8ebf2] placeholder:text-[#5c6478] outline-none focus:border-[#3b6fd9]/60"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {grouped.map((group) => (
          <section key={group.id}>
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#5c6478] mb-2 px-0.5">
              {group.label}
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {group.items.map((asset) => (
                <AssetGridCard key={asset.id} asset={asset} onPlace={onPlaceAsset} />
              ))}
            </div>
          </section>
        ))}
        {grouped.length === 0 && (
          <p className="text-xs text-[#5c6478] text-center py-6">Nessun asset trovato</p>
        )}
      </div>
    </div>
  );
};

function AssetGridCard({
  asset,
  onPlace,
}: {
  asset: WarehouseMapAsset;
  onPlace?: (id: string) => void;
}) {
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(ASSET_DRAG_MIME, asset.id);
        e.dataTransfer.effectAllowed = 'copy';
      }}
      className="group flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-[#2d3548] bg-[#222836] hover:border-[#3b6fd9]/50 hover:bg-[#252b3a] cursor-grab active:cursor-grabbing transition-all"
      title={asset.description}
    >
      <div className="w-11 h-11 rounded-lg bg-[#13161f] border border-[#2d3548] flex items-center justify-center overflow-hidden group-hover:border-[#3b6fd9]/40">
        <AssetThumbnail asset={asset} size={36} />
      </div>
      <p className="text-[10px] font-semibold text-[#e8ebf2] text-center leading-tight line-clamp-2 w-full">
        {asset.name}
      </p>
      {onPlace && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlace(asset.id);
          }}
          className="text-[9px] font-semibold text-[#6b9df5] opacity-0 group-hover:opacity-100 transition-opacity"
        >
          Posiziona
        </button>
      )}
      <GripVertical size={10} className="text-[#5c6478] opacity-0 group-hover:opacity-60 absolute" />
    </div>
  );
}
