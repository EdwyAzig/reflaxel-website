import React from 'react';
import { Trash2, MapPinOff, ImageOff } from 'lucide-react';
import type { MapLocation, MapSelection, WarehouseZone } from '@cms/types/warehouseMap';
import { isSlotOccupied } from '@cms/utils/mapEditor';
import { zoneDisplayName } from '@cms/utils/warehouseZoneVisuals';

interface WarehouseMapCanvasToolbarProps {
  editMode: boolean;
  selection: MapSelection;
  selectedZone?: WarehouseZone | null;
  selectedSlot?: MapLocation | null;
  backgroundError?: boolean;
  onDelete: () => void;
  onUnplace?: () => void;
  onReuploadBackground?: () => void;
  onClearBackground?: () => void;
}

export const WarehouseMapCanvasToolbar: React.FC<WarehouseMapCanvasToolbarProps> = ({
  editMode,
  selection,
  selectedZone,
  selectedSlot,
  backgroundError,
  onDelete,
  onUnplace,
  onReuploadBackground,
  onClearBackground,
}) => {
  if (!editMode) return null;

  const occupied = isSlotOccupied(selectedSlot);
  const isPlaced = selectedSlot && selectedSlot.x != null && selectedSlot.y != null;
  const label = selectedZone
    ? zoneDisplayName(selectedZone.name)
    : selectedSlot?.code;

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 pointer-events-none max-w-[min(100%,28rem)] px-3">
      {backgroundError && (
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 shadow-lg text-xs">
          <ImageOff size={14} className="text-amber-700 shrink-0" />
          <span className="text-amber-900 font-semibold">Planimetria non caricata</span>
          {onReuploadBackground && (
            <button
              type="button"
              onClick={onReuploadBackground}
              className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700"
            >
              Ricarica
            </button>
          )}
          {onClearBackground && (
            <button
              type="button"
              onClick={onClearBackground}
              className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 font-bold hover:bg-amber-100"
            >
              Rimuovi
            </button>
          )}
        </div>
      )}

      {selection && label && (
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/95 border border-slate-200 shadow-xl backdrop-blur-sm">
          <span className="text-xs font-bold text-slate-700 truncate max-w-[10rem]">{label}</span>
          {selectedZone && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700"
            >
              <Trash2 size={13} /> Elimina zona
            </button>
          )}
          {selectedSlot && isPlaced && onUnplace && (
            <button
              type="button"
              onClick={onUnplace}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:border-indigo-400"
            >
              <MapPinOff size={13} /> Rimuovi
            </button>
          )}
          {selectedSlot && (
            <button
              type="button"
              onClick={occupied ? onUnplace : onDelete}
              disabled={occupied ? !onUnplace : false}
              title={occupied ? 'Slot occupato — usa Rimuovi' : undefined}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 size={13} /> {occupied ? 'Occupato' : 'Elimina slot'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
