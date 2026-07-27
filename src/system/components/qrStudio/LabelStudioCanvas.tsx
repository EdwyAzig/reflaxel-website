import React, { useCallback, useRef, useState } from 'react';
import type { PalletLabelData } from '@cms/types';
import type {
  BuiltinFieldKey,
  CustomTextField,
  LabelFieldLayout,
  QrLabelTemplate,
  StudioElementId,
} from '@cms/types/qrStudio';
import { BUILTIN_FIELD_LABELS } from '@cms/types/qrStudio';
import { collectDetailLines } from '@cms/utils/labelDetailLines';

const PREVIEW_PX_PER_MM = 3.2;

function truncate(text: string, max: number) {
  const t = String(text || '').trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function fieldStyle(
  field: LabelFieldLayout | undefined,
  editMode: boolean,
): React.CSSProperties {
  if (!field?.visible) return { display: 'none' };
  const align = field.align;
  let transform = '';
  if (align === 'center') transform = 'translateX(-50%)';
  if (align === 'right') transform = 'translateX(-100%)';
  return {
    position: 'absolute',
    left: `${field.xMm}mm`,
    top: `${field.yMm}mm`,
    fontSize: `${field.fontSizePt}pt`,
    maxWidth: field.maxWidthMm ? `${field.maxWidthMm}mm` : undefined,
    minWidth: editMode
      ? field.maxWidthMm
        ? `${field.maxWidthMm}mm`
        : `${Math.max(14, field.fontSizePt * 1.5)}mm`
      : undefined,
    minHeight: editMode ? `${Math.max(3, field.fontSizePt * 0.5)}mm` : undefined,
    textAlign: align,
    transform,
    lineHeight: 1.15,
    fontWeight: field.bold || field.fontSizePt >= 10 ? 900 : 700,
    boxSizing: 'border-box',
  };
}

type DragKind = 'move' | 'resize' | null;

interface LabelStudioCanvasProps {
  label: PalletLabelData;
  template: QrLabelTemplate;
  qrImage?: string;
  editMode: boolean;
  selectedElement: StudioElementId | null;
  onSelectElement: (id: StudioElementId | null) => void;
  onQrChange: (qr: QrLabelTemplate['qr']) => void;
  onBuiltinFieldChange: (key: BuiltinFieldKey, patch: Partial<LabelFieldLayout>) => void;
  onCustomTextChange: (id: string, patch: Partial<CustomTextField> & Partial<LabelFieldLayout>) => void;
  className?: string;
}

function elementLabel(id: StudioElementId): string {
  if (id === 'qr') return 'QR';
  if (id.startsWith('custom:')) return 'Testo';
  return BUILTIN_FIELD_LABELS[id as BuiltinFieldKey] ?? id;
}

export const LabelStudioCanvas: React.FC<LabelStudioCanvasProps> = ({
  label,
  template,
  qrImage,
  editMode,
  selectedElement,
  onSelectElement,
  onQrChange,
  onBuiltinFieldChange,
  onCustomTextChange,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragKind, setDragKind] = useState<DragKind>(null);
  const dragStart = useRef<{
    x: number;
    y: number;
    element: StudioElementId;
    startQr?: QrLabelTemplate['qr'];
    startField?: LabelFieldLayout;
  } | null>(null);

  const scaleFromEvent = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return 1;
    return rect.width / template.widthMm;
  }, [template.widthMm]);

  const startDrag = (
    e: React.PointerEvent,
    element: StudioElementId,
    kind: DragKind,
    startField?: LabelFieldLayout,
  ) => {
    if (!editMode) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectElement(element);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragKind(kind);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      element,
      startQr: element === 'qr' ? { ...template.qr } : undefined,
      startField: startField ? { ...startField } : undefined,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragKind || !dragStart.current) return;
    const start = dragStart.current;
    const scale = scaleFromEvent();
    const dxMm = (e.clientX - start.x) / scale;
    const dyMm = (e.clientY - start.y) / scale;

    if (start.element === 'qr' && start.startQr) {
      if (dragKind === 'move') {
        onQrChange({
          ...start.startQr,
          xMm: start.startQr.xMm + dxMm,
          yMm: start.startQr.yMm + dyMm,
        });
      } else {
        const delta = Math.max(dxMm, dyMm);
        onQrChange({
          ...start.startQr,
          sizeMm: start.startQr.sizeMm + delta,
        });
      }
      return;
    }

    if (start.startField && start.element !== 'qr') {
      if (dragKind === 'move') {
        const patch = {
          xMm: start.startField.xMm + dxMm,
          yMm: start.startField.yMm + dyMm,
        };
        if (start.element.startsWith('custom:')) {
          onCustomTextChange(start.element.slice(7), patch);
        } else {
          onBuiltinFieldChange(start.element as BuiltinFieldKey, patch);
        }
      }
    }
  };

  const onPointerUp = () => {
    setDragKind(null);
    dragStart.current = null;
  };

  const details = collectDetailLines(label);
  const detailsField = template.fields.details;
  const assist = template.layoutAssist;
  const showCenterGuide = editMode && (assist?.centerQrHorizontally || assist?.centerTextHorizontally);

  const zFor = (id: StudioElementId) => {
    if (!editMode) return undefined;
    return selectedElement === id ? 30 : id === 'qr' ? 10 : 20;
  };

  const hitBoxClass = (id: StudioElementId) => {
    if (!editMode) return '';
    const selected = selectedElement === id;
    return [
      'rounded-sm px-0.5 py-0.5 transition-colors',
      selected
        ? 'ring-2 ring-indigo-500 ring-offset-1 bg-indigo-50/60'
        : 'hover:ring-2 hover:ring-indigo-300 hover:ring-offset-1 hover:bg-indigo-50/40 border border-dashed border-transparent hover:border-indigo-200',
      'cursor-move',
    ].join(' ');
  };

  const renderBuiltin = (key: BuiltinFieldKey, content: React.ReactNode) => {
    const field = template.fields[key];
    if (!field?.visible) return null;
    return (
      <div
        key={key}
        style={{ ...fieldStyle(field, editMode), zIndex: zFor(key) }}
        className={`${hitBoxClass(key)} ${key === 'productName' ? 'uppercase leading-tight' : ''} ${key === 'qrType' ? 'font-bold uppercase text-slate-500' : ''} ${key === 'code' ? 'font-black tracking-tight' : ''} ${key === 'details' ? 'text-slate-700 font-normal' : ''}`}
        onPointerDown={e => startDrag(e, key, 'move', field)}
        onClick={e => { e.stopPropagation(); onSelectElement(key); }}
      >
        {content}
      </div>
    );
  };

  const selectionBadge = () => {
    if (!editMode || !selectedElement) return null;

    if (selectedElement === 'qr') {
      return (
        <span>
          QR · X {template.qr.xMm} · Y {template.qr.yMm} · {template.qr.sizeMm}mm
        </span>
      );
    }

    if (selectedElement.startsWith('custom:')) {
      const ct = template.customTexts?.find(c => c.id === selectedElement.slice(7));
      if (!ct) return elementLabel(selectedElement);
      return `${elementLabel(selectedElement)} · X ${ct.xMm} · Y ${ct.yMm} · ${ct.fontSizePt}pt`;
    }

    const f = template.fields[selectedElement as BuiltinFieldKey];
    if (!f) return elementLabel(selectedElement);
    return `${elementLabel(selectedElement)} · X ${f.xMm} · Y ${f.yMm} · ${f.fontSizePt}pt`;
  };

  const qrSelected = selectedElement === 'qr';
  const qrPointer = editMode && !qrSelected ? 'pointer-events-none' : '';

  return (
    <div
      className={`relative bg-white border-2 border-slate-900 shadow-lg ${className}`}
      style={{
        width: `${template.widthMm}mm`,
        height: `${template.heightMm}mm`,
        fontSize: `${PREVIEW_PX_PER_MM}px`,
      }}
      onClick={() => editMode && onSelectElement(null)}
    >
      <div
        ref={containerRef}
        className="relative w-full h-full overflow-hidden"
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {editMode && assist?.snapGridMm > 0 && (
          <div
            className="absolute inset-0 pointer-events-none opacity-25 z-0"
            style={{
              backgroundImage:
                'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
              backgroundSize: `${assist.snapGridMm * 5}mm ${assist.snapGridMm * 5}mm`,
            }}
          />
        )}

        {showCenterGuide && (
          <div
            className="absolute top-0 bottom-0 w-px bg-indigo-300 pointer-events-none opacity-60 z-0"
            style={{ left: `${template.widthMm / 2}mm` }}
          />
        )}

        {/* QR behind text in edit mode so text stays clickable */}
        <div
          className={`absolute ${hitBoxClass('qr')} ${qrPointer} ${editMode ? 'cursor-move' : ''}`}
          style={{
            left: `${template.qr.xMm}mm`,
            top: `${template.qr.yMm}mm`,
            width: `${template.qr.sizeMm}mm`,
            height: `${template.qr.sizeMm}mm`,
            zIndex: zFor('qr'),
          }}
          onPointerDown={e => startDrag(e, 'qr', 'move', undefined)}
          onClick={e => { e.stopPropagation(); onSelectElement('qr'); }}
        >
          {qrImage ? (
            <img src={qrImage} alt="" className="w-full h-full object-contain pointer-events-none" />
          ) : (
            <div className="w-full h-full bg-slate-100 border border-dashed border-slate-400 flex items-center justify-center text-[8px] text-slate-400 pointer-events-none">
              QR
            </div>
          )}
          {editMode && qrSelected && (
            <div
              className="absolute -bottom-1 -right-1 w-3 h-3 bg-indigo-600 rounded-sm cursor-se-resize shadow pointer-events-auto"
              onPointerDown={e => startDrag(e, 'qr', 'resize', undefined)}
            />
          )}
        </div>

        {renderBuiltin('qrType', truncate(label.qrType, 12))}
        {renderBuiltin('code', label.palletCode)}
        {renderBuiltin('productName', label.productName)}

        {detailsField?.visible && details.length > 0 && (
          <div
            style={{ ...fieldStyle(detailsField, editMode), zIndex: zFor('details') }}
            className={`text-slate-700 font-normal ${hitBoxClass('details')}`}
            onPointerDown={e => startDrag(e, 'details', 'move', detailsField)}
            onClick={e => { e.stopPropagation(); onSelectElement('details'); }}
          >
            {details.slice(0, 5).map((line, i) => (
              <div key={i} className="pointer-events-none">{line}</div>
            ))}
          </div>
        )}

        {(template.customTexts ?? []).map(ct => {
          const elId: StudioElementId = `custom:${ct.id}`;
          if (!ct.visible) return null;
          return (
            <div
              key={ct.id}
              style={{ ...fieldStyle(ct, editMode), zIndex: zFor(elId) }}
              className={`${hitBoxClass(elId)} ${ct.bold ? 'font-black' : 'font-medium'}`}
              onPointerDown={e => startDrag(e, elId, 'move', ct)}
              onClick={e => { e.stopPropagation(); onSelectElement(elId); }}
            >
              {ct.text}
            </div>
          );
        })}

        {editMode && selectedElement && (
          <div className="absolute bottom-1 left-1 bg-indigo-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded pointer-events-none z-40 max-w-[95%] truncate">
            {selectionBadge()}
          </div>
        )}

        {editMode && !qrSelected && (
          <div
            className="absolute pointer-events-none z-[15] border-2 border-dashed border-indigo-400/50 rounded-sm"
            style={{
              left: `${template.qr.xMm}mm`,
              top: `${template.qr.yMm}mm`,
              width: `${template.qr.sizeMm}mm`,
              height: `${template.qr.sizeMm}mm`,
            }}
            title="Seleziona QR dalla lista elementi"
          />
        )}
      </div>
    </div>
  );
};
