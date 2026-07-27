import React, { useEffect, useRef, useState } from 'react';
import type { Point } from '@cms/utils/mapEditor';
import { mapFloatingPanel } from './warehouseMapStyles';

interface MapEditorLabelInputProps {
  worldPoint: Point;
  screenPoint: { x: number; y: number };
  onConfirm: (text: string) => void;
  onCancel: () => void;
}

export const MapEditorLabelInput: React.FC<MapEditorLabelInputProps> = ({
  screenPoint,
  onConfirm,
  onCancel,
}) => {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const submit = () => {
    const t = text.trim();
    if (t) onConfirm(t);
    else onCancel();
  };

  return (
    <div
      className={`absolute z-30 p-3 w-56 ${mapFloatingPanel()}`}
      style={{ left: screenPoint.x + 12, top: screenPoint.y - 8 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <p className="text-[10px] font-bold uppercase tracking-wide text-[#5c6478] mb-2">Nuova etichetta</p>
      <input
        ref={inputRef}
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
        placeholder="Testo etichetta…"
        className="w-full px-3 py-2 rounded-lg border border-[#2d3548] bg-[#13161f] text-sm text-[#e8ebf2] placeholder:text-[#5c6478] outline-none focus:border-[#3b6fd9]/60 mb-2"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={submit}
          className="flex-1 py-1.5 rounded-lg bg-[#3b6fd9] text-white text-xs font-bold hover:bg-[#4c7fe8]"
        >
          Inserisci
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg border border-[#2d3548] text-[#8b93a7] text-xs font-semibold hover:bg-[#222836]"
        >
          Annulla
        </button>
      </div>
    </div>
  );
};
