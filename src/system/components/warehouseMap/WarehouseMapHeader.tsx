import React, { useRef, useState, useEffect } from 'react';
import {
  MousePointer2,
  Hand,
  Square,
  Undo2,
  Redo2,
  Upload,
  Save,
  Layers,
  Type,
  Activity,
  Grid3x3,
  Route,
  Ruler,
  Keyboard,
  Trash2,
  Settings,
  Map,
  Minus,
  Plus,
  Maximize2,
  Magnet,
} from 'lucide-react';
import type { MapEditorSettings, MapTool } from '@cms/types/mapEditor';
import type { FloorStats, MapLayerVisibility } from '@cms/types/warehouseMap';
import { mapChromeToolBtn, mapToolBtnMuted, mapLayerChip } from './warehouseMapStyles';

export interface MapViewportControls {
  zoom: number;
  zoomIn: () => void;
  zoomOut: () => void;
  fitToView: () => void;
}

interface WarehouseMapHeaderProps {
  editMode: boolean;
  tool: MapTool;
  onToolChange: (t: MapTool) => void;
  layers: MapLayerVisibility;
  editorSettings?: MapEditorSettings;
  onToggleLayer: (k: keyof MapLayerVisibility) => void;
  onEditorSettingsChange?: (patch: Partial<MapEditorSettings>) => void;
  onSave: () => void;
  onUpload: () => void;
  onPublish?: () => void;
  onOpenRackWizard: () => void;
  hasPending: boolean;
  saving?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  stats?: FloorStats | null;
  floorName?: string;
  isDraft?: boolean;
  zoneCount?: number;
  unplacedCount?: number;
  anomalyCount?: number;
  extra?: React.ReactNode;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  hasSelection?: boolean;
  onDeleteSelection?: () => void;
  onShowKeyboardHelp?: () => void;
  viewportControls?: MapViewportControls | null;
}

const TOOLS: Array<{ id: MapTool; icon: React.ReactNode; label: string; title: string }> = [
  { id: 'select', icon: <MousePointer2 size={16} strokeWidth={2} />, label: 'Select', title: 'Seleziona (V)' },
  { id: 'pan', icon: <Hand size={16} strokeWidth={2} />, label: 'Pan', title: 'Pan (H)' },
  { id: 'zone', icon: <Square size={16} strokeWidth={2} />, label: 'Zone', title: 'Zona (Z)' },
  { id: 'rack', icon: <Grid3x3 size={16} strokeWidth={2} />, label: 'Rack', title: 'Rack (R)' },
  { id: 'corridor', icon: <Route size={16} strokeWidth={2} />, label: 'Corsia', title: 'Corsia (C)' },
  { id: 'measure', icon: <Ruler size={16} strokeWidth={2} />, label: 'Misura', title: 'Misura (M)' },
  { id: 'label', icon: <Type size={16} strokeWidth={2} />, label: 'Etichetta', title: 'Etichetta (L)' },
];

export const WarehouseMapHeader: React.FC<WarehouseMapHeaderProps> = ({
  editMode,
  tool,
  onToolChange,
  layers,
  editorSettings,
  onToggleLayer,
  onEditorSettingsChange,
  onSave,
  onUpload,
  onPublish,
  onOpenRackWizard,
  hasPending,
  saving,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  stats,
  floorName,
  isDraft,
  zoneCount = 0,
  unplacedCount = 0,
  anomalyCount = 0,
  extra,
  inspectorOpen,
  onToggleInspector,
  hasSelection,
  onDeleteSelection,
  onShowKeyboardHelp,
  viewportControls,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [settingsOpen]);

  const handleTool = (t: MapTool) => {
    if (t === 'rack') {
      onOpenRackWizard();
      return;
    }
    onToolChange(t);
  };

  return (
    <header className="shrink-0 border-b border-[#2d3548] bg-[#1a1f2b] z-20">
      <div className="flex items-center gap-3 px-4 py-2 overflow-x-auto">
        {editMode && (
          <>
            <div className="flex items-center gap-3 shrink-0 pr-3 border-r border-[#2d3548]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#3b6fd9] flex items-center justify-center text-white shadow-md shadow-black/25">
                  <Map size={16} />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm font-bold tracking-tight text-[#e8ebf2] leading-tight">Map Builder</h1>
                  {floorName && (
                    <p className="text-[10px] text-[#8b93a7] truncate max-w-[140px] xl:max-w-[200px]">
                      {floorName}
                      {isDraft && <span className="ml-1 text-[#c9a050]">· Bozza</span>}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-end gap-0.5 p-1 rounded-xl bg-[#13161f] border border-[#2d3548] shrink-0">
              {TOOLS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={mapChromeToolBtn(tool === t.id)}
                  onClick={() => handleTool(t.id)}
                  title={t.title}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-0.5 p-1 rounded-xl bg-[#13161f] border border-[#2d3548] shrink-0">
              <button
                type="button"
                disabled={!canUndo}
                className={`${mapToolBtnMuted(!canUndo)} !px-2.5 !py-2`}
                onClick={onUndo}
                title="Annulla (Ctrl+Z)"
              >
                <Undo2 size={15} />
              </button>
              <button
                type="button"
                disabled={!canRedo}
                className={`${mapToolBtnMuted(!canRedo)} !px-2.5 !py-2`}
                onClick={onRedo}
                title="Ripeti (Ctrl+Y)"
              >
                <Redo2 size={15} />
              </button>
            </div>

            {viewportControls && (
              <div className="flex items-center gap-0.5 p-1 rounded-xl bg-[#13161f] border border-[#2d3548] shrink-0">
                <button
                  type="button"
                  className={mapToolBtnMuted()}
                  onClick={viewportControls.fitToView}
                  title="Adatta vista"
                >
                  <Maximize2 size={14} />
                </button>
                <button type="button" className={mapToolBtnMuted()} onClick={viewportControls.zoomOut} title="Zoom −">
                  <Minus size={14} />
                </button>
                <span className="px-2 py-1 tabular-nums min-w-[3.25rem] text-center text-xs font-bold text-[#e8ebf2]">
                  {Math.round(viewportControls.zoom * 100)}%
                </span>
                <button type="button" className={mapToolBtnMuted()} onClick={viewportControls.zoomIn} title="Zoom +">
                  <Plus size={14} />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              <div className="relative" ref={settingsRef}>
                <button
                  type="button"
                  className={`${mapToolBtnMuted()} ${settingsOpen ? '!border-[#3b6fd9]/60 !text-[#e8ebf2]' : ''}`}
                  onClick={() => setSettingsOpen((v) => !v)}
                  title="Impostazioni editor"
                >
                  <Settings size={14} /> Impostazioni
                </button>
                {settingsOpen && (
                  <div className="absolute top-full right-0 mt-2 w-64 rounded-xl border border-[#2d3548] bg-[#1a1f2b] shadow-[0_12px_40px_rgba(0,0,0,0.45)] p-3 z-50">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6478] mb-2">Livelli mappa</p>
                    <div className="flex flex-wrap gap-1 mb-3">
                      <LayerChip active={layers.zones} onClick={() => onToggleLayer('zones')} icon={<Layers size={12} />} label="Aree" />
                      <LayerChip active={layers.labels} onClick={() => onToggleLayer('labels')} icon={<Type size={12} />} label="Etichette" />
                      <LayerChip active={layers.occupancy} onClick={() => onToggleLayer('occupancy')} label="Occ." />
                      <LayerChip active={layers.activity} onClick={() => onToggleLayer('activity')} icon={<Activity size={12} />} label="Attività" />
                      <LayerChip active={layers.grid} onClick={() => onToggleLayer('grid')} icon={<Grid3x3 size={12} />} label="Griglia" />
                    </div>
                    {editorSettings && onEditorSettingsChange && (
                      <>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6478] mb-2">Editor</p>
                        <button
                          type="button"
                          className={`w-full text-left mb-1 ${mapLayerChip(editorSettings.showAlignmentGuides)}`}
                          onClick={() => onEditorSettingsChange({ showAlignmentGuides: !editorSettings.showAlignmentGuides })}
                        >
                          <Magnet size={12} /> Guide allineamento
                        </button>
                        <label className="flex items-center justify-between text-xs text-[#8b93a7] mt-2">
                          Larghezza corsia
                          <select
                            className="rounded border border-[#2d3548] bg-[#13161f] text-[#e8ebf2] px-1.5 py-0.5 text-xs"
                            value={editorSettings.corridorWidth}
                            onChange={(e) => onEditorSettingsChange({ corridorWidth: Number(e.target.value) })}
                          >
                            {[32, 40, 48, 64, 80].map((w) => (
                              <option key={w} value={w}>{w}px</option>
                            ))}
                          </select>
                        </label>
                      </>
                    )}
                    {onShowKeyboardHelp && (
                      <button
                        type="button"
                        onClick={() => { onShowKeyboardHelp(); setSettingsOpen(false); }}
                        className="mt-3 w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-[#8b93a7] hover:bg-[#222836] hover:text-[#e8ebf2]"
                      >
                        <Keyboard size={14} /> Scorciatoie tastiera
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button type="button" className={mapToolBtnMuted()} onClick={onUpload} title="Carica planimetria">
                <Upload size={14} />
              </button>

              {extra}

              <button
                type="button"
                disabled={!hasPending || saving}
                onClick={onSave}
                className={`${mapToolBtnMuted()} ${hasPending ? '!bg-[#4caf82] !text-white !border-[#4caf82]' : ''} disabled:opacity-50`}
              >
                <Save size={14} /> {saving ? 'Salvo…' : hasPending ? 'Salva' : 'Salvato'}
              </button>

              {isDraft && onPublish && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3b6fd9] bg-[#3b6fd9] text-white text-xs font-semibold hover:bg-[#4c7fe8] shadow-sm"
                  onClick={onPublish}
                >
                  Pubblica
                </button>
              )}

              {hasSelection && onDeleteSelection && (
                <button
                  type="button"
                  onClick={onDeleteSelection}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#5c3030] bg-[#2a1f1f] text-[#e8a0a0] text-xs font-semibold hover:bg-[#3a2525] shrink-0"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </>
        )}

        {!editMode && stats && (
          <div className="flex items-center gap-3 ml-auto text-xs">
            {floorName && <span className="font-bold text-[#e8ebf2]">{floorName}</span>}
            <Stat value={stats.slotCount} label="slot" />
            <Stat value={stats.occupiedCount} label="occupati" />
          </div>
        )}

        <button
          type="button"
          onClick={onToggleInspector}
          className={`lg:hidden px-3 py-1.5 rounded-lg text-xs font-semibold border shrink-0 ${
            inspectorOpen ? 'bg-[#3b6fd9] text-white border-[#3b6fd9]' : 'bg-[#222836] border-[#2d3548] text-[#8b93a7]'
          }`}
        >
          Dettagli
        </button>
      </div>

      {editMode && stats && (
        <div className="flex flex-wrap items-center gap-3 px-4 py-1.5 border-t border-[#252b3a] bg-[#13161f]/60 text-[10px]">
          <Stat value={stats.slotCount} label="slot" />
          {unplacedCount > 0 && <Stat value={unplacedCount} label="da posizionare" warn />}
          <Stat value={stats.occupiedCount} label="occupati" />
          <Stat value={`${stats.utilizationPct ?? 0}%`} label="utilizzo" accent />
          {zoneCount > 0 && <Stat value={zoneCount} label="aree" muted />}
          {anomalyCount > 0 && <Stat value={anomalyCount} label="anomalie" warn />}
        </div>
      )}
    </header>
  );
};

function LayerChip({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon?: React.ReactNode; label: string }) {
  return (
    <button type="button" onClick={onClick} className={mapLayerChip(active)}>
      {icon} {label}
    </button>
  );
}

function Stat({ value, label, accent, muted, warn }: { value: string | number; label: string; accent?: boolean; muted?: boolean; warn?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 ${accent ? 'text-[#6b9df5]' : warn ? 'text-[#c9a050]' : muted ? 'text-[#5c6478]' : 'text-[#8b93a7]'}`}>
      <span className="font-bold text-[#e8ebf2]">{value}</span>
      {label}
    </span>
  );
}
