import React from 'react';
import { ScanLine, MapPin, Package, ExternalLink, ArrowRightLeft } from 'lucide-react';
import type { MapLocation } from '@cms/types/warehouseMap';
import { OCCUPANCY_COLORS } from '@cms/types/warehouseMap';

interface WarehouseSlotDetailPanelProps {
  slot: MapLocation;
  floorName?: string;
  onOpenScanner?: () => void;
  compact?: boolean;
}

export const WarehouseSlotDetailPanel: React.FC<WarehouseSlotDetailPanelProps> = ({
  slot,
  floorName,
  onOpenScanner,
  compact = false,
}) => {
  const occ = slot.occupancy;
  const isOrphan = slot.x == null || slot.y == null;
  const level = occ?.level ?? 'empty';

  return (
    <div className={`space-y-3 ${compact ? 'text-sm' : ''}`}>
      <div>
        <div className="font-bold text-lg text-[#e8ebf2]">{slot.mapLabel || slot.code}</div>
        <div className="text-xs text-[#8b93a7]">{slot.code}{floorName ? ` · ${floorName}` : ''}</div>
        {isOrphan && (
          <p className="mt-1 text-xs text-[#c9a050] font-semibold">Slot non posizionato sulla mappa</p>
        )}
      </div>

      {occ && occ.palletCount > 0 ? (
        <div className="rounded-xl border border-[#2d3548] bg-[#222836] overflow-hidden">
          <div className="px-3 py-2 bg-[#13161f] border-b border-[#2d3548] text-xs font-bold text-[#e8ebf2] flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-sm"
              style={{ background: OCCUPANCY_COLORS[level] }}
            />
            {occ.palletCount} bancali · {occ.totalBoxes} colli
            {slot.moveCount30d != null && slot.moveCount30d > 0 && (
              <span className="text-[#5c6478] font-normal">· {slot.moveCount30d} mov./30gg</span>
            )}
          </div>
          <ul className="divide-y divide-[#252b3a] max-h-48 overflow-y-auto">
            {occ.pallets?.map((p) => (
              <li key={p.palletId} className="px-3 py-2">
                <div className="flex items-center gap-2 font-bold text-sm text-[#e8ebf2]">
                  <Package size={14} className="text-[#6b9df5] shrink-0" />
                  {p.qrCode}
                </div>
                {p.loads?.map((load, i) => (
                  <div key={i} className="ml-5 mt-0.5 text-xs text-[#8b93a7]">
                    {load.productCode} — {load.description?.slice(0, 40)}
                    {load.boxesQty > 0 && ` · ${load.boxesQty} colli`}
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-[#4caf82] font-semibold flex items-center gap-1">
          <MapPin size={14} /> Slot vuoto
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {onOpenScanner && (
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#3b6fd9] text-white text-xs font-bold hover:bg-[#4c7fe8]"
          >
            <ScanLine size={14} /> Scanner
          </button>
        )}
        {occ?.pallets?.[0]?.qrCode && (
          <a
            href={`/?tab=warehouse&scan=${encodeURIComponent(occ.pallets[0].qrCode)}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#2d3548] bg-[#222836] text-[#c5cad6] text-xs font-bold hover:border-[#3b6fd9]/50"
          >
            <ArrowRightLeft size={14} /> Sposta
          </a>
        )}
        <a
          href={`/?tab=warehouse-map&highlight=${encodeURIComponent(`LOC:${slot.code}`)}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#2d3548] bg-[#222836] text-[#c5cad6] text-xs font-bold hover:border-[#3b6fd9]/50"
        >
          <ExternalLink size={14} /> Link slot
        </a>
      </div>
    </div>
  );
};
