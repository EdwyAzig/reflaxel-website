import React, { useState } from 'react';
import { X, Ruler, Grid3x3, Square } from 'lucide-react';
import type { AssetEnvironment, CustomAssetInput, WarehouseMapAsset } from '@cms/types/warehouseAssets';
import { ENVIRONMENT_LABELS } from '@cms/types/warehouseAssets';
import { buildCustomAsset } from '@cms/data/warehouseAssetLibrary';
import { formatDimensions } from '@cms/utils/warehouseMapScale';
import { AssetThumbnail } from './assets/AssetThumbnail';

interface WarehouseCustomAssetWizardProps {
  open: boolean;
  onClose: () => void;
  onCreate: (asset: WarehouseMapAsset) => void;
}

export const WarehouseCustomAssetWizard: React.FC<WarehouseCustomAssetWizardProps> = ({
  open,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [environment, setEnvironment] = useState<AssetEnvironment>('indoor');
  const [kind, setKind] = useState<'zone' | 'rack'>('zone');
  const [widthM, setWidthM] = useState('6');
  const [depthM, setDepthM] = useState('2');
  const [heightM, setHeightM] = useState('4');
  const [levels, setLevels] = useState('3');
  const [cols, setCols] = useState('6');
  const [rows, setRows] = useState('1');
  const [prefix, setPrefix] = useState('Z');

  if (!open) return null;

  const preview = buildCustomAsset({
    name: name || 'Elemento custom',
    environment,
    kind,
    widthM: parseFloat(widthM) || 1,
    depthM: parseFloat(depthM) || 1,
    heightM: parseFloat(heightM) || undefined,
    zoneType: environment === 'outdoor' ? 'OTHER' : kind === 'rack' ? 'RACK' : 'STAGING',
    rack:
      kind === 'rack'
        ? {
            prefix,
            cols: parseInt(cols, 10) || 1,
            rows: parseInt(rows, 10) || 1,
            levels: parseInt(levels, 10) || 1,
            binsPerLevel: 1,
            bayWidthM: (parseFloat(widthM) || 1) / (parseInt(cols, 10) || 1),
            bayDepthM: (parseFloat(depthM) || 1) / (parseInt(rows, 10) || 1),
          }
        : undefined,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(preview);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-lg rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)] sticky top-0 bg-[var(--surface-elevated)] z-10">
          <h3 className="font-black flex items-center gap-2">
            <Ruler size={18} /> Misure personalizzate
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[var(--surface-hover)]">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="flex gap-4 items-center p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            <AssetThumbnail asset={preview} size={72} />
            <div>
              <p className="text-sm font-bold">{preview.name}</p>
              <p className="text-xs text-[var(--accent)] font-mono mt-0.5">
                {formatDimensions(preview.widthM, preview.depthM, preview.heightM)}
              </p>
              <p className="text-[10px] text-[var(--text-muted)] mt-1">
                Misura larghezza × profondità × altezza del tuo elemento reale
              </p>
            </div>
          </div>

          <Field label="Nome" value={name} onChange={setName} placeholder="Es. Scaffale magazzino B" />

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-bold text-[var(--text-muted)]">
              Ambiente
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value as AssetEnvironment)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm font-normal"
              >
                {(Object.keys(ENVIRONMENT_LABELS) as AssetEnvironment[]).map((k) => (
                  <option key={k} value={k}>{ENVIRONMENT_LABELS[k]}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold text-[var(--text-muted)]">
              Tipo
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as 'zone' | 'rack')}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm font-normal"
              >
                <option value="zone">Area / zona</option>
                <option value="rack">Scaffale con slot QR</option>
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-[var(--border)] p-3 space-y-2">
            <p className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1">
              <Ruler size={12} /> Misure in metri
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Larghezza" value={widthM} onChange={setWidthM} type="number" step="0.1" hint="asse orizzontale" />
              <Field label="Profondità" value={depthM} onChange={setDepthM} type="number" step="0.1" hint="asse verticale" />
              <Field label="Altezza" value={heightM} onChange={setHeightM} type="number" step="0.1" hint="solo info" />
            </div>
          </div>

          {kind === 'rack' && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
              <p className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                <Grid3x3 size={12} /> Griglia slot bancali
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Colonne" value={cols} onChange={setCols} type="number" />
                <Field label="Righe" value={rows} onChange={setRows} type="number" />
                <Field label="Livelli" value={levels} onChange={setLevels} type="number" />
                <Field label="Prefisso codice" value={prefix} onChange={setPrefix} />
              </div>
              <p className="text-[10px] text-emerald-700">
                Verranno creati {(parseInt(cols, 10) || 1) * (parseInt(rows, 10) || 1) * (parseInt(levels, 10) || 1)} slot
                con codici {prefix.toUpperCase()}-R1C1-L1…
              </p>
            </div>
          )}

          {kind === 'zone' && (
            <p className="text-xs text-[var(--text-muted)] flex items-center gap-1">
              <Square size={12} /> Crea un&apos;area sulla mappa (staging, piazzale, dock). Per posizionare bancali usa tipo scaffale.
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[var(--accent)] text-white font-bold"
          >
            Aggiungi alla libreria e posiziona
          </button>
        </form>
      </div>
    </div>
  );
};

function Field({
  label,
  value,
  onChange,
  type = 'text',
  step,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  step?: string;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <label className="block text-xs font-bold text-[var(--text-muted)]">
      {label}
      {hint && <span className="font-normal ml-1 opacity-70">({hint})</span>}
      <input
        type={type}
        step={step}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm font-normal"
      />
    </label>
  );
}
