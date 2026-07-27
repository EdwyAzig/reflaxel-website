import React from 'react';
import { Magnet, Ruler } from 'lucide-react';
import type { MapEditorSettings } from '@cms/types/mapEditor';
import { mapFloatingPanel, mapToolBtn, mapToolBtnMuted } from './warehouseMapStyles';

interface MapEditorSnapBarProps {
  settings: MapEditorSettings;
  gridSize: number;
  onChange: (patch: Partial<MapEditorSettings>) => void;
  onGridSizeChange?: (size: number) => void;
}

export const MapEditorSnapBar: React.FC<MapEditorSnapBarProps> = ({
  settings,
  gridSize,
  onChange,
  onGridSizeChange,
}) => (
  <div className={`absolute bottom-4 left-4 flex flex-wrap items-center gap-2 px-2.5 py-1.5 text-xs z-10 ${mapFloatingPanel()}`}>
    <button
      type="button"
      className={mapToolBtn(settings.snapEnabled)}
      onClick={() => onChange({ snapEnabled: !settings.snapEnabled })}
      title="Snap alla griglia (S)"
    >
      <Magnet size={14} /> Snap
    </button>
    <button
      type="button"
      className={mapToolBtn(settings.showAlignmentGuides)}
      onClick={() => onChange({ showAlignmentGuides: !settings.showAlignmentGuides })}
      title="Guide allineamento"
    >
      <Ruler size={14} /> Guide
    </button>
    <label className="inline-flex items-center gap-1.5 text-[#8b93a7] font-semibold">
      Griglia
      <select
        className="rounded border border-[#2d3548] bg-[#13161f] text-[#e8ebf2] px-1.5 py-0.5 text-xs font-mono"
        value={gridSize}
        onChange={(e) => onGridSizeChange?.(Number(e.target.value))}
      >
        {[10, 20, 40, 50].map((g) => (
          <option key={g} value={g}>{g}</option>
        ))}
      </select>
    </label>
    <label className="inline-flex items-center gap-1.5 text-[#8b93a7] font-semibold">
      Corsia
      <select
        className="rounded border border-[#2d3548] bg-[#13161f] text-[#e8ebf2] px-1.5 py-0.5 text-xs font-mono"
        value={settings.corridorWidth}
        onChange={(e) => onChange({ corridorWidth: Number(e.target.value) })}
      >
        {[32, 40, 48, 64, 80].map((w) => (
          <option key={w} value={w}>{w}px</option>
        ))}
      </select>
    </label>
  </div>
);
