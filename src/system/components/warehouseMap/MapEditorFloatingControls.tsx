import React from 'react';
import { Grid3x3, Magnet, Tag } from 'lucide-react';
import type { MapEditorSettings } from '@cms/types/mapEditor';
import type { MapLayerVisibility } from '@cms/types/warehouseMap';
import { mapFloatingPanel, mapToolBtn } from './warehouseMapStyles';

interface MapEditorFloatingControlsProps {
  settings: MapEditorSettings;
  layers: MapLayerVisibility;
  gridSize: number;
  onSettingsChange: (patch: Partial<MapEditorSettings>) => void;
  onToggleLayer: (key: keyof MapLayerVisibility) => void;
  onGridSizeChange?: (size: number) => void;
}

export const MapEditorFloatingControls: React.FC<MapEditorFloatingControlsProps> = ({
  settings,
  layers,
  gridSize,
  onSettingsChange,
  onToggleLayer,
  onGridSizeChange,
}) => (
  <div
    className={`absolute bottom-5 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 px-3 py-2 text-xs z-20 ${mapFloatingPanel()}`}
  >
    <button
      type="button"
      className={mapToolBtn(settings.snapEnabled)}
      onClick={() => onSettingsChange({ snapEnabled: !settings.snapEnabled })}
      title="Snap alla griglia (S)"
    >
      <Magnet size={14} /> Snap
    </button>
    <button
      type="button"
      className={mapToolBtn(layers.grid)}
      onClick={() => onToggleLayer('grid')}
      title="Mostra/nascondi griglia"
    >
      <Grid3x3 size={14} /> Griglia
    </button>
    <label className="inline-flex items-center gap-1.5 text-[#8b93a7] font-semibold">
      Passo
      <select
        className="rounded-lg border border-[#2d3548] bg-[#13161f] text-[#e8ebf2] px-2 py-1 text-xs font-mono outline-none focus:border-[#3b6fd9]/60"
        value={gridSize}
        onChange={(e) => onGridSizeChange?.(Number(e.target.value))}
      >
        {[10, 20, 40, 50].map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
    </label>
    <button
      type="button"
      className={mapToolBtn(layers.labels)}
      onClick={() => onToggleLayer('labels')}
      title="Mostra/nascondi etichette slot"
    >
      <Tag size={14} /> Etichette
    </button>
  </div>
);
