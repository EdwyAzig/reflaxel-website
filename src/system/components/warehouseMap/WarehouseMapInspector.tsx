import React, { useMemo, useState } from 'react';
import { X, AlertTriangle, GripVertical, Search } from 'lucide-react';
import type { MapLocation, MapSelection, SlottingSuggestion, WarehouseZone, MapSearchResult, OrphanPallet } from '@cms/types/warehouseMap';
import { OCCUPANCY_COLORS, selectionItems } from '@cms/types/warehouseMap';
import { WarehouseMapSearchPanel } from './WarehouseMapSearchPanel';
import { WarehouseSlotDetailPanel } from './WarehouseSlotDetailPanel';
import { WarehouseMapDeletePanel } from './WarehouseMapDeletePanel';
import { InspectorRackGroupPanel, rackGroupForSlot } from './InspectorRackGroupPanel';
import { InspectorSelectionPanel } from './InspectorSelectionPanel';
import { InspectorElementActions } from './InspectorElementActions';
import type { RackArrayOptions, RackDuplicateOptions } from '@cms/types/mapEditor';

type InspectorTab = 'properties' | 'slot' | 'occupancy';

interface WarehouseMapInspectorProps {
  open: boolean;
  onClose?: () => void;
  editMode: boolean;
  unplaced: MapLocation[];
  allLocations: MapLocation[];
  metersPerUnit?: number | null;
  selection: MapSelection;
  selectedZone?: WarehouseZone | null;
  selectedSlot?: MapLocation | null;
  floorName?: string;
  orphanPallets?: OrphanPallet[];
  unregisteredCodes?: string[];
  slottingSuggestions?: SlottingSuggestion[];
  onDragStartLocation: (id: string) => void;
  onSearchSelect: (r: MapSearchResult) => void;
  onOrphanNavigate?: (code: string, locationId?: string) => void;
  onDeleteZone?: (id: string) => Promise<void>;
  onUnplaceSlot?: (id: string) => Promise<void>;
  onDeleteSlot?: (id: string) => Promise<void>;
  onZoneNameChange?: (id: string, name: string) => void;
  onZonePersist?: (zone: WarehouseZone) => Promise<void>;
  onOpenRackWizard?: () => void;
  onDuplicateRack?: (options: RackDuplicateOptions) => Promise<void>;
  onArrayRack?: (options: RackArrayOptions) => Promise<void>;
  isElementLocked?: boolean;
  onToggleLock?: () => void;
  onRotationChange?: (degrees: number) => void;
  onDuplicate?: () => void;
  onReorderZone?: (direction: 'front' | 'back') => void;
  onDeleteSelection?: () => void;
  onZoneDimensionsChange?: (width: number, height: number) => void;
  onSlotDimensionsChange?: (width: number, height: number) => void;
  confirm?: (options: import('@cms/components/warehouseMap/MapEditorConfirmDialog').MapEditorConfirmOptions) => Promise<boolean>;
  /** Bottom sheet / inline panel (no sidebar chrome) */
  embedded?: boolean;
  onRegenerateRack?: () => void;
}

export const WarehouseMapInspector: React.FC<WarehouseMapInspectorProps> = ({
  open,
  onClose,
  editMode,
  unplaced,
  allLocations,
  metersPerUnit,
  selection,
  selectedZone,
  selectedSlot,
  floorName,
  orphanPallets = [],
  unregisteredCodes = [],
  slottingSuggestions = [],
  onDragStartLocation,
  onSearchSelect,
  onOrphanNavigate,
  onDeleteZone,
  onUnplaceSlot,
  onDeleteSlot,
  onZoneNameChange,
  onZonePersist,
  onOpenRackWizard,
  onDuplicateRack,
  onArrayRack,
  isElementLocked = false,
  onToggleLock,
  onRotationChange,
  onDuplicateZone,
  onDuplicate,
  onReorderZone,
  onDeleteSelection,
  onZoneDimensionsChange,
  onSlotDimensionsChange,
  confirm,
  embedded = false,
  onRegenerateRack,
}) => {
  const [tab, setTab] = useState<InspectorTab>('properties');
  const rackGroup = useMemo(
    () => rackGroupForSlot(allLocations, selectedSlot),
    [allLocations, selectedSlot],
  );

  const hasSelection = !!(selectedZone || selectedSlot || selectionItems(selection).length > 0);
  const occLevel = selectedSlot?.occupancy?.level ?? 'empty';

  const tabs: { id: InspectorTab; label: string }[] = [
    { id: 'properties', label: 'Proprietà' },
    { id: 'slot', label: 'Slot' },
    { id: 'occupancy', label: 'Occupazione' },
  ];

  return (
    <aside
      className={
        embedded
          ? 'flex flex-col bg-[#1a1f2b] text-[#e8ebf2] w-full'
          : `
        flex flex-col bg-[#1a1f2b] border-l border-[#2d3548] text-[#e8ebf2] shrink-0 z-20
        shadow-[-12px_0_40px_rgba(0,0,0,0.25)]
        w-full md:w-[340px] xl:w-[380px]
        ${open ? 'flex' : 'hidden lg:flex'}
        absolute lg:relative inset-y-0 right-0 lg:inset-auto
      `
      }
    >
      <div className="px-5 py-4 border-b border-[#252b3a] bg-[#13161f]/80 shrink-0">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-bold text-[#e8ebf2]">Elemento selezionato</h3>
          {onClose && (
            <button type="button" onClick={onClose} className="lg:hidden p-1.5 rounded-lg hover:bg-[#222836] text-[#8b93a7]">
              <X size={18} />
            </button>
          )}
        </div>
        <p className="text-[10px] text-[#5c6478] mb-3">Cerca o ispeziona elementi sulla mappa</p>
        <WarehouseMapSearchPanel onSelectResult={onSearchSelect} />
      </div>

      {hasSelection && (
        <div className="flex border-b border-[#252b3a] shrink-0 px-2 pt-2 gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wide rounded-t-lg transition-colors ${
                tab === t.id
                  ? 'bg-[#222836] text-[#e8ebf2] border border-b-0 border-[#2d3548]'
                  : 'text-[#5c6478] hover:text-[#8b93a7]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-y-auto min-h-0">
        {(orphanPallets.length > 0 || unregisteredCodes.length > 0) && (
          <div className="p-4 border-b border-[#3a3020] bg-[#2a2418]/80">
            <h4 className="text-[10px] font-bold uppercase text-[#c9a050] mb-2 flex items-center gap-1">
              <AlertTriangle size={12} /> Anomalie
            </h4>
            {unregisteredCodes.slice(0, 5).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onOrphanNavigate?.(code)}
                className="block w-full text-left text-xs text-[#e8c878] mb-1 hover:underline"
              >
                Codice non registrato: {code}
              </button>
            ))}
            {orphanPallets.slice(0, 5).map((o) => (
              <button
                key={o.palletId}
                type="button"
                onClick={() => onOrphanNavigate?.(o.locationCode, o.locationId)}
                className="block w-full text-left text-xs text-[#e8c878] mb-1 hover:underline"
              >
                {o.qrCode} @ {o.locationCode}
                {o.reason === 'unplaced' ? ' (non posizionato)' : ''}
              </button>
            ))}
          </div>
        )}

        {editMode && slottingSuggestions.length > 0 && (
          <div className="p-4 border-b border-[#252b3a]">
            <h4 className="text-[10px] font-bold uppercase text-[#5c6478] mb-2">Suggerimenti</h4>
            {slottingSuggestions.slice(0, 4).map((s, i) => (
              <p key={i} className="text-xs text-[#8b93a7] mb-2 leading-relaxed">{s.message}</p>
            ))}
          </div>
        )}

        {editMode && unplaced.length > 0 && tab === 'slot' && (
          <div className="p-4 border-b border-[#252b3a]">
            <h4 className="text-[10px] font-bold uppercase text-[#5c6478] mb-2">
              Slot da posizionare ({unplaced.length})
            </h4>
            <ul className="space-y-2">
              {unplaced.map((loc) => (
                <li key={loc.id}>
                  <div
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/location-id', loc.id);
                      onDragStartLocation(loc.id);
                    }}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-[#3d4660] bg-[#222836] cursor-grab hover:border-[#3b6fd9]/50 hover:bg-[#252b3a]"
                  >
                    <GripVertical size={14} className="text-[#5c6478] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#e8ebf2] truncate">{loc.code}</div>
                      {loc.label && <div className="text-xs text-[#8b93a7] truncate">{loc.label}</div>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {hasSelection && tab === 'properties' && editMode && onToggleLock && (
          <InspectorSelectionPanel
            selection={selection}
            selectedZone={selectedZone}
            selectedSlot={selectedSlot}
            metersPerUnit={metersPerUnit}
            isLocked={isElementLocked}
            onToggleLock={onToggleLock}
            onRotationChange={onRotationChange}
            onDuplicateZone={onDuplicateZone}
            onZoneNameChange={onZoneNameChange}
            onZonePersist={onZonePersist}
            onZoneDimensionsChange={selectedZone ? onZoneDimensionsChange : undefined}
            onSlotDimensionsChange={selectedSlot ? onSlotDimensionsChange : undefined}
            rackGroupLevels={rackGroup?.levels ?? null}
          />
        )}

        {hasSelection && tab === 'slot' && (
          <>
            {editMode && rackGroup && onDuplicateRack && onArrayRack && (
              <div className="p-5 border-b border-[#252b3a]">
                <InspectorRackGroupPanel
                  group={rackGroup}
                  locations={allLocations}
                  metersPerUnit={metersPerUnit}
                  onDuplicate={onDuplicateRack}
                  onArray={onArrayRack}
                  onOpenWizard={onOpenRackWizard}
                  onRegenerateRack={onRegenerateRack}
                />
              </div>
            )}
            {selectedSlot && (
              <div className="px-5 py-4">
                <WarehouseSlotDetailPanel
                  slot={selectedSlot}
                  floorName={floorName}
                  onOpenScanner={() => { window.location.href = '/?tab=warehouse'; }}
                />
              </div>
            )}
            {!selectedSlot && !rackGroup && (
              <p className="p-6 text-sm text-[#8b93a7] text-center">Seleziona uno slot sulla mappa.</p>
            )}
          </>
        )}

        {hasSelection && tab === 'occupancy' && (
          <div className="p-5 space-y-4">
            {selectedSlot ? (
              <>
                <div className="p-4 rounded-xl bg-[#222836] border border-[#2d3548]">
                  <p className="text-[10px] font-bold uppercase text-[#5c6478] mb-2">Stato occupazione</p>
                  <div className="flex items-center gap-3">
                    <span
                      className="w-4 h-4 rounded-md border border-black/10"
                      style={{ background: OCCUPANCY_COLORS[occLevel] }}
                    />
                    <span className="text-sm font-bold text-[#e8ebf2] capitalize">
                      {occLevel === 'empty' ? 'Vuoto / disponibile' : occLevel === 'partial' ? 'Parziale' : 'Pieno / problema'}
                    </span>
                  </div>
                  {selectedSlot.occupancy?.totalBoxes != null && selectedSlot.occupancy.totalBoxes > 0 && (
                    <p className="text-xs text-[#8b93a7] mt-2">
                      Colli: <span className="font-bold text-[#e8ebf2]">{selectedSlot.occupancy.totalBoxes}</span>
                    </p>
                  )}
                  {selectedSlot.occupancy?.productCodes?.length ? (
                    <p className="text-xs text-[#8b93a7] mt-1 truncate">
                      {selectedSlot.occupancy.productCodes.slice(0, 3).join(', ')}
                    </p>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#8b93a7] text-center py-8">
                Seleziona uno slot per vedere l&apos;occupazione.
              </p>
            )}
          </div>
        )}

        {editMode && hasSelection && tab === 'properties' && (
          <>
            <InspectorElementActions
              canDuplicate={selectionItems(selection).length === 1}
              canDelete
              canReorder={!!selectedZone}
              onDuplicate={onDuplicate ?? onDuplicateZone}
              onDelete={onDeleteSelection}
              onBringToFront={selectedZone && onReorderZone ? () => onReorderZone('front') : undefined}
              onSendToBack={selectedZone && onReorderZone ? () => onReorderZone('back') : undefined}
            />
            <div className="px-5 pb-5">
              <WarehouseMapDeletePanel
                selectedZone={selectedZone}
                selectedSlot={selectedSlot}
                onDeleteZone={onDeleteZone}
                onUnplaceSlot={onUnplaceSlot}
                onDeleteSlot={onDeleteSlot}
                confirm={confirm}
              />
            </div>
          </>
        )}

        {!editMode && selectedSlot && (
          <div className="px-5 py-4">
            <WarehouseSlotDetailPanel
              slot={selectedSlot}
              floorName={floorName}
              onOpenScanner={() => { window.location.href = '/?tab=warehouse'; }}
            />
          </div>
        )}

        {!hasSelection && !rackGroup && (
          <div className="p-10 text-center flex flex-col items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#222836] border border-[#2d3548] flex items-center justify-center text-[#5c6478]">
              <Search size={24} />
            </div>
            <p className="text-sm text-[#8b93a7] leading-relaxed max-w-[240px]">
              Seleziona un elemento sulla mappa oppure cerca prodotto, bancale o slot.
            </p>
            {editMode && onOpenRackWizard && (
              <button
                type="button"
                onClick={onOpenRackWizard}
                className="px-4 py-2 rounded-xl border border-[#2d3548] bg-[#222836] text-sm font-bold text-[#c5cad6] hover:border-[#3b6fd9]/50 hover:text-[#e8ebf2]"
              >
                Generatore rack
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
