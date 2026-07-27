import React, { useEffect, useMemo, useState } from 'react';
import { X, Grid3x3, MapPin, RefreshCw } from 'lucide-react';
import type { RackGeneratePayload } from '@cms/types/warehouseMap';
import { formatDimensions, metersToUnits, unitsToMeters } from '@cms/utils/warehouseMapScale';
import { buildRackSlotSpecs, formatRackSlotCode, suggestNextRackPrefix } from '@cms/utils/mapEditor';
import { MAP_CHROME } from './mapEditorTheme';

export interface RackWizardInitial {
  prefix?: string;
  rows?: number;
  cols?: number;
  levels?: number;
  binsPerLevel?: number;
  startX?: number;
  startY?: number;
  bayWidthM?: number;
  bayDepthM?: number;
  gapM?: number;
}

interface WarehouseRackWizardProps {
  floorId: string;
  open: boolean;
  metersPerUnit?: number | null;
  defaultStart?: { x: number; y: number };
  initial?: RackWizardInitial;
  regenerate?: boolean;
  existingCodes?: string[];
  onClose: () => void;
  onGenerate: (payload: RackGeneratePayload) => Promise<unknown>;
}

export const WarehouseRackWizard: React.FC<WarehouseRackWizardProps> = ({
  floorId,
  open,
  metersPerUnit,
  defaultStart,
  initial,
  regenerate = false,
  existingCodes = [],
  onClose,
  onGenerate,
}) => {
  const [prefix, setPrefix] = useState('A');
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(6);
  const [levels, setLevels] = useState(1);
  const [binsPerLevel, setBinsPerLevel] = useState(1);
  const [bayWidthM, setBayWidthM] = useState(0.8);
  const [bayDepthM, setBayDepthM] = useState(0.5);
  const [gapM, setGapM] = useState(0.05);
  const [startX, setStartX] = useState(defaultStart?.x ?? 80);
  const [startY, setStartY] = useState(defaultStart?.y ?? 80);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPrefix(initial?.prefix ?? suggestNextRackPrefix(existingCodes));
    setRows(initial?.rows ?? 2);
    setCols(initial?.cols ?? 6);
    setLevels(initial?.levels ?? 1);
    setBinsPerLevel(initial?.binsPerLevel ?? 1);
    setBayWidthM(initial?.bayWidthM ?? 0.8);
    setBayDepthM(initial?.bayDepthM ?? 0.5);
    setGapM(initial?.gapM ?? 0.05);
    setStartX(initial?.startX ?? defaultStart?.x ?? 80);
    setStartY(initial?.startY ?? defaultStart?.y ?? 80);
  }, [open, existingCodes, defaultStart, initial]);

  const slotW = metersToUnits(bayWidthM, metersPerUnit);
  const slotH = metersToUnits(bayDepthM, metersPerUnit);
  const gap = metersToUnits(gapM, metersPerUnit);
  const total = rows * cols * levels * binsPerLevel;

  const preview = useMemo(() => {
    const clean = prefix.trim().toUpperCase() || 'A';
    const codes: string[] = [];
    let idx = 0;
    for (let r = 0; r < rows && codes.length < 6; r++) {
      for (let c = 0; c < cols && codes.length < 6; c++) {
        idx += 1;
        codes.push(formatRackSlotCode(clean, idx));
      }
    }
    return codes;
  }, [prefix, rows, cols]);

  const specs = useMemo(
    () =>
      buildRackSlotSpecs({
        prefix: prefix.trim().toUpperCase() || 'A',
        rows,
        cols,
        levels,
        binsPerLevel,
        startX,
        startY,
        slotWidth: slotW,
        slotHeight: slotH,
        gap,
      }),
    [prefix, rows, cols, levels, binsPerLevel, startX, startY, slotW, slotH, gap],
  );

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onGenerate({
        floorId,
        prefix: prefix.trim().toUpperCase(),
        rows,
        cols,
        levels,
        binsPerLevel,
        startX,
        startY,
        slotWidth: slotW,
        slotHeight: slotH,
        gap,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const footprintW = cols * slotW + (cols - 1) * gap;
  const footprintH = rows * slotH + (rows - 1) * gap;
  const last = specs[specs.length - 1];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div
        className="w-full max-w-lg rounded-2xl border shadow-2xl max-h-[90vh] overflow-y-auto"
        style={{ background: MAP_CHROME.panel, borderColor: MAP_CHROME.border }}
      >
        <div
          className="flex items-center justify-between p-4 border-b sticky top-0"
          style={{ borderColor: MAP_CHROME.border, background: MAP_CHROME.panel }}
        >
          <h3 className="font-black flex items-center gap-2" style={{ color: MAP_CHROME.text }}>
            {regenerate ? (
              <RefreshCw size={18} className="text-[#6b9df5]" />
            ) : (
              <Grid3x3 size={18} className="text-[#6b9df5]" />
            )}
            {regenerate ? 'Rigenera rack' : 'Generatore rack'}
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[#222836] text-[#8b93a7]">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {regenerate && (
            <p className="text-xs rounded-lg px-3 py-2 border border-[#c9a050]/30 bg-[#c9a050]/10 text-[#e8c878]">
              Modifica file/colonne e rigenera: gli slot esistenti con lo stesso prefisso verranno riposizionati.
            </p>
          )}

          <Field
            label="Prefisso gruppo"
            value={prefix}
            onChange={setPrefix}
            placeholder="A, B, GRES"
            hint="Codici slot: A-01, A-02, B-01…"
            readOnly={regenerate}
          />

          <div className="grid grid-cols-2 gap-3">
            <Field label="Righe" value={String(rows)} onChange={(v) => setRows(Math.max(1, Number(v) || 1))} type="number" />
            <Field label="Colonne" value={String(cols)} onChange={(v) => setCols(Math.max(1, Number(v) || 1))} type="number" />
            <Field label="Livelli" value={String(levels)} onChange={(v) => setLevels(Math.max(1, Number(v) || 1))} type="number" />
            <Field label="Bin / livello" value={String(binsPerLevel)} onChange={(v) => setBinsPerLevel(Math.max(1, Number(v) || 1))} type="number" />
          </div>

          <div className="rounded-xl border p-3 space-y-2" style={{ borderColor: MAP_CHROME.border, background: MAP_CHROME.panelElevated }}>
            <p className="text-xs font-bold uppercase" style={{ color: MAP_CHROME.textMuted }}>Dimensioni slot</p>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Larghezza (m)" value={String(bayWidthM)} onChange={(v) => setBayWidthM(Number(v) || 0.5)} type="number" />
              <Field label="Profondità (m)" value={String(bayDepthM)} onChange={(v) => setBayDepthM(Number(v) || 0.4)} type="number" />
              <Field label="Gap (m)" value={String(gapM)} onChange={(v) => setGapM(Number(v) || 0.05)} type="number" />
            </div>
            <p className="text-xs" style={{ color: MAP_CHROME.textDim }}>
              Footprint: {formatDimensions(bayWidthM * cols + gapM * (cols - 1), bayDepthM * rows + gapM * (rows - 1))}
              {' · '}
              {slotW}×{slotH} unità · gap {gap}
            </p>
          </div>

          <div className="rounded-xl border p-3 space-y-2" style={{ borderColor: MAP_CHROME.border }}>
            <p className="text-xs font-bold uppercase flex items-center gap-1" style={{ color: MAP_CHROME.textMuted }}>
              <MapPin size={12} /> Posizione iniziale
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="X" value={String(Math.round(startX))} onChange={(v) => setStartX(Number(v) || 0)} type="number" />
              <Field label="Y" value={String(Math.round(startY))} onChange={(v) => setStartY(Number(v) || 0)} type="number" />
            </div>
            {metersPerUnit && (
              <p className="text-[10px]" style={{ color: MAP_CHROME.textDim }}>
                ≈ {formatDimensions(unitsToMeters(startX, metersPerUnit), unitsToMeters(startY, metersPerUnit))} dall&apos;origine
              </p>
            )}
          </div>

          <div className="rounded-xl border border-dashed p-3" style={{ borderColor: '#3b6fd9', background: 'rgba(59, 111, 217, 0.08)' }}>
            <p className="text-xs font-bold text-[#6b9df5] mb-1">Anteprima codici</p>
            <p className="text-[10px] font-mono text-[#8baff5] leading-relaxed">
              {preview.join(' · ')}
              {total > preview.length ? ` … ${formatRackSlotCode(prefix.trim().toUpperCase() || 'A', total)}` : ''}
            </p>
            <p className="text-xs mt-2" style={{ color: MAP_CHROME.textMuted }}>
              Gruppo <strong style={{ color: MAP_CHROME.text }}>{prefix.trim().toUpperCase() || 'A'}</strong> — <strong style={{ color: MAP_CHROME.text }}>{total}</strong> slot
              {' · '}
              {Math.round(footprintW)}×{Math.round(footprintH)} unità
              {last ? ` · ultimo: ${last.code}` : ''}
            </p>
          </div>

          <button
            type="submit"
            disabled={busy || !prefix.trim()}
            className="w-full py-3 rounded-xl bg-[#3b6fd9] text-white font-bold disabled:opacity-50 hover:bg-[#4c7fe8]"
          >
            {busy ? 'Generazione…' : regenerate ? `Rigenera gruppo (${total} slot)` : `Genera gruppo rack (${total} slot)`}
          </button>
        </form>
      </div>
    </div>
  );
};

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  hint,
  readOnly,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  hint?: string;
  readOnly?: boolean;
}) {
  return (
    <label className="block text-xs font-bold" style={{ color: MAP_CHROME.textDim }}>
      {label}
      <input
        type={type}
        step={type === 'number' ? 'any' : undefined}
        value={value}
        readOnly={readOnly}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-3 py-2 rounded-lg border text-sm font-normal outline-none focus:border-[#3b6fd9]/60 disabled:opacity-70"
        style={{
          borderColor: MAP_CHROME.border,
          background: readOnly ? MAP_CHROME.shell : MAP_CHROME.panelElevated,
          color: MAP_CHROME.text,
        }}
      />
      {hint && <span className="block text-[10px] font-normal mt-0.5" style={{ color: MAP_CHROME.textDim }}>{hint}</span>}
    </label>
  );
}
