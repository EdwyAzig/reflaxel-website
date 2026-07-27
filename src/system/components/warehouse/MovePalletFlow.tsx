import React, { useState } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import { Pallet } from '@cms/types';
import { api } from '@cms/services/api';
import { WarehouseScanner } from './WarehouseScanner';
import { fetchPalletByCode, PalletScanPanel } from './PalletScanPanel';
import { normalizePalletCode } from '@cms/utils/palletUtils';

interface MovePalletFlowProps {
  initialPallet?: Pallet | null;
  onBack: () => void;
  onComplete: (pallet: Pallet) => void;
  products: import('@cms/types').Product[];
}

export const MovePalletFlow: React.FC<MovePalletFlowProps> = ({
  initialPallet,
  onBack,
  onComplete,
  products,
}) => {
  const [pallet, setPallet] = useState<Pallet | null>(initialPallet || null);
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<'scan' | 'move'>(initialPallet ? 'move' : 'scan');

  const handleScan = async (code: string) => {
    setBusy(true);
    try {
      const found = await fetchPalletByCode(code);
      if (!found) {
        alert(`Bancale ${normalizePalletCode(code)} non trovato`);
        return;
      }
      setPallet(found);
      setLocation(found.location || '');
      setPhase('move');
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async () => {
    if (!pallet || !location.trim()) return;
    setBusy(true);
    try {
      const updated = await api.movePallet(pallet.id, location.trim().toUpperCase());
      onComplete(updated);
    } catch (e: any) {
      alert(e?.message || 'Errore spostamento');
    } finally {
      setBusy(false);
    }
  };

  if (phase === 'scan') {
    return (
      <div className="space-y-4">
        <Header onBack={onBack} title="Sposta Bancale" subtitle="Scansiona il bancale" />
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <WarehouseScanner onScan={handleScan} placeholder="PAL-001..." />
        </div>
      </div>
    );
  }

  if (pallet && phase === 'move') {
    return (
      <div className="space-y-4">
        <Header onBack={onBack} title="Sposta Bancale" subtitle={pallet.code} />
        <PalletScanPanel
          pallet={pallet}
          products={products}
          onBack={() => setPhase('scan')}
          onUpdated={setPallet}
          onMove={() => {}}
          onPick={() => {}}
          onReprint={() => {}}
        />
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <p className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
            <MapPin size={14} /> Nuova posizione
          </p>
          <WarehouseScanner
            onScan={code => setLocation(code.replace(/^LOC:/, '').toUpperCase())}
            placeholder="Scansiona posizione..."
          />
          <input
            className="w-full p-4 border-2 border-blue-200 rounded-xl font-mono font-black text-xl uppercase"
            value={location}
            onChange={e => setLocation(e.target.value.toUpperCase())}
            placeholder="A1-R3-S2"
            autoFocus
          />
          <button
            onClick={handleMove}
            disabled={busy || !location.trim()}
            className="w-full bg-blue-600 text-white py-4 rounded-xl font-black text-lg disabled:opacity-50"
          >
            CONFERMA SPOSTAMENTO
          </button>
        </div>
      </div>
    );
  }

  return null;
};

const Header: React.FC<{ onBack: () => void; title: string; subtitle: string }> = ({ onBack, title, subtitle }) => (
  <div className="flex items-center gap-3">
    <button onClick={onBack} className="p-3 bg-white rounded-xl border border-slate-200"><ArrowLeft size={20} /></button>
    <div>
      <h2 className="text-xl font-black">{title}</h2>
      <p className="text-sm text-slate-500">{subtitle}</p>
    </div>
  </div>
);
