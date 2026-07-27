import React from 'react';
import { WarehouseMapSearchPanel } from './WarehouseMapSearchPanel';
import { WarehouseSlotDetailPanel } from './WarehouseSlotDetailPanel';
import { WarehouseMapHighlightBanner } from './WarehouseMapHighlightBanner';
import { WarehouseMapCanvas } from './WarehouseMapCanvas';
import { DEFAULT_EDITOR_SETTINGS, EMPTY_DRAWING_STATE } from '@cms/types/mapEditor';
import type { MapLocation, MapSearchResult, WarehouseFloor, WarehouseZone, MapLayerVisibility, MapSelection } from '@cms/types/warehouseMap';
import type { MapSearchHighlight } from '@cms/utils/warehouseMapSearch';
import { isMapSelected } from '@cms/types/warehouseMap';

interface WarehouseMapMobileViewProps {
  floor: WarehouseFloor;
  floorName?: string;
  zones: WarehouseZone[];
  locations: MapLocation[];
  layers: MapLayerVisibility;
  selection: MapSelection;
  selectedSlot?: MapLocation | null;
  highlightCode?: string | null;
  searchHighlight?: MapSearchHighlight | null;
  showHighlightBanner: boolean;
  searchBannerLabel?: string;
  flyTo?: { key?: number; x: number; y: number; width?: number; height?: number } | null;
  onSearchSelect: (r: MapSearchResult) => void;
  onSelect: (sel: MapSelection) => void;
  fitToViewKey?: string | number;
}

export const WarehouseMapMobileView: React.FC<WarehouseMapMobileViewProps> = ({
  floor,
  floorName,
  zones,
  locations,
  layers,
  selection,
  selectedSlot,
  highlightCode,
  searchHighlight,
  showHighlightBanner,
  searchBannerLabel,
  flyTo,
  onSearchSelect,
  onSelect,
  fitToViewKey,
}) => (
  <div className="flex flex-col flex-1 min-h-0 md:hidden bg-[#13161f] text-[#e8ebf2]">
    <div className="p-3 border-b border-[#2d3548] bg-[#1a1f2b] shrink-0">
      <WarehouseMapSearchPanel onSelectResult={onSearchSelect} />
    </div>
    <div className="relative flex-1 min-h-[50vh] bg-[#dfe2e8]">
      <WarehouseMapHighlightBanner
        code={highlightCode || ''}
        label={searchBannerLabel}
        visible={showHighlightBanner || !!searchBannerLabel}
      />
      <WarehouseMapCanvas
        floor={floor}
        zones={zones}
        locations={locations}
        editMode={false}
        tool="select"
        editorSettings={DEFAULT_EDITOR_SETTINGS}
        drawing={EMPTY_DRAWING_STATE}
        onDrawingChange={() => {}}
        activeGuides={[]}
        onGuidesChange={() => {}}
        layers={layers}
        selection={selection}
        highlightId={highlightCode}
        searchHighlight={searchHighlight}
        flyTo={flyTo}
        fitToViewKey={fitToViewKey}
        onSelect={onSelect}
        isSelected={isMapSelected}
        isElementLocked={() => false}
        onLocationCommit={() => {}}
        onZoneCommit={() => {}}
        onZonePersist={async () => {}}
        onCommitRotation={() => {}}
        onUpdateCorridorPath={() => {}}
        corridorVertexIndex={null}
        onCorridorVertexIndexChange={() => {}}
        onCreateZone={() => {}}
        onCreateCorridor={() => {}}
        onCreateLabel={() => {}}
        onDropLocation={() => {}}
        onEditorSettingsChange={() => {}}
        showSnapBar={false}
      />
    </div>
    {selectedSlot && (
      <div className="shrink-0 max-h-[40vh] overflow-y-auto p-4 border-t border-[#2d3548] bg-[#1a1f2b]">
        <WarehouseSlotDetailPanel
          slot={selectedSlot}
          floorName={floorName}
          onOpenScanner={() => { window.location.href = '/?tab=warehouse'; }}
          compact
        />
      </div>
    )}
  </div>
);
