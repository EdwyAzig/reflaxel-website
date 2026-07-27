import React from 'react';
import {
  ChevronLeft,
  Grid3x3,
  Hand,
  MousePointer2,
  PanelRight,
  Redo2,
  Ruler,
  Save,
  Undo2,
} from 'lucide-react';
import { WarehouseMapSearchPanel } from './WarehouseMapSearchPanel';
import { WarehouseMapHighlightBanner } from './WarehouseMapHighlightBanner';
import { WarehouseMapCanvas } from './WarehouseMapCanvas';
import { MAP_CHROME } from './mapEditorTheme';
import type { MapEditorDrawingState, MapEditorSettings, MapTool } from '@cms/types/mapEditor';
import type {
  MapLocation,
  MapSearchResult,
  MapLayerVisibility,
  MapSelection,
  WarehouseFloor,
  WarehouseZone,
} from '@cms/types/warehouseMap';
import type { MapSearchHighlight } from '@cms/utils/warehouseMapSearch';
import { isMapSelected } from '@cms/types/warehouseMap';

interface WarehouseMapCompactEditorProps {
  floor: WarehouseFloor;
  floorName?: string;
  zones: WarehouseZone[];
  locations: MapLocation[];
  layers: MapLayerVisibility;
  selection: MapSelection;
  selectedZone?: WarehouseZone | null;
  selectedSlot?: MapLocation | null;
  tool: MapTool;
  onToolChange: (tool: MapTool) => void;
  drawing: MapEditorDrawingState;
  onDrawingChange: (patch: Partial<MapEditorDrawingState>) => void;
  editorSettings: MapEditorSettings;
  onEditorSettingsChange: (patch: Partial<MapEditorSettings>) => void;
  highlightCode?: string | null;
  searchHighlight?: MapSearchHighlight | null;
  showHighlightBanner: boolean;
  searchBannerLabel?: string;
  flyTo?: { key?: number; x: number; y: number; width?: number; height?: number } | null;
  fitToViewKey?: string | number;
  onSearchSelect: (r: MapSearchResult) => void;
  onSelect: (sel: MapSelection) => void;
  onLocationCommit: (id: string, before: Partial<MapLocation>, after: Partial<MapLocation>) => void;
  onZoneCommit: (id: string, before: Partial<WarehouseZone>, after: Partial<WarehouseZone>) => void;
  onZonePersist: (zone: WarehouseZone) => void;
  onCommitRotation: (
    item: import('@cms/types/warehouseMap').MapSelectionItem,
    before: number | null | undefined,
    after: number,
  ) => void;
  onDeleteSelection?: () => void;
  onUnplaceSlot?: () => void;
  isElementLocked: (kind: 'zone' | 'slot', id: string) => boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  saving?: boolean;
  hasPending?: boolean;
  onNavigate?: (tab: string) => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
  inspectorPanel: React.ReactNode;
  onOpenRackWizard?: () => void;
}

const toolBtn = (active: boolean) =>
  `p-2.5 rounded-lg border transition-colors ${
    active
      ? 'bg-[#3b6fd9]/20 border-[#3b6fd9]/50 text-[#6b9df5]'
      : 'bg-[#222836] border-[#2d3548] text-[#8b93a7] hover:text-[#e8ebf2]'
  }`;

export const WarehouseMapCompactEditor: React.FC<WarehouseMapCompactEditorProps> = ({
  floor,
  floorName,
  zones,
  locations,
  layers,
  selection,
  selectedZone,
  selectedSlot,
  tool,
  onToolChange,
  drawing,
  onDrawingChange,
  editorSettings,
  onEditorSettingsChange,
  highlightCode,
  searchHighlight,
  showHighlightBanner,
  searchBannerLabel,
  flyTo,
  fitToViewKey,
  onSearchSelect,
  onSelect,
  onLocationCommit,
  onZoneCommit,
  onZonePersist,
  onCommitRotation,
  onDeleteSelection,
  onUnplaceSlot,
  isElementLocked,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  saving,
  hasPending,
  onNavigate,
  inspectorOpen,
  onToggleInspector,
  inspectorPanel,
  onOpenRackWizard,
}) => (
  <div className="flex flex-col h-full overflow-hidden" style={{ background: MAP_CHROME.shell, color: MAP_CHROME.text }}>
    <header className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-[#2d3548] bg-[#1a1f2b]">
      <button
        type="button"
        onClick={() => onNavigate?.('dashboard')}
        className="p-2 -ml-1 text-[#8b93a7] hover:text-[#e8ebf2]"
        aria-label="Indietro"
      >
        <ChevronLeft size={22} />
      </button>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-[#5c6478] font-semibold uppercase tracking-wide">Map Builder</p>
        <p className="text-sm font-bold truncate">{floorName ?? floor.name}</p>
      </div>
      <button
        type="button"
        disabled={!canUndo}
        onClick={onUndo}
        className="p-2 rounded-lg text-[#8b93a7] disabled:opacity-30 hover:text-[#e8ebf2]"
        aria-label="Annulla"
      >
        <Undo2 size={18} />
      </button>
      <button
        type="button"
        disabled={!canRedo}
        onClick={onRedo}
        className="p-2 rounded-lg text-[#8b93a7] disabled:opacity-30 hover:text-[#e8ebf2]"
        aria-label="Ripeti"
      >
        <Redo2 size={18} />
      </button>
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold ${
          hasPending ? 'bg-[#3b6fd9] text-white' : 'bg-[#222836] border border-[#2d3548] text-[#c5cad6]'
        } disabled:opacity-50`}
      >
        <Save size={14} />
        {saving ? '…' : 'Salva'}
      </button>
    </header>

    <div className="shrink-0 px-3 py-2 border-b border-[#2d3548] bg-[#1a1f2b]">
      <WarehouseMapSearchPanel onSelectResult={onSearchSelect} />
    </div>

    <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-[#2d3548] bg-[#1a1f2b]">
      <button type="button" className={toolBtn(tool === 'select')} onClick={() => onToolChange('select')} aria-label="Seleziona">
        <MousePointer2 size={18} />
      </button>
      <button type="button" className={toolBtn(tool === 'pan')} onClick={() => onToolChange('pan')} aria-label="Pan">
        <Hand size={18} />
      </button>
      <button type="button" className={toolBtn(tool === 'measure')} onClick={() => onToolChange('measure')} aria-label="Misura">
        <Ruler size={18} />
      </button>
      {onOpenRackWizard && (
        <button type="button" className={toolBtn(false)} onClick={onOpenRackWizard} aria-label="Rack">
          <Grid3x3 size={18} />
        </button>
      )}
      <div className="flex-1" />
      <button
        type="button"
        onClick={onToggleInspector}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border ${
          inspectorOpen
            ? 'bg-[#3b6fd9]/20 border-[#3b6fd9]/50 text-[#6b9df5]'
            : 'bg-[#222836] border-[#2d3548] text-[#c5cad6]'
        }`}
      >
        <PanelRight size={14} />
        Inspector
      </button>
    </div>

    <div className="relative flex-1 min-h-0 bg-[#dfe2e8]">
      <WarehouseMapHighlightBanner
        code={highlightCode || ''}
        label={searchBannerLabel}
        visible={showHighlightBanner || !!searchBannerLabel}
      />
      <WarehouseMapCanvas
        floor={floor}
        zones={zones}
        locations={locations}
        editMode
        tool={tool}
        editorSettings={editorSettings}
        drawing={drawing}
        onDrawingChange={onDrawingChange}
        activeGuides={[]}
        onGuidesChange={() => {}}
        layers={layers}
        selection={selection}
        highlightId={highlightCode}
        searchHighlight={searchHighlight}
        flyTo={flyTo}
        fitToViewKey={fitToViewKey}
        metersPerUnit={floor.metersPerUnit}
        selectedZone={selectedZone}
        selectedSlot={selectedSlot}
        onDeleteSelection={onDeleteSelection}
        onUnplaceSlot={onUnplaceSlot}
        onSelect={onSelect}
        onLocationCommit={onLocationCommit}
        onZoneCommit={onZoneCommit}
        onZonePersist={onZonePersist}
        onCommitRotation={onCommitRotation}
        onUpdateCorridorPath={() => {}}
        corridorVertexIndex={null}
        onCorridorVertexIndexChange={() => {}}
        isSelected={isMapSelected}
        isElementLocked={isElementLocked}
        onCreateZone={() => {}}
        onCreateCorridor={() => {}}
        onCreateLabel={() => {}}
        onDropLocation={() => {}}
        onEditorSettingsChange={onEditorSettingsChange}
        showSnapBar={false}
      />
    </div>

    {inspectorOpen && (
      <div className="shrink-0 max-h-[55vh] overflow-y-auto border-t border-[#2d3548] bg-[#1a1f2b] shadow-[0_-8px_24px_rgba(0,0,0,0.35)]">
        {inspectorPanel}
      </div>
    )}
  </div>
);
