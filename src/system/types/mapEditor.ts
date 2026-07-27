import type { Point, Rect } from '@cms/utils/mapEditor';

export type MapTool =
  | 'select'
  | 'pan'
  | 'zone'
  | 'corridor'
  | 'rack'
  | 'measure'
  | 'label';

export interface MapEditorSettings {
  snapEnabled: boolean;
  showAlignmentGuides: boolean;
  backgroundOpacity: number;
  backgroundLocked: boolean;
  corridorWidth: number;
}

export const DEFAULT_EDITOR_SETTINGS: MapEditorSettings = {
  snapEnabled: true,
  showAlignmentGuides: true,
  backgroundOpacity: 0.62,
  backgroundLocked: true,
  corridorWidth: 48,
};

export interface MapEditorDrawingState {
  corridorPoints: Point[];
  measurePoints: Point[];
  calibrationPoints: Point[];
  zoneDrawStart: Point | null;
  zoneDrawCurrent: Point | null;
  pendingLabelPoint: Point | null;
}

export const EMPTY_DRAWING_STATE: MapEditorDrawingState = {
  corridorPoints: [],
  measurePoints: [],
  calibrationPoints: [],
  zoneDrawStart: null,
  zoneDrawCurrent: null,
  pendingLabelPoint: null,
};

export interface AlignmentGuide {
  orientation: 'horizontal' | 'vertical';
  position: number;
  from: number;
  to: number;
}

export interface RackGroupInfo {
  prefix: string;
  slotIds: string[];
  bounds: Rect;
  rows: number;
  cols: number;
  levels: number;
  occupiedCount: number;
}

export interface RackArrayOptions {
  copiesX: number;
  copiesY: number;
  spacingX: number;
  spacingY: number;
}

export interface RackDuplicateOptions {
  offsetX: number;
  offsetY: number;
}

export type AlignMode = 'left' | 'right' | 'top' | 'bottom' | 'centerH' | 'centerV';
export type DistributeMode = 'horizontal' | 'vertical';
