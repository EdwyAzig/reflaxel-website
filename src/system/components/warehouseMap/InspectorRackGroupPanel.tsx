import React, { useState } from 'react';
import { Copy, Grid3x3, Layers } from 'lucide-react';
import type { MapLocation } from '@cms/types/warehouseMap';
import type { RackArrayOptions, RackDuplicateOptions, RackGroupInfo } from '@cms/types/mapEditor';
import { formatDimensions, formatMetersIt, unitsToMeters } from '@cms/utils/warehouseMapScale';
import { detectRackGroup, extractRackPrefix } from '@cms/utils/mapEditor';

const fieldClass =
  'mt-0.5 w-full px-2 py-1.5 rounded-lg border border-[#2d3548] bg-[#13161f] text-xs font-mono text-[#e8ebf2] outline-none focus:border-[#3b6fd9]/60';
const labelClass = 'block text-[10px] font-semibold text-[#5c6478]';

interface InspectorRackGroupPanelProps {
  group: RackGroupInfo;
  locations: MapLocation[];
  metersPerUnit?: number | null;
  onDuplicate: (options: RackDuplicateOptions) => Promise<void>;
  onArray: (options: RackArrayOptions) => Promise<void>;
  onOpenWizard?: () => void;
  onRegenerateRack?: () => void;
}

export const InspectorRackGroupPanel: React.FC<InspectorRackGroupPanelProps> = ({
  group,
  locations,
  metersPerUnit,
  onDuplicate,
  onArray,
  onOpenWizard,
  onRegenerateRack,
}) => {
  const [dupOffsetX, setDupOffsetX] = useState(120);
  const [dupOffsetY, setDupOffsetY] = useState(0);
  const [copiesX, setCopiesX] = useState(2);
  const [copiesY, setCopiesY] = useState(1);
  const [spacingX, setSpacingX] = useState(40);
  const [spacingY, setSpacingY] = useState(40);
  const [busy, setBusy] = useState(false);

  const slotGap = inferSlotGap(locations, group);
  const gapM = slotGap != null ? unitsToMeters(slotGap, metersPerUnit) : null;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 rounded-xl bg-[#222836] border border-[#2d3548] space-y-4">
      <div className="flex items-center gap-2">
        <Grid3x3 size={16} className="text-[#6b9df5]" />
        <h5 className="text-sm font-bold text-[#e8ebf2]">Gruppo rack {group.prefix}</h5>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <ConfigField label="Prefix slot" value={group.prefix} readOnly />
        <ConfigField label="Slot totali" value={String(group.slotIds.length)} readOnly />
        <ConfigField label="File" value={String(group.rows)} readOnly />
        <ConfigField label="Colonne" value={String(group.cols)} readOnly />
        <ConfigField label="Livelli" value={String(group.levels)} readOnly />
        <ConfigField label="Distanza slot" value={gapM != null ? formatMetersIt(gapM) : '—'} readOnly />
      </div>

      <p className="text-[10px] font-mono text-[#6b9df5]">
        {formatDimensions(
          unitsToMeters(group.bounds.width, metersPerUnit),
          unitsToMeters(group.bounds.height, metersPerUnit),
        )}
        {' · '}
        {group.occupiedCount}/{group.slotIds.length} occupati
      </p>

      <div className="space-y-2 pt-2 border-t border-[#2d3548]">
        <p className="text-[10px] font-bold uppercase text-[#5c6478]">Duplica gruppo</p>
        <div className="grid grid-cols-2 gap-2">
          <NumField label="Offset X" value={dupOffsetX} onChange={setDupOffsetX} />
          <NumField label="Offset Y" value={dupOffsetY} onChange={setDupOffsetY} />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => onDuplicate({ offsetX: dupOffsetX, offsetY: dupOffsetY }))}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-[#222836] border border-[#2d3548] text-xs font-bold text-[#c5cad6] hover:border-[#3b6fd9]/50 disabled:opacity-50"
        >
          <Copy size={14} /> Duplica posizione
        </button>
      </div>

      <div className="space-y-2 pt-2 border-t border-[#2d3548]">
        <p className="text-[10px] font-bold uppercase text-[#5c6478]">Array rack</p>
        <div className="grid grid-cols-2 gap-2">
          <NumField label="Copie X" value={copiesX} onChange={setCopiesX} min={1} max={6} />
          <NumField label="Copie Y" value={copiesY} onChange={setCopiesY} min={1} max={6} />
          <NumField label="Spaz. X" value={spacingX} onChange={setSpacingX} />
          <NumField label="Spaz. Y" value={spacingY} onChange={setSpacingY} />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => onArray({ copiesX, copiesY, spacingX, spacingY }))}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-[#3b6fd9] text-white text-xs font-bold hover:bg-[#4c7fe8] disabled:opacity-50"
        >
          <Layers size={14} /> Genera array
        </button>
      </div>

      {onRegenerateRack && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(onRegenerateRack)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-[#222836] border border-[#3b6fd9]/40 text-xs font-bold text-[#6b9df5] hover:bg-[#3b6fd9]/10 disabled:opacity-50"
        >
          <Grid3x3 size={14} /> Rigenera rack
        </button>
      )}

      {onOpenWizard && (
        <button
          type="button"
          onClick={onOpenWizard}
          className="w-full py-2 text-xs font-semibold text-[#6b9df5] hover:underline"
        >
          Wizard rack avanzato
        </button>
      )}
    </div>
  );
};

function ConfigField({ label, value, readOnly }: { label: string; value: string; readOnly?: boolean }) {
  return (
    <label className={labelClass}>
      {label}
      <input className={fieldClass} value={value} readOnly={readOnly} />
    </label>
  );
}

function NumField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className={labelClass}>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className={fieldClass}
      />
    </label>
  );
}

function inferSlotGap(locations: MapLocation[], group: RackGroupInfo): number | null {
  const slots = group.slotIds
    .map((id) => locations.find((l) => l.id === id))
    .filter((l): l is MapLocation => !!l && l.x != null && l.width != null);
  if (slots.length < 2) return null;
  slots.sort((a, b) => a.x! - b.x! || a.y! - b.y!);
  let best: number | null = null;
  for (let i = 1; i < slots.length; i++) {
    const a = slots[i - 1];
    const b = slots[i];
    if (Math.abs(a.y! - b.y!) > 4) continue;
    const gap = b.x! - (a.x! + a.width!);
    if (gap >= 0 && (best == null || gap < best)) best = gap;
  }
  return best;
}

export function rackGroupForSlot(locations: MapLocation[], slot: MapLocation | null | undefined) {
  if (!slot) return null;
  const prefix = extractRackPrefix(slot.code);
  if (!prefix) return null;
  return detectRackGroup(locations, prefix);
}
