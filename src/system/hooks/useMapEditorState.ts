import { useCallback, useEffect, useState } from 'react';
import type { MapEditorDrawingState, MapEditorSettings, MapTool } from '@cms/types/mapEditor';
import { DEFAULT_EDITOR_SETTINGS, EMPTY_DRAWING_STATE } from '@cms/types/mapEditor';

const SETTINGS_KEY = 'aldem-map-editor-settings';

function loadSettings(): MapEditorSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_EDITOR_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_EDITOR_SETTINGS };
}

export function useMapEditorState(initialTool: MapTool = 'select') {
  const [tool, setTool] = useState<MapTool>(initialTool);
  const [settings, setSettings] = useState<MapEditorSettings>(loadSettings);
  const [drawing, setDrawing] = useState<MapEditorDrawingState>({ ...EMPTY_DRAWING_STATE });
  const [activeGuides, setActiveGuides] = useState<import('@cms/types/mapEditor').AlignmentGuide[]>([]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<MapEditorSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetDrawing = useCallback(() => {
    setDrawing({ ...EMPTY_DRAWING_STATE });
    setActiveGuides([]);
  }, []);

  const cancelTool = useCallback(() => {
    resetDrawing();
    setTool('select');
  }, [resetDrawing]);

  const [calibrating, setCalibrating] = useState(false);

  const startCalibration = useCallback(() => {
    setDrawing((d) => ({ ...d, calibrationPoints: [] }));
    setCalibrating(true);
    setTool('select');
  }, []);

  const cancelCalibration = useCallback(() => {
    setCalibrating(false);
    setDrawing((d) => ({ ...d, calibrationPoints: [] }));
  }, []);

  const addCalibrationPoint = useCallback((point: import('@cms/utils/mapEditor').Point) => {
    setDrawing((d) => {
      if (d.calibrationPoints.length >= 2) return { ...d, calibrationPoints: [point] };
      return { ...d, calibrationPoints: [...d.calibrationPoints, point] };
    });
  }, []);

  return {
    tool,
    setTool,
    settings,
    updateSettings,
    drawing,
    setDrawing,
    activeGuides,
    setActiveGuides,
    resetDrawing,
    cancelTool,
    calibrating,
    startCalibration,
    cancelCalibration,
    addCalibrationPoint,
  };
}
