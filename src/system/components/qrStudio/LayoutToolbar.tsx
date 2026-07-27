import React from 'react';
import {
  AlignCenter, AlignHorizontalJustifyCenter, AlignVerticalJustifyCenter,
  Copy, Layers, Plus, RotateCcw, Save, Trash2, Type,
} from 'lucide-react';
import type {
  BuiltinFieldKey,
  CustomTextField,
  LabelFieldLayout,
  QrLabelTemplate,
  QrLayoutAssist,
  QrPlacement,
  StudioElementId,
} from '@cms/types/qrStudio';
import { BUILTIN_FIELD_LABELS } from '@cms/types/qrStudio';
import type { LabelPrintFormat } from '@cms/utils/labelPdf';
import type { LayoutQuickMode } from '@cms/utils/qrLayoutEngine';

const FORMAT_OPTIONS: LabelPrintFormat[] = ['50x80', '70x50', 'A4', 'A6', 'A7'];

const QUICK_MODES: { id: LayoutQuickMode; label: string; icon: React.ReactNode }[] = [
  { id: 'classicStack', label: 'Classico', icon: <Layers size={13} /> },
  { id: 'centerQr', label: 'Centra QR', icon: <AlignHorizontalJustifyCenter size={13} /> },
  { id: 'centerAll', label: 'Centra tutto', icon: <AlignCenter size={13} /> },
  { id: 'stackBelowQr', label: 'Sotto QR', icon: <AlignVerticalJustifyCenter size={13} /> },
  { id: 'free', label: 'Libero', icon: <Type size={13} /> },
];

interface LayoutToolbarProps {
  template: QrLabelTemplate;
  printFormat: LabelPrintFormat;
  selectedElement: StudioElementId | null;
  onSelectElement: (id: StudioElementId | null) => void;
  onUpdate: (patch: Partial<QrLabelTemplate>) => void;
  onApplyQuickMode: (mode: LayoutQuickMode) => void;
  onQrChange: (qr: QrPlacement) => void;
  onBuiltinFieldChange: (key: BuiltinFieldKey, patch: Partial<LabelFieldLayout>) => void;
  onCustomTextChange: (id: string, patch: Partial<CustomTextField>) => void;
  onAddCustomText: () => void;
  onRemoveCustomText: (id: string) => void;
  onSave: () => void;
  onReset: () => void;
  onDuplicateFrom: (sourceFormat: LabelPrintFormat) => void;
  standaloneSizePx: number;
  onStandaloneSizeChange: (sizePx: number) => void;
}

function FieldEditor({
  title,
  field,
  onChange,
  showText,
  textValue,
  onTextChange,
}: {
  title: string;
  field: LabelFieldLayout;
  onChange: (patch: Partial<LabelFieldLayout>) => void;
  showText?: boolean;
  textValue?: string;
  onTextChange?: (text: string) => void;
}) {
  return (
    <div className="border border-slate-200 rounded-lg p-3 space-y-2 bg-slate-50">
      <div className="flex items-center justify-between">
        <span className="font-bold text-slate-800 text-xs">{title}</span>
        <label className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
          <input
            type="checkbox"
            checked={field.visible}
            onChange={e => onChange({ visible: e.target.checked })}
            className="accent-indigo-600"
          />
          Visibile
        </label>
      </div>

      {showText && onTextChange && (
        <textarea
          value={textValue ?? ''}
          onChange={e => onTextChange(e.target.value)}
          rows={2}
          className="w-full border rounded-lg px-2 py-1.5 text-xs"
          placeholder="Testo personalizzato…"
        />
      )}

      <div className="grid grid-cols-3 gap-1.5">
        <label className="flex flex-col gap-0.5">
          <span className="text-[9px] font-bold text-slate-400 uppercase">X</span>
          <input type="number" step="0.5" value={field.xMm} onChange={e => onChange({ xMm: Number(e.target.value) })} className="border rounded px-1.5 py-1 text-xs w-full" />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-[9px] font-bold text-slate-400 uppercase">Y</span>
          <input type="number" step="0.5" value={field.yMm} onChange={e => onChange({ yMm: Number(e.target.value) })} className="border rounded px-1.5 py-1 text-xs w-full" />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-[9px] font-bold text-slate-400 uppercase">Pt</span>
          <input type="number" step="0.5" min={4} max={36} value={field.fontSizePt} onChange={e => onChange({ fontSizePt: Number(e.target.value) })} className="border rounded px-1.5 py-1 text-xs w-full" />
        </label>
      </div>

      <div className="flex gap-2 flex-wrap">
        <select value={field.align} onChange={e => onChange({ align: e.target.value as LabelFieldLayout['align'] })} className="border rounded px-2 py-1 text-xs flex-1 min-w-[80px]">
          <option value="left">Sinistra</option>
          <option value="center">Centro</option>
          <option value="right">Destra</option>
        </select>
        <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
          <input type="checkbox" checked={field.bold ?? false} onChange={e => onChange({ bold: e.target.checked })} className="accent-indigo-600" />
          Bold
        </label>
        <input
          type="number"
          step="1"
          min={0}
          placeholder="Max mm"
          value={field.maxWidthMm ?? ''}
          onChange={e => onChange({ maxWidthMm: e.target.value ? Number(e.target.value) : undefined })}
          className="border rounded px-2 py-1 text-xs w-16"
        />
      </div>
    </div>
  );
}

export const LayoutToolbar: React.FC<LayoutToolbarProps> = ({
  template,
  printFormat,
  selectedElement,
  onSelectElement,
  onUpdate,
  onApplyQuickMode,
  onQrChange,
  onBuiltinFieldChange,
  onCustomTextChange,
  onAddCustomText,
  onRemoveCustomText,
  onSave,
  onReset,
  onDuplicateFrom,
  standaloneSizePx,
  onStandaloneSizeChange,
}) => {
  const assist = template.layoutAssist ?? {
    snapGridMm: 0.5,
    centerQrHorizontally: false,
    centerQrVertically: false,
    autoStackBelowQr: false,
    centerTextHorizontally: false,
  };

  const patchAssist = (patch: Partial<QrLayoutAssist>) =>
    onUpdate({ layoutAssist: { ...assist, ...patch } });

  const builtinKeys = (Object.keys(BUILTIN_FIELD_LABELS) as BuiltinFieldKey[]).filter(
    k => template.fields[k],
  );

  const selectedCustom = selectedElement?.startsWith('custom:')
    ? template.customTexts?.find(c => c.id === selectedElement.slice(7))
    : undefined;

  const selectedBuiltin = selectedElement && selectedElement !== 'qr' && !selectedElement.startsWith('custom:')
    ? template.fields[selectedElement as BuiltinFieldKey]
    : undefined;

  return (
    <div className="space-y-4 text-sm max-h-[70vh] overflow-y-auto pr-1">
      <div>
        <h4 className="font-black text-slate-800 mb-2 flex items-center gap-1.5">
          <Layers size={14} className="text-indigo-500" />
          Modalità layout
        </h4>
        <div className="flex flex-wrap gap-1 mb-3">
          {QUICK_MODES.map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => onApplyQuickMode(m.id)}
              className="flex items-center gap-1 border border-slate-200 hover:bg-indigo-50 hover:border-indigo-200 px-2 py-1.5 rounded-lg text-[10px] font-bold text-slate-700"
            >
              {m.icon} {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 text-[10px]">
          {([
            ['centerQrHorizontally', 'Centra QR (H)'],
            ['centerQrVertically', 'Centra QR (V)'],
            ['centerTextHorizontally', 'Centra testi'],
            ['autoStackBelowQr', 'Auto impila sotto QR'],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-1.5 font-bold text-slate-600 bg-slate-50 rounded-lg px-2 py-1.5 border border-slate-100">
              <input
                type="checkbox"
                checked={assist[key]}
                onChange={e => patchAssist({ [key]: e.target.checked })}
                className="accent-indigo-600"
              />
              {label}
            </label>
          ))}
          <label className="flex flex-col gap-0.5 col-span-2">
            <span className="font-bold text-slate-500 uppercase">Snap griglia (mm)</span>
            <input
              type="number"
              step="0.5"
              min={0}
              max={5}
              value={assist.snapGridMm}
              onChange={e => patchAssist({ snapGridMm: Number(e.target.value) })}
              className="border rounded-lg px-2 py-1 text-xs"
            />
          </label>
        </div>
      </div>

      <div>
        <h4 className="font-black text-slate-800 mb-2">Elementi</h4>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => onSelectElement('qr')}
            className={`px-2 py-1 rounded text-[10px] font-bold border ${selectedElement === 'qr' ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-200 text-slate-600'}`}
          >
            QR Code
          </button>
          {builtinKeys.map(key => (
            <button
              key={key}
              type="button"
              onClick={() => onSelectElement(key)}
              className={`px-2 py-1 rounded text-[10px] font-bold border ${selectedElement === key ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-200 text-slate-600'} ${!template.fields[key]?.visible ? 'opacity-50' : ''}`}
            >
              {BUILTIN_FIELD_LABELS[key]}
            </button>
          ))}
          {(template.customTexts ?? []).map(ct => (
            <button
              key={ct.id}
              type="button"
              onClick={() => onSelectElement(`custom:${ct.id}`)}
              className={`px-2 py-1 rounded text-[10px] font-bold border max-w-[100px] truncate ${selectedElement === `custom:${ct.id}` ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-200 text-slate-600'}`}
            >
              {ct.text.slice(0, 12)}
            </button>
          ))}
          <button
            type="button"
            onClick={onAddCustomText}
            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border border-dashed border-indigo-300 text-indigo-600 hover:bg-indigo-50"
          >
            <Plus size={12} /> Testo
          </button>
        </div>
      </div>

      {selectedElement === 'qr' && (
        <div className="border border-slate-200 rounded-lg p-3 space-y-2 bg-slate-50">
          <span className="font-bold text-slate-800 text-xs">QR Code</span>
          <div className="grid grid-cols-3 gap-1.5">
            <label className="flex flex-col gap-0.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase">X</span>
              <input type="number" step="0.5" value={template.qr.xMm} onChange={e => onQrChange({ ...template.qr, xMm: Number(e.target.value) })} className="border rounded px-1.5 py-1 text-xs" />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase">Y</span>
              <input type="number" step="0.5" value={template.qr.yMm} onChange={e => onQrChange({ ...template.qr, yMm: Number(e.target.value) })} className="border rounded px-1.5 py-1 text-xs" />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase">Dim</span>
              <input type="number" step="1" value={template.qr.sizeMm} onChange={e => onQrChange({ ...template.qr, sizeMm: Number(e.target.value) })} className="border rounded px-1.5 py-1 text-xs" />
            </label>
          </div>
          <div className="space-y-2">
            <label className="flex flex-col gap-0.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase">Payload</span>
              <select value={template.payloadMode} onChange={e => onUpdate({ payloadMode: e.target.value as QrLabelTemplate['payloadMode'] })} className="border rounded px-2 py-1 text-xs">
                <option value="scanUrl">URL ?scan=</option>
                <option value="raw">Raw</option>
              </select>
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase">Margine QR</span>
              <input type="number" min={0} max={4} value={template.qrGen.margin} onChange={e => onUpdate({ qrGen: { ...template.qrGen, margin: Number(e.target.value) } })} className="border rounded px-2 py-1 text-xs" />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="text-[9px] font-bold text-slate-400 uppercase">ECC</span>
              <select value={template.qrGen.errorCorrectionLevel} onChange={e => onUpdate({ qrGen: { ...template.qrGen, errorCorrectionLevel: e.target.value as QrLabelTemplate['qrGen']['errorCorrectionLevel'] } })} className="border rounded px-2 py-1 text-xs">
                <option value="L">L</option>
                <option value="M">M</option>
                <option value="Q">Q</option>
                <option value="H">H</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {selectedBuiltin && selectedElement && selectedElement !== 'qr' && (
        <FieldEditor
          title={BUILTIN_FIELD_LABELS[selectedElement as BuiltinFieldKey]}
          field={selectedBuiltin}
          onChange={patch => onBuiltinFieldChange(selectedElement as BuiltinFieldKey, patch)}
        />
      )}

      {selectedCustom && selectedElement?.startsWith('custom:') && (
        <div className="space-y-2">
          <FieldEditor
            title="Testo personalizzato"
            field={selectedCustom}
            showText
            textValue={selectedCustom.text}
            onTextChange={text => onCustomTextChange(selectedCustom.id, { text })}
            onChange={patch => onCustomTextChange(selectedCustom.id, patch)}
          />
          <button
            type="button"
            onClick={() => onRemoveCustomText(selectedCustom.id)}
            className="flex items-center gap-1 text-red-600 text-[10px] font-bold hover:underline"
          >
            <Trash2 size={12} /> Elimina testo
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onSave} className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg font-bold text-xs">
          <Save size={14} /> Salva layout
        </button>
        <button type="button" onClick={onReset} className="flex items-center gap-1.5 border border-slate-300 hover:bg-slate-50 px-3 py-2 rounded-lg font-bold text-xs text-slate-700">
          <RotateCcw size={14} /> Ripristina
        </button>
      </div>

      <div>
        <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Duplica layout da</span>
        <div className="flex flex-wrap gap-1">
          {FORMAT_OPTIONS.filter(f => f !== printFormat).map(f => (
            <button key={f} type="button" onClick={() => onDuplicateFrom(f)} className="flex items-center gap-1 border border-slate-200 hover:bg-slate-50 px-2 py-1 rounded text-xs font-bold text-slate-600">
              <Copy size={12} /> {f}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-3">
        <h4 className="font-black text-slate-800 mb-2 text-xs">QR standalone (modali)</h4>
        <input type="number" min={120} max={600} step={10} value={standaloneSizePx} onChange={e => onStandaloneSizeChange(Number(e.target.value))} className="border rounded-lg px-2 py-1.5 w-full text-xs" />
      </div>
    </div>
  );
};
