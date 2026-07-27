import React, { useEffect, useState } from 'react';
import { Maximize2, Ruler, Upload } from 'lucide-react';
import type { MapEditorSettings } from '@cms/types/mapEditor';
import { mapToolBtnMuted } from './warehouseMapStyles';

interface MapEditorBackgroundControlsProps {
  settings: MapEditorSettings;
  hasBackground: boolean;
  onChange: (patch: Partial<MapEditorSettings>) => void;
  onUpload?: () => void;
  onReupload?: () => void;
  onClear?: () => void;
  onFitToBackground?: () => void;
  onCalibrate?: () => void;
  calibrating?: boolean;
  metersPerUnit?: number | null;
}

export const MapEditorBackgroundControls: React.FC<MapEditorBackgroundControlsProps> = ({
  settings,
  hasBackground,
  onChange,
  onUpload,
  onReupload,
  onClear,
  onFitToBackground,
  onCalibrate,
  calibrating,
  metersPerUnit,
}) => {
  const [showPanel, setShowPanel] = useState(hasBackground);

  useEffect(() => {
    if (hasBackground) setShowPanel(true);
  }, [hasBackground]);

  if (!hasBackground) {
    return (
      <button type="button" className={mapToolBtnMuted()} onClick={onUpload} title="Carica planimetria">
        <Upload size={15} /> Planimetria
      </button>
    );
  }

  if (!showPanel) {
    return (
      <button type="button" className={mapToolBtnMuted()} onClick={() => setShowPanel(true)} title="Planimetria">
        Planimetria
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs max-w-[520px]">
      <span className="font-bold text-slate-500 uppercase tracking-wide">Planimetria</span>
      <label className="inline-flex items-center gap-2 text-slate-600">
        Opacità
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={settings.backgroundOpacity}
          onChange={(e) => onChange({ backgroundOpacity: Number(e.target.value) })}
          className="w-20 accent-indigo-600"
        />
        <span className="tabular-nums w-8">{Math.round(settings.backgroundOpacity * 100)}%</span>
      </label>
      <button
        type="button"
        className={mapToolBtnMuted(settings.backgroundLocked)}
        onClick={() => onChange({ backgroundLocked: !settings.backgroundLocked })}
        title={settings.backgroundLocked ? 'Sblocca — trascina planimetria' : 'Blocca planimetria'}
      >
        {settings.backgroundLocked ? 'Bloccata' : 'Sbloccata'}
      </button>
      {onFitToBackground && (
        <button type="button" className={mapToolBtnMuted()} onClick={onFitToBackground} title="Adatta piano all'immagine">
          <Maximize2 size={14} /> Fit
        </button>
      )}
      {onCalibrate && (
        <button
          type="button"
          className={`${mapToolBtnMuted()} ${calibrating ? '!bg-sky-100 !border-sky-400' : ''}`}
          onClick={onCalibrate}
          title="Calibra scala con 2 punti"
        >
          <Ruler size={14} />
          {metersPerUnit ? `${(metersPerUnit * 1000).toFixed(1)} mm/u` : 'Scala'}
        </button>
      )}
      {onReupload && (
        <button type="button" className={mapToolBtnMuted()} onClick={onReupload}>
          Sostituisci
        </button>
      )}
      {onClear && (
        <button type="button" className={mapToolBtnMuted()} onClick={onClear}>
          Rimuovi
        </button>
      )}
    </div>
  );
};
