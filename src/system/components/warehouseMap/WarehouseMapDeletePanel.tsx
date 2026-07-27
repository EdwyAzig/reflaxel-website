import React, { useState } from 'react';
import { Trash2, MapPinOff, Eraser } from 'lucide-react';
import type { MapLocation, WarehouseZone } from '@cms/types/warehouseMap';
import { isSlotOccupied } from '@cms/utils/mapEditor';
import { zoneDisplayName } from '@cms/utils/warehouseZoneVisuals';
import type { MapEditorConfirmOptions } from '@cms/components/warehouseMap/MapEditorConfirmDialog';

interface WarehouseMapDeletePanelProps {
  selectedZone?: WarehouseZone | null;
  selectedSlot?: MapLocation | null;
  onDeleteZone?: (id: string) => Promise<void>;
  onUnplaceSlot?: (id: string) => Promise<void>;
  onDeleteSlot?: (id: string) => Promise<void>;
  confirm?: (options: MapEditorConfirmOptions) => Promise<boolean>;
}

export const WarehouseMapDeletePanel: React.FC<WarehouseMapDeletePanelProps> = ({
  selectedZone,
  selectedSlot,
  onDeleteZone,
  onUnplaceSlot,
  onDeleteSlot,
  confirm,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async (options: MapEditorConfirmOptions) => {
    if (confirm) return confirm(options);
    return window.confirm(`${options.title}\n\n${options.message}`);
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Operazione non riuscita');
    } finally {
      setBusy(false);
    }
  };

  if (!selectedZone && !selectedSlot) return null;

  const occupied = isSlotOccupied(selectedSlot);
  const isPlaced = selectedSlot && selectedSlot.x != null && selectedSlot.y != null;

  return (
    <div className="space-y-2">
      {error && (
        <p className="text-xs text-[#e8a0a0] bg-[#2a1f1f] border border-[#5c3030] rounded-lg px-3 py-2">{error}</p>
      )}

      {selectedZone && onDeleteZone && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            const name = zoneDisplayName(selectedZone.name);
            const ok = await ask({
              title: 'Elimina zona',
              message: `Eliminare la zona "${name}"?`,
              confirmLabel: 'Elimina zona',
              danger: true,
            });
            if (!ok) return;
            void run(() => onDeleteZone(selectedZone.id));
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#5c3030] bg-[#2a1f1f] text-[#e8a0a0] text-sm font-bold hover:bg-[#3a2525] disabled:opacity-50"
        >
          <Trash2 size={16} /> Elimina zona
        </button>
      )}

      {selectedSlot && isPlaced && onUnplaceSlot && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            const ok = await ask({
              title: 'Rimuovi dalla mappa',
              message: occupied
                ? `Rimuovere "${selectedSlot.code}" dalla mappa? I bancali restano sul codice slot.`
                : `Rimuovere "${selectedSlot.code}" dalla mappa? Lo slot resta nel sistema (QR).`,
              confirmLabel: 'Rimuovi',
            });
            if (!ok) return;
            void run(() => onUnplaceSlot(selectedSlot.id));
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#2d3548] bg-[#222836] text-[#c5cad6] text-sm font-bold hover:border-[#3b6fd9]/50 disabled:opacity-50"
        >
          <MapPinOff size={16} /> Rimuovi dalla mappa
        </button>
      )}

      {selectedSlot && onDeleteSlot && (
        <button
          type="button"
          disabled={busy || occupied}
          title={occupied ? 'Slot occupato: rimuovi dalla mappa o svuota prima' : undefined}
          onClick={async () => {
            if (occupied) return;
            const ok = await ask({
              title: 'Elimina slot',
              message: `Eliminare definitivamente lo slot "${selectedSlot.code}"?`,
              confirmLabel: 'Elimina',
              danger: true,
            });
            if (!ok) return;
            void run(() => onDeleteSlot(selectedSlot.id));
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#5c3030] bg-[#3a2525] text-[#e8a0a0] text-sm font-bold hover:bg-[#4a3030] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Eraser size={16} /> Elimina slot
        </button>
      )}

      {selectedSlot && occupied && (
        <p className="text-[11px] text-[#c9a050] leading-snug">
          Slot occupato: puoi spostarlo o rimuoverlo dalla mappa, non eliminarlo finché ha stock.
        </p>
      )}
    </div>
  );
};
