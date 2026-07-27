import React, { useMemo, useRef, useState, useEffect } from 'react';
import { ChevronLeft, Loader2, Map } from 'lucide-react';
import { isWorkerRole } from '@cms/components/permissions';
import { isMobileViewport } from '@cms/utils/mobileBreakpoint';
import { useWarehouseMap } from '@cms/hooks/useWarehouseMap';
import { useMapEditorState } from '@cms/hooks/useMapEditorState';
import { computeFloorStatsFromLocations } from '@cms/utils/warehouseMapView';
import { WarehouseMapHeader, type MapViewportControls } from '@cms/components/warehouseMap/WarehouseMapHeader';
import { WarehouseMapLeftRail } from '@cms/components/warehouseMap/WarehouseMapLeftRail';
import { WarehouseMapInspector } from '@cms/components/warehouseMap/WarehouseMapInspector';
import { WarehouseMapCanvas } from '@cms/components/warehouseMap/WarehouseMapCanvas';
import { WarehouseMapMobileView } from '@cms/components/warehouseMap/WarehouseMapMobileView';
import { WarehouseMapCompactEditor } from '@cms/components/warehouseMap/WarehouseMapCompactEditor';
import { MapEditorBackgroundControls } from '@cms/components/warehouseMap/MapEditorBackgroundControls';
import { useBackgroundImageState } from '@cms/components/warehouseMap/MapEditorBackground';
import { WarehouseMapHighlightBanner } from '@cms/components/warehouseMap/WarehouseMapHighlightBanner';
import { WarehouseMapOpsBanner } from '@cms/components/warehouseMap/WarehouseMapOpsBanner';
import { WarehouseRackWizard, type RackWizardInitial } from '@cms/components/warehouseMap/WarehouseRackWizard';
import { WarehouseScaleCalibrator } from '@cms/components/warehouseMap/WarehouseScaleCalibrator';
import { WarehouseMapExportButton } from '@cms/components/warehouseMap/WarehouseMapExport';
import { WarehouseMapOnboarding, shouldShowMapOnboarding } from '@cms/components/warehouseMap/WarehouseMapOnboarding';
import { WarehouseCustomAssetWizard } from '@cms/components/warehouseMap/WarehouseCustomAssetWizard';
import { MapEditorConfirmDialog } from '@cms/components/warehouseMap/MapEditorConfirmDialog';
import { MapEditorKeyboardHelp } from '@cms/components/warehouseMap/MapEditorKeyboardHelp';
import { useConfirmDialog } from '@cms/hooks/useConfirmDialog';
import { useMapEditorKeyboard } from '@cms/hooks/useMapEditorKeyboard';
import type { MapSearchResult } from '@cms/types/warehouseMap';
import { selectionItems, selectionPrimary, toggleMultiSelection, isMapSelected } from '@cms/types/warehouseMap';
import type { WarehouseMapAsset } from '@cms/types/warehouseAssets';
import { getAssetById } from '@cms/data/warehouseAssetLibrary';
import { rackGroupForSlot } from '@cms/components/warehouseMap/InspectorRackGroupPanel';
import { useMapGeometryClipboard } from '@cms/hooks/useMapGeometryClipboard';
import { useElementLocks } from '@cms/hooks/useElementLocks';
import { MapEditorAlignToolbar } from '@cms/components/warehouseMap/MapEditorAlignToolbar';
import { corridorPath, corridorWidth, getZoneMetadata, isCorridorZone, isSlotOccupied } from '@cms/utils/mapEditor';
import { resolveLocationHighlight, resolveSearchNavigation, type MapSearchHighlight } from '@cms/utils/warehouseMapSearch';
import type { AlignMode, DistributeMode, RackArrayOptions, RackDuplicateOptions } from '@cms/types/mapEditor';
import { unitsToMeters } from '@cms/utils/warehouseMapScale';

interface WarehouseMapProps {
  userRole?: string;
  highlightParam?: string | null;
  onNavigate?: (tab: string) => void;
}

export const WarehouseMap: React.FC<WarehouseMapProps> = ({ userRole, highlightParam, onNavigate }) => {
  const editMode = !isWorkerRole(userRole);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [flyTo, setFlyTo] = useState<{ key: number; x: number; y: number; width?: number; height?: number } | null>(null);
  const [searchHighlight, setSearchHighlight] = useState<MapSearchHighlight | null>(null);
  const [searchBanner, setSearchBanner] = useState<{ visible: boolean; label?: string }>({ visible: false });
  const [dragLocationId, setDragLocationId] = useState<string | null>(null);
  const [rackWizardOpen, setRackWizardOpen] = useState(false);
  const [rackWizardInitial, setRackWizardInitial] = useState<RackWizardInitial | undefined>();
  const [rackWizardRegenerate, setRackWizardRegenerate] = useState(false);
  const [customWizardOpen, setCustomWizardOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showHighlightBanner, setShowHighlightBanner] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [keyboardHelpOpen, setKeyboardHelpOpen] = useState(false);
  const [viewportControls, setViewportControls] = useState<MapViewportControls | null>(null);
  const [isMobile, setIsMobile] = useState(isMobileViewport());
  const { confirm, pending, confirmPending, cancelPending } = useConfirmDialog();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (editMode && shouldShowMapOnboarding()) setShowOnboarding(true);
  }, [editMode]);

  const highlightId = useMemo(() => {
    if (!highlightParam) return null;
    return highlightParam.replace(/^LOC:/i, '').trim().toUpperCase() || null;
  }, [highlightParam]);

  const map = useWarehouseMap({ editMode, highlightId });
  const editor = useMapEditorState('select');
  const clipboard = useMapGeometryClipboard();
  const elementLocks = useElementLocks({
    zones: map.floorZones,
    locations: map.floorLocations,
    persistZone: map.persistZone,
  });
  const [corridorVertexIndex, setCorridorVertexIndex] = useState<number | null>(null);

  const primarySelection = selectionPrimary(map.selection);
  const selectedZone = primarySelection?.kind === 'zone'
    ? map.floorZones.find((z) => z.id === primarySelection.id) ?? null
    : null;

  const selectedSlot = primarySelection?.kind === 'slot'
    ? map.floorLocations.find((l) => l.id === primarySelection.id)
      ?? map.mapData?.locations.find((l) => l.id === primarySelection.id)
      ?? null
    : null;

  const selectionCount = selectionItems(map.selection).length;

  const resolvedHighlight = useMemo(() => {
    if (!highlightId || !map.mapData) return highlightId;
    const byCode = map.mapData.locations.find((l) => l.code === highlightId);
    return byCode?.id || highlightId;
  }, [highlightId, map.mapData]);

  useEffect(() => {
    if (!highlightId) return;
    setShowHighlightBanner(true);
    const t = setTimeout(() => setShowHighlightBanner(false), 4000);
    return () => clearTimeout(t);
  }, [highlightId]);

  useEffect(() => {
    if (!highlightId || !map.mapData) return;
    const nav = resolveLocationHighlight(highlightId, map.mapData);
    if (!nav) return;
    if (nav.floorId) map.setActiveFloorId(nav.floorId);
    if (nav.flyTo) {
      setFlyTo({ key: Date.now(), ...nav.flyTo });
    }
    if (nav.selection) map.setSelection(nav.selection);
    if (nav.highlight) setSearchHighlight(nav.highlight);
  }, [highlightId, map.mapData]);

  useEffect(() => {
    if (!searchHighlight) return;
    const t = setTimeout(() => setSearchHighlight(null), 4000);
    return () => clearTimeout(t);
  }, [searchHighlight]);

  useEffect(() => {
    if (selectedZone || selectedSlot) setInspectorOpen(true);
  }, [selectedZone, selectedSlot]);

  const handleDeleteSelection = async () => {
    if (!map.selection) return;
    const items = selectionItems(map.selection);
    if (items.some((item) => elementLocks.isLocked(item))) {
      window.alert('Uno o più elementi selezionati sono bloccati. Sbloccali prima di eliminare.');
      return;
    }
    const isSlot = primarySelection?.kind === 'slot';
    const slot = isSlot
      ? map.mapData?.locations.find((l) => l.id === primarySelection!.id)
      : null;
    const occupied = slot ? isSlotOccupied(slot) : false;
    const ok = await confirm({
      title: primarySelection?.kind === 'zone' ? 'Elimina zona' : occupied ? 'Rimuovi slot' : 'Elimina selezione',
      message:
        primarySelection?.kind === 'zone'
          ? 'Eliminare la zona selezionata?'
          : occupied
            ? 'Rimuovere lo slot occupato dalla mappa? I bancali restano associati al codice slot.'
            : isSlot
              ? 'Eliminare definitivamente lo slot selezionato?'
              : 'Eliminare la selezione?',
      confirmLabel: occupied ? 'Rimuovi' : 'Elimina',
      danger: !occupied,
    });
    if (!ok) return;
    void map.deleteSelection();
  };

  const handleUnplaceSelection = async () => {
    if (!selectedSlot) return;
    const ok = await confirm({
      title: 'Rimuovi dalla mappa',
      message: `Rimuovere "${selectedSlot.code}" dalla mappa? Lo slot resta nel sistema.`,
      confirmLabel: 'Rimuovi',
    });
    if (!ok) return;
    void map.unplaceSlot(selectedSlot.id);
  };

  const handleRotationChange = (degrees: number) => {
    const primary = selectionPrimary(map.selection);
    if (!primary) return;
    const before = primary.kind === 'slot' ? selectedSlot?.rotation : selectedZone?.rotation;
    map.commitRotation(primary, before, degrees);
  };

  const handleToggleLock = () => {
    const primary = selectionPrimary(map.selection);
    if (!primary) return;
    void elementLocks.toggleLock(primary);
  };

  const isElementLockedOnMap = (kind: 'zone' | 'slot', id: string) =>
    elementLocks.isLocked({ kind, id });

  const primaryIsLocked = primarySelection ? elementLocks.isLocked(primarySelection) : false;

  const handleClearBackground = async () => {
    const ok = await confirm({
      title: 'Rimuovi planimetria',
      message: 'Rimuovere la planimetria da questo piano?',
      confirmLabel: 'Rimuovi',
      danger: true,
    });
    if (!ok) return;
    void map.clearFloorBackground();
  };

  const rackGroup = useMemo(
    () => rackGroupForSlot(map.floorLocations, selectedSlot),
    [map.floorLocations, selectedSlot],
  );

  const finishCorridor = () => {
    if (editor.drawing.corridorPoints.length >= 2) {
      void map.createCorridorZone(editor.drawing.corridorPoints, editor.settings.corridorWidth);
    }
    editor.resetDrawing();
  };

  const handleDuplicateRack = async (options: RackDuplicateOptions) => {
    if (!rackGroup) return;
    await map.duplicateRackGroup(rackGroup, options);
  };

  const handleArrayRack = async (options: RackArrayOptions) => {
    if (!rackGroup) return;
    const sample = map.floorLocations.find((l) => rackGroup.slotIds.includes(l.id));
    await map.arrayRackGroup(
      rackGroup,
      {
        rows: rackGroup.rows,
        cols: rackGroup.cols,
        levels: 1,
        binsPerLevel: 1,
        startX: rackGroup.bounds.x,
        startY: rackGroup.bounds.y,
        slotWidth: sample?.width ?? 72,
        slotHeight: sample?.height ?? 44,
        gap: 8,
      },
      options,
    );
  };

  const openRackWizard = (initial?: RackWizardInitial, regenerate = false) => {
    setRackWizardInitial(initial);
    setRackWizardRegenerate(regenerate);
    setRackWizardOpen(true);
  };

  const closeRackWizard = () => {
    setRackWizardOpen(false);
    setRackWizardInitial(undefined);
    setRackWizardRegenerate(false);
  };

  const handleRegenerateRack = () => {
    if (!rackGroup) return;
    const sample = map.floorLocations.find((l) => rackGroup.slotIds.includes(l.id));
    openRackWizard(
      {
        prefix: rackGroup.prefix,
        rows: rackGroup.rows,
        cols: rackGroup.cols,
        levels: rackGroup.levels,
        startX: rackGroup.bounds.x,
        startY: rackGroup.bounds.y,
        bayWidthM: unitsToMeters(sample?.width ?? 72, map.activeFloor?.metersPerUnit),
        bayDepthM: unitsToMeters(sample?.height ?? 44, map.activeFloor?.metersPerUnit),
      },
      true,
    );
  };

  const handleCopyGeometry = () => {
    const primary = selectionPrimary(map.selection);
    if (!primary) return;
    if (primary.kind === 'zone' && selectedZone) {
      const meta = getZoneMetadata(selectedZone);
      clipboard.copy({
        kind: 'zone',
        x: selectedZone.x,
        y: selectedZone.y,
        width: selectedZone.width,
        height: selectedZone.height,
        rotation: selectedZone.rotation,
        metadata: meta as Record<string, unknown>,
        path: isCorridorZone(selectedZone) ? corridorPath(selectedZone) : undefined,
      });
      return;
    }
    if (primary.kind === 'slot' && selectedSlot?.x != null) {
      clipboard.copy({
        kind: 'slot',
        x: selectedSlot.x,
        y: selectedSlot.y,
        width: selectedSlot.width!,
        height: selectedSlot.height!,
        rotation: selectedSlot.rotation,
      });
    }
  };

  const handlePasteGeometry = async () => {
    const payload = clipboard.pasteOffset();
    if (payload) await map.pasteGeometry(payload);
  };

  const handleDuplicate = async () => {
    if (rackGroup) {
      await map.duplicateRackGroup(rackGroup, { offsetX: 120, offsetY: 0 });
      return;
    }
    if (primarySelection?.kind === 'zone') {
      await map.duplicateZone(primarySelection.id);
      return;
    }
    if (primarySelection?.kind === 'slot') {
      handleCopyGeometry();
      await handlePasteGeometry();
    }
  };

  useMapEditorKeyboard({
    editMode,
    tool: editor.tool,
    hasSelection: !!map.selection,
    corridorActive: editor.drawing.corridorPoints.length >= 1,
    calibrating: editor.calibrating,
    onToolChange: (t) => {
      if (t === 'rack') openRackWizard();
      else editor.setTool(t);
    },
    onCancel: () => {
      if (editor.calibrating) editor.cancelCalibration();
      else editor.cancelTool();
    },
    onFinishCorridor: finishCorridor,
    onDeleteSelection: () => { void handleDeleteSelection(); },
    onUndo: () => { void map.undo(); },
    onRedo: () => { void map.redo(); },
    onCopy: handleCopyGeometry,
    onPaste: () => { void handlePasteGeometry(); },
    onDuplicate: () => { void handleDuplicate(); },
    onToggleSnap: () => editor.updateSettings({ snapEnabled: !editor.settings.snapEnabled }),
    onToggleHelp: () => setKeyboardHelpOpen((v) => !v),
  });

  const handleAlign = (mode: AlignMode) => {
    map.alignItems(selectionItems(map.selection), mode);
  };

  const handleDistribute = (mode: DistributeMode) => {
    map.distributeItems(selectionItems(map.selection), mode);
  };

  const handleDeleteCorridorVertex = () => {
    if (!selectedZone || corridorVertexIndex == null) return;
    const path = corridorPath(selectedZone);
    if (path.length <= 2) return;
    const next = path.filter((_, i) => i !== corridorVertexIndex);
    void map.updateCorridorPath(selectedZone.id, next, corridorWidth(selectedZone));
    setCorridorVertexIndex(null);
  };

  const handleMapSelect = (sel: import('@cms/types/warehouseMap').MapSelection, additive?: boolean) => {
    if (additive && sel && map.selection) {
      const item = selectionPrimary(sel);
      if (item) map.setSelection(toggleMultiSelection(map.selection, item));
    } else {
      map.setSelection(sel);
      setCorridorVertexIndex(null);
    }
    setInspectorOpen(true);
  };

  const bgState = useBackgroundImageState(map.activeFloor ?? { id: '', name: '', sortOrder: 0, widthUnits: 0, heightUnits: 0, gridSize: 20, isActive: true });

  const handleSave = async () => {
    setSaving(true);
    try {
      await map.savePendingUpdates();
    } finally {
      setSaving(false);
    }
  };

  const handleSearchSelect = (result: MapSearchResult) => {
    const nav = resolveSearchNavigation(result, map.mapData);
    if (nav.warning && !nav.flyTo) {
      window.alert(nav.warning);
    }
    if (nav.floorId) map.setActiveFloorId(nav.floorId);
    if (nav.flyTo) {
      setFlyTo({ key: Date.now(), ...nav.flyTo });
    }
    if (nav.selection) map.setSelection(nav.selection);
    if (nav.highlight) setSearchHighlight(nav.highlight);
    if (nav.bannerLabel) {
      setSearchBanner({ visible: true, label: nav.bannerLabel });
      setTimeout(() => setSearchBanner({ visible: false }), 4000);
    }
    setInspectorOpen(true);
  };

  const handleOrphanNavigate = (code: string, locationId?: string) => {
    const loc = map.mapData?.locations.find((l) => l.id === locationId || l.code === code);
    if (loc) {
      handleSearchSelect({
        type: 'location',
        id: loc.id,
        label: loc.code,
        code: loc.code,
        floorId: loc.floorId,
        x: loc.x,
        y: loc.y,
        width: loc.width,
        height: loc.height,
      });
      return;
    }
    window.alert(`Codice ${code} non registrato nel master slot.`);
  };

  const handleUpload = () => fileInputRef.current?.click();

  const handlePlaceAssetById = async (assetId: string) => {
    const asset = getAssetById(assetId);
    if (asset) await map.placeAssetAtCenter(asset);
  };

  const handleCustomAsset = async (asset: WarehouseMapAsset) => {
    await map.placeAssetAtCenter(asset);
  };

  const handleDropAsset = async (assetId: string, x: number, y: number) => {
    await map.placeAssetById(assetId, x, y);
  };

  const [fitToViewBump, setFitToViewBump] = useState(0);

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await map.uploadBackground(file);
    setFitToViewBump((n) => n + 1);
    e.target.value = '';
  };

  const handleFitToBackground = async () => {
    const ok = await map.fitFloorToBackground();
    if (ok) setFitToViewBump((n) => n + 1);
  };

  const handleCalibrateToggle = () => {
    if (editor.calibrating) editor.cancelCalibration();
    else editor.startCalibration();
  };

  const handleApplyCalibration = async (metersPerUnit: number) => {
    await map.updateFloorScale(metersPerUnit);
    editor.cancelCalibration();
  };

  const fitKey = `${map.activeFloorId ?? 'none'}-${fitToViewBump}`;

  const liveStats = useMemo(() => {
    const allOnFloor = (map.mapData?.locations ?? []).filter((l) => l.floorId === map.activeFloorId);
    return {
      floorId: map.activeFloorId ?? '',
      ...computeFloorStatsFromLocations(allOnFloor),
    };
  }, [map.mapData?.locations, map.activeFloorId]);

  const unplacedOnFloor = useMemo(
    () => map.unplaced.filter((l) => !l.floorId || l.floorId === map.activeFloorId).length,
    [map.unplaced, map.activeFloorId],
  );

  const anomalyCount = useMemo(() => {
    const orphans = map.mapData?.orphans;
    return (orphans?.orphanPallets?.length ?? 0) + (orphans?.unregisteredLocationCodes?.length ?? 0);
  }, [map.mapData?.orphans]);

  if (map.loading) {
    return (
      <div className="flex h-full items-center justify-center bg-[#F5F7FA]">
        <Loader2 className="animate-spin text-indigo-600" size={36} />
      </div>
    );
  }

  if (map.error) {
    return (
      <div className="flex h-full items-center justify-center bg-[#F5F7FA] p-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-red-700 max-w-md text-center">{map.error}</div>
      </div>
    );
  }

  if (!map.activeFloor) {
    return (
      <div className="flex h-full items-center justify-center bg-[#F5F7FA] p-8">
        <p className="text-slate-500">Nessun piano magazzino configurato.</p>
      </div>
    );
  }

  const headerExtra = editMode ? (
    <>
      <MapEditorBackgroundControls
        settings={editor.settings}
        hasBackground={bgState.hasBackground}
        onChange={editor.updateSettings}
        onUpload={handleUpload}
        onReupload={handleUpload}
        onClear={handleClearBackground}
        onFitToBackground={() => { void handleFitToBackground(); }}
        onCalibrate={handleCalibrateToggle}
        calibrating={editor.calibrating}
        metersPerUnit={map.activeFloor.metersPerUnit}
      />
      <WarehouseMapExportButton canvasContainerId="warehouse-map-canvas" floorName={map.activeFloor.name} />
    </>
  ) : null;

  const mapInspector = (embedded = false) => (
    <WarehouseMapInspector
      embedded={embedded}
      open={embedded ? true : inspectorOpen}
      onClose={() => setInspectorOpen(false)}
      editMode={editMode}
      unplaced={map.unplaced}
      allLocations={map.floorLocations}
      metersPerUnit={map.activeFloor.metersPerUnit}
      selection={map.selection}
      selectedZone={selectedZone}
      selectedSlot={selectedSlot}
      floorName={map.activeFloor.name}
      orphanPallets={map.mapData?.orphans?.orphanPallets}
      unregisteredCodes={map.mapData?.orphans?.unregisteredLocationCodes}
      slottingSuggestions={map.mapData?.slottingSuggestions}
      onDragStartLocation={setDragLocationId}
      onSearchSelect={handleSearchSelect}
      onOrphanNavigate={handleOrphanNavigate}
      onDeleteZone={map.deleteZone}
      onUnplaceSlot={map.unplaceSlot}
      onDeleteSlot={map.deleteSlot}
      onZoneNameChange={(id, name) => map.updateZoneLocal(id, { name })}
      onZonePersist={map.persistZone}
      onOpenRackWizard={() => openRackWizard()}
      onRegenerateRack={rackGroup ? handleRegenerateRack : undefined}
      onDuplicateRack={handleDuplicateRack}
      onArrayRack={handleArrayRack}
      isElementLocked={primaryIsLocked}
      onToggleLock={handleToggleLock}
      onRotationChange={handleRotationChange}
      onDuplicateZone={
        primarySelection?.kind === 'zone'
          ? () => { void map.duplicateZone(primarySelection.id); }
          : undefined
      }
      onDuplicate={() => { void handleDuplicate(); }}
      onReorderZone={
        selectedZone
          ? (dir) => { void map.reorderZone(selectedZone.id, dir); }
          : undefined
      }
      onDeleteSelection={() => { void handleDeleteSelection(); }}
      onZoneDimensionsChange={
        selectedZone
          ? (w, h) => { void map.updateZoneDimensions(selectedZone.id, w, h); }
          : undefined
      }
      onSlotDimensionsChange={
        selectedSlot
          ? (w, h) => { map.updateSlotDimensions(selectedSlot.id, w, h); }
          : undefined
      }
      confirm={confirm}
    />
  );

  const mapOverlays = (
    <>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />

      {rackWizardOpen && map.activeFloorId && (
        <WarehouseRackWizard
          floorId={map.activeFloorId}
          open={rackWizardOpen}
          metersPerUnit={map.activeFloor.metersPerUnit}
          initial={rackWizardInitial}
          regenerate={rackWizardRegenerate}
          existingCodes={(map.mapData?.locations ?? []).map((l) => l.code)}
          onClose={closeRackWizard}
          onGenerate={map.generateRack}
        />
      )}

      {customWizardOpen && (
        <WarehouseCustomAssetWizard
          open={customWizardOpen}
          onClose={() => setCustomWizardOpen(false)}
          onCreate={handleCustomAsset}
        />
      )}

      {showOnboarding && editMode && (
        <WarehouseMapOnboarding
          onUpload={handleUpload}
          onOpenRackWizard={() => openRackWizard()}
          onDismiss={() => setShowOnboarding(false)}
        />
      )}

      <MapEditorConfirmDialog
        open={!!pending}
        title={pending?.title ?? ''}
        message={pending?.message ?? ''}
        confirmLabel={pending?.confirmLabel}
        cancelLabel={pending?.cancelLabel}
        danger={pending?.danger}
        onConfirm={confirmPending}
        onCancel={cancelPending}
      />

      <MapEditorKeyboardHelp
        open={keyboardHelpOpen}
        onClose={() => setKeyboardHelpOpen(false)}
      />
    </>
  );

  if (isMobile) {
    if (!editMode) {
      return (
        <div className="flex flex-col h-full bg-[#13161f] overflow-hidden">
          <div className="shrink-0 px-4 py-3 bg-[#1a1f2b] border-b border-[#2d3548] flex items-center gap-3">
            <button type="button" onClick={() => onNavigate?.('dashboard')} className="p-2 -ml-1 text-[#8b93a7]">
              <ChevronLeft size={22} />
            </button>
            <Map size={20} className="text-[#6b9df5]" />
            <span className="font-bold text-[#e8ebf2]">Mappa Magazzino</span>
          </div>
          <WarehouseMapMobileView
            floor={map.activeFloor}
            floorName={map.activeFloor.name}
            zones={map.floorZones}
            locations={map.floorLocations}
            layers={map.layers}
            selection={map.selection}
            selectedSlot={selectedSlot}
            highlightCode={resolvedHighlight}
            searchHighlight={searchHighlight}
            showHighlightBanner={showHighlightBanner}
            searchBannerLabel={searchBanner.visible ? searchBanner.label : undefined}
            flyTo={flyTo}
            fitToViewKey={fitKey}
            onSearchSelect={handleSearchSelect}
            onSelect={map.setSelection}
          />
          {mapOverlays}
        </div>
      );
    }

    return (
      <>
        <WarehouseMapCompactEditor
          floor={map.activeFloor}
          floorName={map.activeFloor.name}
          zones={map.floorZones}
          locations={map.floorLocations}
          layers={map.layers}
          selection={map.selection}
          selectedZone={selectedZone}
          selectedSlot={selectedSlot}
          tool={['pan', 'select', 'measure'].includes(editor.tool) ? editor.tool : 'select'}
          onToolChange={(t) => {
            if (t === 'rack') openRackWizard();
            else editor.setTool(t);
          }}
          drawing={editor.drawing}
          onDrawingChange={(p) => editor.setDrawing((d) => ({ ...d, ...p }))}
          editorSettings={editor.settings}
          onEditorSettingsChange={editor.updateSettings}
          highlightCode={resolvedHighlight}
          searchHighlight={searchHighlight}
          showHighlightBanner={showHighlightBanner}
          searchBannerLabel={searchBanner.visible ? searchBanner.label : undefined}
          flyTo={flyTo}
          fitToViewKey={fitKey}
          onSearchSelect={handleSearchSelect}
          onSelect={handleMapSelect}
          onLocationCommit={map.commitLocationGeometry}
          onZoneCommit={map.commitZoneGeometry}
          onZonePersist={map.persistZone}
          onCommitRotation={map.commitRotation}
          onDeleteSelection={() => { void handleDeleteSelection(); }}
          onUnplaceSlot={() => { void handleUnplaceSelection(); }}
          isElementLocked={isElementLockedOnMap}
          canUndo={map.canUndo}
          canRedo={map.canRedo}
          onUndo={() => { void map.undo(); }}
          onRedo={() => { void map.redo(); }}
          onSave={handleSave}
          saving={saving || map.autosaving}
          hasPending={map.pendingUpdates.size > 0}
          onNavigate={onNavigate}
          inspectorOpen={inspectorOpen}
          onToggleInspector={() => setInspectorOpen((v) => !v)}
          inspectorPanel={mapInspector(true)}
          onOpenRackWizard={() => openRackWizard()}
        />
        {mapOverlays}
      </>
    );
  }

  return (
    <div className="flex h-full bg-[#13161f] overflow-hidden text-[#e8ebf2]">
      <WarehouseMapLeftRail
        editMode={editMode}
        floors={map.mapData?.floors ?? []}
        activeFloorId={map.activeFloorId}
        locations={map.mapData?.locations ?? []}
        metersPerUnit={map.activeFloor.metersPerUnit}
        onNavigate={onNavigate}
        onSelectFloor={map.setActiveFloorId}
        onOpenCustomWizard={() => setCustomWizardOpen(true)}
        onPlaceAsset={handlePlaceAssetById}
        onApplyShowroomTemplate={editMode ? map.applyShowroomTemplate : undefined}
        onClearCurrentFloor={editMode ? map.clearCurrentFloor : undefined}
        confirm={confirm}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        {!editMode && (
          <div className="shrink-0 px-5 py-4 bg-white border-b border-slate-200 flex items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate?.('dashboard')}
              className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 text-sm font-semibold"
            >
              <ChevronLeft size={16} /> Torna all&apos;App
            </button>
            <div className="flex items-center gap-2">
              <Map size={18} className="text-indigo-600" />
              <h1 className="text-lg font-black text-slate-900">Mappa Magazzino</h1>
            </div>
          </div>
        )}

        <WarehouseMapHeader
          editMode={editMode}
          tool={editor.tool}
          onToolChange={(t) => {
            if (t === 'rack') openRackWizard();
            else editor.setTool(t);
          }}
          layers={map.layers}
          editorSettings={editor.settings}
          onEditorSettingsChange={editor.updateSettings}
          onToggleLayer={map.toggleLayer}
          onSave={handleSave}
          onUpload={handleUpload}
          onPublish={map.activeFloor.isDraft ? map.publishFloor : undefined}
          onOpenRackWizard={() => openRackWizard()}
          hasPending={map.pendingUpdates.size > 0}
          saving={saving || map.autosaving}
          canUndo={map.canUndo}
          canRedo={map.canRedo}
          onUndo={() => { void map.undo(); }}
          onRedo={() => { void map.redo(); }}
          stats={liveStats}
          floorName={map.activeFloor.name}
          isDraft={map.activeFloor.isDraft}
          zoneCount={map.floorZones.length}
          unplacedCount={unplacedOnFloor}
          anomalyCount={anomalyCount}
          extra={headerExtra}
          inspectorOpen={inspectorOpen}
          onToggleInspector={() => setInspectorOpen((v) => !v)}
          hasSelection={!!map.selection}
          onDeleteSelection={() => { void handleDeleteSelection(); }}
          onShowKeyboardHelp={() => setKeyboardHelpOpen(true)}
          viewportControls={editMode ? viewportControls : null}
        />

        <div className="flex flex-1 min-h-0 relative">
          <div className="flex-1 relative min-w-0 bg-[#dfe2e8]">
            <WarehouseMapHighlightBanner
              code={highlightId || ''}
              label={searchBanner.label}
              visible={showHighlightBanner || searchBanner.visible}
            />
            <WarehouseMapOpsBanner
              orphanPallets={map.mapData?.orphans?.orphanPallets}
              unregisteredCodes={map.mapData?.orphans?.unregisteredLocationCodes}
              unplacedCount={unplacedOnFloor}
              onFocusInspector={() => setInspectorOpen(true)}
            />
            <div data-map-export-hide>
            <MapEditorAlignToolbar
              visible={editMode && !!map.selection}
              multiCount={selectionCount}
              hasClipboard={clipboard.hasClipboard}
              onAlign={handleAlign}
              onDistribute={handleDistribute}
              onCopy={handleCopyGeometry}
              onPaste={() => { void handlePasteGeometry(); }}
              onDuplicate={() => { void handleDuplicate(); }}
              onToggleLock={handleToggleLock}
              isLocked={primaryIsLocked}
              showDeleteVertex={!!selectedZone && isCorridorZone(selectedZone) && corridorVertexIndex != null}
              onDeleteCorridorVertex={handleDeleteCorridorVertex}
            />
            </div>
            <WarehouseMapCanvas
              floor={map.activeFloor}
              zones={map.floorZones}
              locations={map.floorLocations}
              editMode={editMode}
              tool={editor.tool}
              editorSettings={editor.settings}
              drawing={editor.drawing}
              onDrawingChange={(p) => editor.setDrawing((d) => ({ ...d, ...p }))}
              activeGuides={editor.activeGuides}
              onGuidesChange={editor.setActiveGuides}
              layers={map.layers}
              selection={map.selection}
              highlightId={resolvedHighlight}
              searchHighlight={searchHighlight}
              flyTo={flyTo}
              fitToViewKey={fitKey}
              canvasId="warehouse-map-canvas"
              metersPerUnit={map.activeFloor.metersPerUnit}
              selectedZone={selectedZone}
              selectedSlot={selectedSlot}
              onDeleteSelection={handleDeleteSelection}
              onUnplaceSlot={handleUnplaceSelection}
              onReuploadBackground={handleUpload}
              onClearBackground={handleClearBackground}
              onSelect={handleMapSelect}
              onLocationCommit={map.commitLocationGeometry}
              onZoneCommit={map.commitZoneGeometry}
              onZonePersist={map.persistZone}
              onCommitRotation={map.commitRotation}
              onUpdateCorridorPath={map.updateCorridorPath}
              corridorVertexIndex={corridorVertexIndex}
              onCorridorVertexIndexChange={setCorridorVertexIndex}
              isSelected={isMapSelected}
              isElementLocked={isElementLockedOnMap}
              onCreateZone={(rect) => { void map.createDrawnZone(rect); editor.resetDrawing(); }}
              onCreateCorridor={(path, width) => { void map.createCorridorZone(path, width); editor.resetDrawing(); }}
              onCreateLabel={(point, text) => {
                void map.createMapLabel(point, text);
                editor.setDrawing((d) => ({ ...d, pendingLabelPoint: null }));
                editor.setTool('select');
              }}
              onDropLocation={(id, x, y) => {
                map.placeLocationOnFloor(dragLocationId || id, x, y);
                setDragLocationId(null);
              }}
              onDropAsset={editMode ? handleDropAsset : undefined}
              onEditorSettingsChange={editor.updateSettings}
              onGridSizeChange={(size) => { void map.updateFloorGridSize(size); }}
              onUpdateBackgroundMeta={map.updateBackgroundMeta}
              calibrating={editor.calibrating}
              onCalibrationPoint={editor.addCalibrationPoint}
              calibrationPoints={editor.drawing.calibrationPoints}
              onUploadPlanimetry={handleUpload}
              onAddZone={map.createZone}
              onOpenRackWizard={() => openRackWizard()}
              onApplyTemplate={editMode ? map.applyShowroomTemplate : undefined}
              onToggleLayer={map.toggleLayer}
              onViewportControls={setViewportControls}
            />
            <WarehouseScaleCalibrator
              metersPerUnit={map.activeFloor.metersPerUnit}
              calibrationPoints={editor.drawing.calibrationPoints}
              calibrating={editor.calibrating}
              onStartCalibration={editor.startCalibration}
              onCancelCalibration={editor.cancelCalibration}
              onApplyCalibration={handleApplyCalibration}
            />
          </div>

          {mapInspector(false)}
        </div>
      </div>

      {mapOverlays}
    </div>
  );
};

export default WarehouseMap;
