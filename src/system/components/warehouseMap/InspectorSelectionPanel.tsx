import React from 'react';
import { Lock, Unlock, Copy } from 'lucide-react';
import type { MapLocation, MapSelection, WarehouseZone } from '@cms/types/warehouseMap';
import { selectionItems, selectionPrimary } from '@cms/types/warehouseMap';
import { ZONE_TYPE_LABELS } from '@cms/types/warehouseMap';
import { unitsToMeters, metersToUnits, formatMetersIt } from '@cms/utils/warehouseMapScale';
import { zoneDisplayName } from '@cms/utils/warehouseZoneVisuals';
import { isCorridorZone, isLabelZone, isDockZone, isStagingZone, isWallZone, isObstacleZone, getZoneMetadata, parseRackCode } from '@cms/utils/mapEditor';

const fieldClass =
  'w-full px-3 py-2 rounded-lg border border-[#2d3548] bg-[#13161f] text-sm text-[#e8ebf2] outline-none focus:border-[#3b6fd9]/60 disabled:opacity-50';
const panelClass = 'space-y-3 p-4 rounded-xl bg-[#222836] border border-[#2d3548]';
const labelClass = 'block text-[10px] font-bold uppercase tracking-wide text-[#5c6478]';

interface InspectorSelectionPanelProps {
  selection: MapSelection;
  selectedZone?: WarehouseZone | null;
  selectedSlot?: MapLocation | null;
  metersPerUnit?: number | null;
  isLocked: boolean;
  onToggleLock: () => void;
  onRotationChange?: (degrees: number) => void;
  onZoneNameChange?: (id: string, name: string) => void;
  onZonePersist?: (zone: WarehouseZone) => Promise<void>;
  onDuplicateZone?: () => void;
  onZoneDimensionsChange?: (width: number, height: number) => void;
  onSlotDimensionsChange?: (width: number, height: number) => void;
  rackGroupLevels?: number | null;
}

export const InspectorSelectionPanel: React.FC<InspectorSelectionPanelProps> = ({
  selection,
  selectedZone,
  selectedSlot,
  metersPerUnit,
  isLocked,
  onToggleLock,
  onRotationChange,
  onZoneNameChange,
  onZonePersist,
  onDuplicateZone,
  onZoneDimensionsChange,
  onSlotDimensionsChange,
  rackGroupLevels,
}) => {
  const items = selectionItems(selection);
  const primary = selectionPrimary(selection);
  const zoneMeta = selectedZone ? getZoneMetadata(selectedZone) : null;
  const rotation = primary?.kind === 'slot' ? (selectedSlot?.rotation ?? 0) : (selectedZone?.rotation ?? 0);

  if (items.length === 0) return null;

  const elementName =
    primary?.kind === 'slot'
      ? selectedSlot?.code ?? 'Slot'
      : selectedZone
        ? zoneDisplayName(selectedZone.name)
        : 'Elemento';

  const elementType =
    primary?.kind === 'slot'
      ? 'Slot / Bin'
      : selectedZone && isCorridorZone(selectedZone)
        ? 'Corsia'
        : selectedZone && isLabelZone(selectedZone)
          ? 'Etichetta'
          : selectedZone && (isWallZone(selectedZone) || isObstacleZone(selectedZone))
            ? 'Muro / Ostacolo'
            : selectedZone
              ? ZONE_TYPE_LABELS[selectedZone.zoneType] ?? 'Zona'
              : 'Zona';

  const elementId = primary?.id?.slice(0, 12) ?? '';

  return (
    <div className="p-5 space-y-4">
      <div className="flex items-start gap-3 p-4 rounded-xl bg-[#222836] border border-[#2d3548]">
        <div className="w-10 h-10 rounded-lg bg-[#3b6fd9]/20 border border-[#3b6fd9]/30 flex items-center justify-center text-[#6b9df5] text-xs font-bold shrink-0">
          {primary?.kind === 'slot' ? 'S' : 'Z'}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#e8ebf2] truncate">{elementName}</p>
          <p className="text-xs text-[#8b93a7]">{elementType}</p>
          <p className="text-[10px] font-mono text-[#5c6478] mt-0.5 truncate">ID {elementId}…</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#5c6478]">
          {items.length > 1 ? `Selezione multipla (${items.length})` : 'Proprietà'}
        </h4>
        <div className="flex items-center gap-1.5">
          {items.length === 1 && primary?.kind === 'zone' && onDuplicateZone && (
            <button
              type="button"
              onClick={onDuplicateZone}
              title="Duplica (Ctrl+D)"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border border-[#2d3548] bg-[#222836] text-[#8b93a7] hover:border-[#3b6fd9]/50 hover:text-[#e8ebf2]"
            >
              <Copy size={12} /> Duplica
            </button>
          )}
          <button
            type="button"
            onClick={onToggleLock}
            title={isLocked ? 'Sblocca elemento' : 'Blocca elemento'}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${
              isLocked
                ? 'bg-[#3a3020] border-[#c9a050]/40 text-[#c9a050]'
                : 'bg-[#222836] border-[#2d3548] text-[#8b93a7] hover:text-[#e8ebf2]'
            }`}
          >
            {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
            {isLocked ? 'Bloccato' : 'Blocca'}
          </button>
        </div>
      </div>

      {items.length > 1 && (
        <ul className="max-h-28 overflow-y-auto rounded-xl border border-[#2d3548] bg-[#13161f] divide-y divide-[#252b3a]">
          {items.map((item) => (
            <li key={`${item.kind}:${item.id}`} className="px-3 py-2 text-xs text-[#c5cad6] font-mono truncate">
              {item.kind === 'slot' ? `Slot · ${item.id.slice(0, 10)}…` : `Zona · ${item.id.slice(0, 10)}…`}
            </li>
          ))}
        </ul>
      )}

      {selectedZone && items.length === 1 && primary?.kind === 'zone' && (
        <div className={panelClass}>
          {isCorridorZone(selectedZone) ? (
            <>
              <p className="text-sm font-bold text-[#e8ebf2]">Corsia / percorso</p>
              <p className="text-xs text-[#8b93a7]">Tipo: {ZONE_TYPE_LABELS.AISLE}</p>
              <p className="text-xs font-mono text-[#6b9df5]">
                Larghezza: {zoneMeta?.corridorWidth ?? 48} u · {(zoneMeta?.path?.length ?? 0)} punti
              </p>
            </>
          ) : isLabelZone(selectedZone) ? (
            <>
              <label className={labelClass}>Testo etichetta</label>
              <input
                className={fieldClass}
                value={zoneMeta?.mapLabel ?? ''}
                disabled={isLocked}
                onChange={(e) => {
                  onZoneNameChange?.(selectedZone.id, e.target.value);
                  void onZonePersist?.({
                    ...selectedZone,
                    name: e.target.value,
                    metadata: { ...zoneMeta, kind: 'label', mapLabel: e.target.value },
                  });
                }}
              />
            </>
          ) : (
            <>
              <label className={labelClass}>Nome</label>
              <input
                className={fieldClass}
                value={zoneDisplayName(selectedZone.name)}
                disabled={isLocked}
                onChange={(e) => {
                  const style = selectedZone.name.match(/^§([a-z-]+)§\s*/);
                  const newName = style ? `§${style[1]}§ ${e.target.value}` : e.target.value;
                  onZoneNameChange?.(selectedZone.id, newName);
                }}
                onBlur={() => onZonePersist?.(selectedZone)}
              />
              <p className="text-xs text-[#8b93a7]">
                Tipo:{' '}
                {isWallZone(selectedZone) || isObstacleZone(selectedZone)
                  ? 'Muro / ostacolo'
                  : isDockZone(selectedZone)
                    ? ZONE_TYPE_LABELS.DOCK
                    : isStagingZone(selectedZone)
                      ? ZONE_TYPE_LABELS.STAGING
                      : ZONE_TYPE_LABELS[selectedZone.zoneType]}
              </p>
            </>
          )}
          <div>
            <p className={labelClass}>Dimensioni (m)</p>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <DimensionField
                label="Larghezza"
                units={selectedZone.width}
                metersPerUnit={metersPerUnit}
                disabled={isLocked}
                onCommit={(u) => onZoneDimensionsChange?.(u, selectedZone.height)}
              />
              <DimensionField
                label="Profondità"
                units={selectedZone.height}
                metersPerUnit={metersPerUnit}
                disabled={isLocked}
                onCommit={(u) => onZoneDimensionsChange?.(selectedZone.width, u)}
              />
            </div>
          </div>
        </div>
      )}

      {selectedSlot && items.length === 1 && primary?.kind === 'slot' && (
        <div className={panelClass}>
          <label className={labelClass}>Nome / Codice</label>
          <input className={fieldClass} value={selectedSlot.code} readOnly />
          {selectedSlot.label && (
            <>
              <label className={labelClass}>Etichetta</label>
              <input className={fieldClass} value={selectedSlot.label} readOnly />
            </>
          )}
          <SlotRackMeta slot={selectedSlot} rackGroupLevels={rackGroupLevels} metersPerUnit={metersPerUnit} />
          <div>
            <p className={labelClass}>Dimensioni (m)</p>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <DimensionField
                label="Larghezza"
                units={selectedSlot.width ?? 0}
                metersPerUnit={metersPerUnit}
                disabled={isLocked}
                onCommit={(u) => onSlotDimensionsChange?.(u, selectedSlot.height ?? 0)}
              />
              <DimensionField
                label="Profondità"
                units={selectedSlot.height ?? 0}
                metersPerUnit={metersPerUnit}
                disabled={isLocked}
                onCommit={(u) => onSlotDimensionsChange?.(selectedSlot.width ?? 0, u)}
              />
            </div>
          </div>
        </div>
      )}

      {items.length === 1 && onRotationChange && !isCorridorZone(selectedZone ?? undefined) && !isLabelZone(selectedZone ?? undefined) && (
        <div className={`${panelClass} space-y-2`}>
          <label className={labelClass}>Orientamento (°)</label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={-180}
              max={180}
              step={15}
              value={rotation}
              disabled={isLocked}
              onChange={(e) => onRotationChange(Number(e.target.value))}
              className="flex-1 accent-[#3b6fd9]"
            />
            <input
              type="number"
              className="w-14 px-2 py-1 rounded-lg border border-[#2d3548] bg-[#13161f] text-sm font-mono text-[#e8ebf2] disabled:opacity-50"
              value={rotation}
              disabled={isLocked}
              onChange={(e) => onRotationChange(Number(e.target.value) || 0)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

function SlotRackMeta({
  slot,
  rackGroupLevels,
  metersPerUnit,
}: {
  slot: MapLocation;
  rackGroupLevels?: number | null;
  metersPerUnit?: number | null;
}) {
  const parsed = parseRackCode(slot.code);
  const level = parsed.level ?? (parsed.format === 'sequential' ? 1 : null);
  const physicalH = slot.height != null ? unitsToMeters(slot.height, metersPerUnit) : null;

  if (level == null && rackGroupLevels == null && physicalH == null) return null;

  return (
    <div className="grid grid-cols-2 gap-2">
      {level != null && (
        <div>
          <p className={labelClass}>Livello slot</p>
          <p className="text-sm font-mono text-[#e8ebf2]">{level}</p>
        </div>
      )}
      {rackGroupLevels != null && rackGroupLevels > 1 && (
        <div>
          <p className={labelClass}>Livelli rack</p>
          <p className="text-sm font-mono text-[#e8ebf2]">{rackGroupLevels}</p>
        </div>
      )}
      {physicalH != null && (
        <div className={rackGroupLevels != null && rackGroupLevels > 1 ? 'col-span-2' : ''}>
          <p className={labelClass}>Altezza fisica (m)</p>
          <p className="text-sm font-mono text-[#8b93a7]">{formatMetersIt(physicalH)}</p>
        </div>
      )}
    </div>
  );
}

function DimensionField({
  label,
  units,
  metersPerUnit,
  disabled,
  onCommit,
}: {
  label: string;
  units: number;
  metersPerUnit?: number | null;
  disabled?: boolean;
  onCommit: (units: number) => void;
}) {
  const meters = unitsToMeters(units, metersPerUnit);
  const [value, setValue] = React.useState(String(meters));

  React.useEffect(() => {
    setValue(String(unitsToMeters(units, metersPerUnit)));
  }, [units, metersPerUnit]);

  return (
    <label className={labelClass}>
      {label}
      <input
        type="number"
        step={0.1}
        min={0.1}
        disabled={disabled}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          const m = Number(value.replace(',', '.'));
          if (!Number.isFinite(m) || m <= 0) {
            setValue(String(meters));
            return;
          }
          onCommit(metersToUnits(m, metersPerUnit));
        }}
        className={fieldClass}
      />
    </label>
  );
}
