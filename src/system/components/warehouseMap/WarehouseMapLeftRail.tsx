import React, { useMemo } from 'react';
import { ChevronLeft, Layers } from 'lucide-react';
import type { MapLocation, WarehouseFloor } from '@cms/types/warehouseMap';
import type { WarehouseMapAsset } from '@cms/types/warehouseAssets';
import { computeFloorStatsFromLocations } from '@cms/utils/warehouseMapView';
import { WarehouseAssetLibrary } from './WarehouseAssetLibrary';

import type { MapEditorConfirmOptions } from '@cms/components/warehouseMap/MapEditorConfirmDialog';

interface WarehouseMapLeftRailProps {
  editMode: boolean;
  floors: WarehouseFloor[];
  activeFloorId: string | null;
  locations: MapLocation[];
  metersPerUnit?: number | null;
  onNavigate?: (tab: string) => void;
  onSelectFloor: (id: string) => void;
  onOpenCustomWizard: () => void;
  onPlaceAsset?: (assetId: string) => void;
  onApplyShowroomTemplate?: () => void;
  onClearCurrentFloor?: () => Promise<void>;
  confirm?: (options: MapEditorConfirmOptions) => Promise<boolean>;
}

export const WarehouseMapLeftRail: React.FC<WarehouseMapLeftRailProps> = ({
  editMode,
  floors,
  activeFloorId,
  locations,
  metersPerUnit,
  onNavigate,
  onSelectFloor,
  onOpenCustomWizard,
  onPlaceAsset,
  onApplyShowroomTemplate,
  onClearCurrentFloor,
  confirm,
}) => {
  if (!editMode) return null;

  return (
    <aside className="hidden lg:flex w-[280px] xl:w-[300px] bg-[#1a1f2b] border-r border-[#2d3548] flex-col shrink-0 z-10 text-[#e8ebf2]">
      <div className="px-4 py-3 border-b border-[#252b3a] shrink-0">
        <button
          type="button"
          onClick={() => onNavigate?.('dashboard')}
          className="flex items-center gap-2 text-[#8b93a7] hover:text-[#6b9df5] transition-colors text-xs font-semibold"
        >
          <ChevronLeft size={14} /> Torna all&apos;App
        </button>
      </div>

      {floors.length > 0 && (
        <div className="px-3 py-3 border-b border-[#252b3a] shrink-0 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6478] flex items-center gap-1 px-1">
            <Layers size={12} /> Piani
          </p>
          {onApplyShowroomTemplate && (
            <button
              type="button"
              onClick={onApplyShowroomTemplate}
              className="w-full py-2 px-3 rounded-xl bg-[#222836] hover:bg-[#2a3142] border border-[#2d3548] hover:border-[#3d4660] text-[#c5cad6] text-[11px] font-semibold transition-colors"
            >
              Layout showroom Aldem
            </button>
          )}
          {onClearCurrentFloor && (
            <button
              type="button"
              onClick={async () => {
                const ok = confirm
                  ? await confirm({
                      title: 'Svuota piano',
                      message:
                        'Svuotare questo piano? Verranno eliminate tutte le zone. Gli slot vuoti saranno eliminati; quelli con bancali solo rimossi dalla mappa.',
                      confirmLabel: 'Svuota piano',
                      danger: true,
                    })
                  : window.confirm(
                      'Svuotare questo piano? Verranno eliminate tutte le zone. Gli slot vuoti saranno eliminati; quelli con bancali solo rimossi dalla mappa.',
                    );
                if (!ok) return;
                void onClearCurrentFloor();
              }}
              className="w-full py-2 px-3 rounded-xl border border-[#5c3030]/60 bg-[#2a1f1f]/80 text-[#e8a0a0] text-[11px] font-semibold hover:bg-[#3a2525] transition-colors"
            >
              Svuota piano
            </button>
          )}
          <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
            {floors.map((floor) => {
              const stats = computeFloorStatsFromLocations(locations.filter((l) => l.floorId === floor.id));
              const active = floor.id === activeFloorId;
              return (
                <button
                  key={floor.id}
                  type="button"
                  onClick={() => onSelectFloor(floor.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? 'bg-[#3b6fd9] text-white shadow-md shadow-black/20'
                      : 'bg-[#222836] text-[#c5cad6] hover:bg-[#2a3142] border border-[#2d3548] hover:border-[#3d4660]'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate">{floor.name}</span>
                    {floor.isDraft && (
                      <span className={`text-[9px] uppercase ${active ? 'text-white/70' : 'text-[#c9a050]'}`}>bozza</span>
                    )}
                  </span>
                  <span className={`text-[10px] font-normal mt-0.5 block ${active ? 'text-white/75' : 'text-[#5c6478]'}`}>
                    {stats.occupiedCount}/{stats.slotCount} occupati
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col">
        <WarehouseAssetLibrary
          metersPerUnit={metersPerUnit}
          onOpenCustomWizard={onOpenCustomWizard}
          onPlaceAsset={onPlaceAsset}
        />
      </div>
    </aside>
  );
};
