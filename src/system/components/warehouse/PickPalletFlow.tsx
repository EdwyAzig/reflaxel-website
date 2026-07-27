import React, { useState } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import { Pallet, Product } from '@cms/types';
import { api } from '@cms/services/api';
import { WarehouseScanner } from './WarehouseScanner';
import { fetchPalletByCode } from './PalletScanPanel';
import { formatPalletQuantity, getProductFromPallet, isSqmUnit, normalizePalletCode } from '@cms/utils/palletUtils';

interface PickPalletFlowProps {
  initialPallet?: Pallet | null;
  products: Product[];
  onBack: () => void;
  onComplete: (pallet: Pallet) => void;
}

export const PickPalletFlow: React.FC<PickPalletFlowProps> = ({
  initialPallet,
  products,
  onBack,
  onComplete,
}) => {
  const [pallet, setPallet] = useState<Pallet | null>(initialPallet || null);
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<'scan' | 'pick'>(initialPallet ? 'pick' : 'scan');

  const product = pallet ? getProductFromPallet(pallet, products) : null;
  const usesSqm = product ? isSqmUnit(product.unitType) : true;
  const m2PerBox = Number(product?.m2PerBox) > 0 ? Number(product?.m2PerBox) : 1;

  const availableSqm = pallet
    ? Number(pallet.quantitySqm ?? (pallet.quantityBoxes * m2PerBox))
    : 0;

  const handleScan = async (code: string) => {
    setBusy(true);
    try {
      const found = await fetchPalletByCode(code);
      if (!found || !found.productId) {
        alert(found ? 'Bancale vuoto' : `Bancale ${normalizePalletCode(code)} non trovato`);
        return;
      }
      const scannedProduct = getProductFromPallet(found, products);
      setPallet(found);
      if (scannedProduct && isSqmUnit(scannedProduct.unitType)) {
        const sqm = found.quantitySqm ?? (found.quantityBoxes * (scannedProduct.m2PerBox || 1));
        setQuantity(String(Number(sqm).toFixed(2)));
      } else {
        setQuantity(String(found.quantityBoxes || ''));
      }
      setPhase('pick');
    } finally {
      setBusy(false);
    }
  };

  const handlePick = async () => {
    if (!pallet || !product) return;
    const val = Number(quantity);
    if (!val || val <= 0) {
      alert('Inserisci quantità');
      return;
    }

    let pickBoxes = 0;
    let pickSqm = 0;

    if (usesSqm) {
      pickSqm = val;
      pickBoxes = Math.ceil(pickSqm / m2PerBox);
      if (pickSqm > availableSqm + 0.01) {
        alert(`Quantità superiore al bancale (max ${availableSqm.toFixed(2)} mq)`);
        return;
      }
    } else {
      pickBoxes = Math.ceil(val);
      if (pickBoxes > pallet.quantityBoxes) {
        alert('Quantità superiore al bancale');
        return;
      }
    }

    setBusy(true);
    try {
      const updated = await api.pickFromPallet(pallet.id, {
        boxesQty: pickBoxes,
        sqmQty: usesSqm ? pickSqm : 0,
        note: note.trim() || undefined,
      });
      alert('Prelievo registrato');
      onComplete(updated);
    } catch (e: any) {
      alert(e?.message || 'Errore prelievo');
    } finally {
      setBusy(false);
    }
  };

  const boxesPreview = usesSqm && quantity
    ? Math.ceil(Number(quantity) / m2PerBox)
    : null;

  if (phase === 'scan') {
    return (
      <div className="space-y-4">
        <FlowHeader onBack={onBack} title="Preleva" subtitle="Scansiona bancale" />
        <div className="bg-white rounded-2xl border p-4">
          <WarehouseScanner onScan={handleScan} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <FlowHeader onBack={onBack} title="Preleva" subtitle={pallet?.code || ''} />

      {pallet && product && (
        <div className="bg-white rounded-2xl border p-4 space-y-4">
          <div>
            <div className="font-bold text-lg">{product.description}</div>
            <div className="text-sm text-slate-500">Disponibile: {formatPalletQuantity(pallet, product)}</div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">
              {usesSqm ? 'Mq da prelevare' : 'Colli da prelevare'}
            </label>
            <input
              type="number"
              inputMode="decimal"
              step={usesSqm ? '0.01' : '1'}
              className="w-full mt-1 p-4 border-2 rounded-xl font-black text-3xl text-center"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
            />
            {usesSqm && boxesPreview != null && boxesPreview > 0 && (
              <p className="text-xs text-slate-400 mt-2 text-center">
                ≈ {boxesPreview} colli ({m2PerBox} mq/collo)
              </p>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase">Nota (opz.)</label>
            <input
              className="w-full mt-1 p-3 border rounded-xl"
              placeholder="Ordine cliente, urgenza..."
              value={note}
              onChange={e => setNote(e.target.value)}
            />
          </div>

          <button
            onClick={handlePick}
            disabled={busy}
            className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black text-lg flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Send size={22} /> CONFERMA PRELIEVO
          </button>
        </div>
      )}
    </div>
  );
};

const FlowHeader: React.FC<{ onBack: () => void; title: string; subtitle: string }> = ({ onBack, title, subtitle }) => (
  <div className="flex items-center gap-3">
    <button onClick={onBack} className="p-3 bg-white rounded-xl border"><ArrowLeft size={20} /></button>
    <div>
      <h2 className="text-xl font-black">{title}</h2>
      <p className="text-sm text-slate-500">{subtitle}</p>
    </div>
  </div>
);
