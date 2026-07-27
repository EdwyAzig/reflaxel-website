import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Copy,
  ClipboardPaste,
  CopyPlus,
  Lock,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { AlignMode, DistributeMode } from '@cms/utils/mapEditor';
import { mapFloatingPanel, mapToolBtnMuted } from './warehouseMapStyles';

interface MapEditorAlignToolbarProps {
  visible: boolean;
  multiCount: number;
  hasClipboard: boolean;
  onAlign: (mode: AlignMode) => void;
  onDistribute: (mode: DistributeMode) => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate?: () => void;
  onToggleLock?: () => void;
  isLocked?: boolean;
  onDeleteCorridorVertex?: () => void;
  showDeleteVertex?: boolean;
}

export const MapEditorAlignToolbar: React.FC<MapEditorAlignToolbarProps> = ({
  visible,
  multiCount,
  hasClipboard,
  onAlign,
  onDistribute,
  onCopy,
  onPaste,
  onDuplicate,
  onToggleLock,
  isLocked = false,
  onDeleteCorridorVertex,
  showDeleteVertex,
}) => {
  if (!visible) return null;

  return (
    <div className={`absolute top-14 left-1/2 -translate-x-1/2 flex flex-wrap items-center gap-1 px-2 py-1.5 z-10 text-xs ${mapFloatingPanel()}`}>
      <span className="px-2 font-semibold text-[#8b93a7] uppercase tracking-wide">
        {multiCount > 1 ? `${multiCount} selezionati` : 'Allinea'}
      </span>
      <Btn title="Sinistra" onClick={() => onAlign('left')}><AlignStartVertical size={14} /></Btn>
      <Btn title="Centro H" onClick={() => onAlign('centerH')}><AlignCenterVertical size={14} /></Btn>
      <Btn title="Destra" onClick={() => onAlign('right')}><AlignEndVertical size={14} /></Btn>
      <Btn title="Alto" onClick={() => onAlign('top')}><AlignStartHorizontal size={14} /></Btn>
      <Btn title="Centro V" onClick={() => onAlign('centerV')}><AlignCenterHorizontal size={14} /></Btn>
      <Btn title="Basso" onClick={() => onAlign('bottom')}><AlignEndHorizontal size={14} /></Btn>
      {multiCount >= 3 && (
        <>
          <span className="w-px h-5 bg-[#2d3548] mx-0.5" />
          <Btn title="Distribuisci orizzontale" onClick={() => onDistribute('horizontal')}>
            <AlignCenterVertical size={14} className="opacity-60" />
          </Btn>
          <Btn title="Distribuisci verticale" onClick={() => onDistribute('vertical')}>
            <AlignCenterHorizontal size={14} className="opacity-60" />
          </Btn>
        </>
      )}
      <span className="w-px h-5 bg-[#2d3548] mx-0.5" />
      <Btn title="Copia (Ctrl+C)" onClick={onCopy}><Copy size={14} /></Btn>
      {onDuplicate && (
        <Btn title="Duplica (Ctrl+D)" onClick={onDuplicate}><CopyPlus size={14} /></Btn>
      )}
      <Btn title="Incolla (Ctrl+V)" onClick={onPaste} disabled={!hasClipboard}>
        <ClipboardPaste size={14} />
      </Btn>
      {onToggleLock && (
        <Btn title={isLocked ? 'Sblocca' : 'Blocca elemento'} onClick={onToggleLock}>
          {isLocked ? <Lock size={14} className="text-amber-700" /> : <Unlock size={14} />}
        </Btn>
      )}
      {showDeleteVertex && onDeleteCorridorVertex && (
        <Btn title="Rimuovi vertice" onClick={onDeleteCorridorVertex}>
          <Trash2 size={14} className="text-red-600" />
        </Btn>
      )}
    </div>
  );
};

function Btn({
  children,
  onClick,
  title,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      className={`${mapToolBtnMuted(disabled)} !px-2 !py-1.5`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
