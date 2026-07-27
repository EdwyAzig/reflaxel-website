import { useEffect } from 'react';
import type { MapTool } from '@cms/types/mapEditor';

export interface MapEditorKeyboardHandlers {
  editMode: boolean;
  tool: MapTool;
  hasSelection: boolean;
  corridorActive: boolean;
  calibrating?: boolean;
  onToolChange: (tool: MapTool) => void;
  onCancel: () => void;
  onFinishCorridor: () => void;
  onDeleteSelection?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  onDuplicate?: () => void;
  onToggleSnap?: () => void;
  onToggleHelp?: () => void;
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
}

export function useMapEditorKeyboard(handlers: MapEditorKeyboardHandlers) {
  const {
    editMode,
    corridorActive,
    calibrating,
    hasSelection,
    onToolChange,
    onCancel,
    onFinishCorridor,
    onDeleteSelection,
    onUndo,
    onRedo,
    onCopy,
    onPaste,
    onDuplicate,
    onToggleSnap,
    onToggleHelp,
  } = handlers;

  useEffect(() => {
    if (!editMode) return;

    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        onToggleHelp?.();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }

      if (e.key === 'Enter' && corridorActive) {
        e.preventDefault();
        onFinishCorridor();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        onCopy?.();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        onPaste?.();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        onDuplicate?.();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        onUndo?.();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault();
        onRedo?.();
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && hasSelection) {
        e.preventDefault();
        onDeleteSelection?.();
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      const toolMap: Record<string, MapTool> = {
        v: 'select',
        h: 'pan',
        z: 'zone',
        r: 'rack',
        c: 'corridor',
        m: 'measure',
        l: 'label',
      };
      if (toolMap[key]) {
        e.preventDefault();
        onToolChange(toolMap[key]);
        return;
      }

      if (key === 's' && !calibrating) {
        e.preventDefault();
        onToggleSnap?.();
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    editMode,
    corridorActive,
    calibrating,
    hasSelection,
    onToolChange,
    onCancel,
    onFinishCorridor,
    onDeleteSelection,
    onUndo,
    onRedo,
    onCopy,
    onPaste,
    onDuplicate,
    onToggleSnap,
    onToggleHelp,
  ]);
}
