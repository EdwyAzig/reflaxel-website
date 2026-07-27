import React, { useEffect, useState } from 'react';
import { ArrowLeft, Package, Plus, Search } from 'lucide-react';
import { Product, Shipment } from '@cms/types';
import { api } from '@cms/services/api';
import { WarehouseScanner } from './WarehouseScanner';
import { isSqmUnit, normalizePalletCode } from '@cms/utils/palletUtils';
import { useMaterialCategories } from '@cms/hooks/useMaterialCategories';
import { getCategoryLabel } from '@cms/utils/materialCategories';

interface ReceivePalletFlowProps {
  products: Product[];
  shipments: Shipment[];
  onBack: () => void;
  onComplete: () => void;
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  initialShipmentId?: string;
}

export const ReceivePalletFlow: React.FC<ReceivePalletFlowProps> = ({
  products,
  shipments,
  onBack,
  onComplete,
  setProducts,
  initialShipmentId,
}) => {
  const { categories: materialCategories } = useMaterialCategories();
  const [mode, setMode] = useState<'WITH_DDT' | 'FREE'>(initialShipmentId ? 'WITH_DDT' : 'WITH_DDT');
  const [step, setStep] = useState(initialShipmentId ? 2 : 1);
  const [shipmentId, setShipmentId] = useState(initialShipmentId || '');
  const [lineIndex, setLineIndex] = useState<number | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [search, setSearch] = useState('');
  const [boxes, setBoxes] = useState('');
  const [location, setLocation] = useState('');
  const [palletCode, setPalletCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [allocation, setAllocation] = useState<any>(null);
  const [lastReceivedCode, setLastReceivedCode] = useState<string | null>(null);

  const refreshAllocation = () => {
    if (!shipmentId) {
      setAllocation(null);
      return;
    }
    api.getShipmentAllocation(shipmentId).then(setAllocation).catch(() => setAllocation(null));
  };

  const provisionalShipments = shipments.filter(s => s.status === 'PROVISIONAL' || s.status === 'CONFIRMED');
  const selectedShipment = provisionalShipments.find(s => s.id === shipmentId);

  useEffect(() => {
    refreshAllocation();
  }, [shipmentId]);

  useEffect(() => {
    api.getNextPalletCode().then(r => setPalletCode(r.code)).catch(() => {});
  }, []);

  const searchResults = search.trim()
    ? products.filter(p =>
        p.code.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase())
      ).slice(0, 6)
    : [];

  const selectLine = (idx: number) => {
    setLineIndex(idx);
    const line = selectedShipment?.items[idx];
    if (!line) return;
    const prod = products.find(p => p.code === line.productCode);
    if (prod) setSelectedProduct(prod);
    setBoxes(String(line.quantityBoxes || ''));
    setStep(3);
  };

  const sqmPreview = selectedProduct && boxes
    ? (Number(boxes) * (selectedProduct.m2PerBox || 1)).toFixed(2)
    : '0';

  const handleQuickProduct = async () => {
    if (!search.trim()) return;
    setBusy(true);
    try {
      const prod = await api.createQuickProduct({
        name: search.trim(),
        format: '',
        unitType: 'SQM_BOX',
        quantity: Number(boxes) || 0,
        location,
      });
      setProducts(prev => [prod, ...prev]);
      setSelectedProduct(prod);
      setSearch('');
      setStep(3);
    } catch (e: any) {
      alert(e?.message || 'Errore creazione prodotto');
    } finally {
      setBusy(false);
    }
  };

  const handleReceive = async () => {
    if (!selectedProduct || !boxes || Number(boxes) <= 0) {
      alert('Seleziona prodotto e quantità');
      return;
    }
    setBusy(true);
    try {
      const normalized = normalizePalletCode(palletCode);
      await api.receivePallet({
        mode,
        shipmentId: mode === 'WITH_DDT' ? shipmentId : undefined,
        shipmentLineIndex: lineIndex ?? undefined,
        productId: selectedProduct.id,
        boxesQty: Number(boxes),
        sqmQty: isSqmUnit(selectedProduct.unitType) ? Number(sqmPreview) : undefined,
        location: location.trim() || undefined,
        palletCode: palletCode.trim() || undefined,
      });
      setLastReceivedCode(normalized);
      setSelectedProduct(null);
      setSearch('');
      setBoxes('');
      setLineIndex(null);
      await api.getNextPalletCode().then(r => setPalletCode(r.code)).catch(() => {});
      refreshAllocation();
      if (mode === 'WITH_DDT' && shipmentId) {
        setStep(2);
      }
    } catch (e: any) {
      alert(e?.message || 'Errore ricezione');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-3 bg-white rounded-xl border border-slate-200"><ArrowLeft size={20} /></button>
        <div>
          <h2 className="text-xl font-black text-slate-900">Ricevi Bancale</h2>
          <p className="text-sm text-slate-500">Passo {step} · {mode === 'WITH_DDT' ? 'Con DDT' : 'Ricezione libera'}</p>
        </div>
      </div>

      {lastReceivedCode && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-bold text-emerald-800">Bancale {lastReceivedCode} registrato</p>
            <p className="text-sm text-emerald-700">Stato: da etichettare. Seleziona un&apos;altra riga o termina.</p>
          </div>
          <button
            onClick={() => setLastReceivedCode(null)}
            className="text-emerald-600 text-sm font-bold shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {step === 1 && (
        <div className="grid grid-cols-1 gap-3">
          <button
            onClick={() => { setMode('WITH_DDT'); setStep(2); }}
            className="bg-white border-2 border-indigo-200 rounded-2xl p-5 text-left active:scale-[0.99]"
          >
            <div className="font-black text-lg text-indigo-900">Con DDT</div>
            <div className="text-sm text-slate-500 mt-1">Collega a documento di consegna</div>
          </button>
          <button
            onClick={() => { setMode('FREE'); setStep(3); setSelectedProduct(null); }}
            className="bg-white border-2 border-amber-200 rounded-2xl p-5 text-left active:scale-[0.99]"
          >
            <div className="font-black text-lg text-amber-900">Senza DDT</div>
            <div className="text-sm text-slate-500 mt-1">Bancale temporaneo · DA COLLEGARE</div>
          </button>
        </div>
      )}

      {step === 2 && mode === 'WITH_DDT' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <label className="text-xs font-bold text-slate-500 uppercase">Seleziona DDT</label>
          <select
            className="w-full p-4 border rounded-xl font-bold bg-slate-50"
            value={shipmentId}
            onChange={e => { setShipmentId(e.target.value); setLineIndex(null); }}
          >
            <option value="">— Scegli DDT —</option>
            {provisionalShipments.map(s => (
              <option key={s.id} value={s.id}>
                {s.documentNumber} · {s.date} · {s.supplier}
              </option>
            ))}
          </select>

          {selectedShipment && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-500 uppercase">Riga prodotto</p>
              {selectedShipment.items.map((item, idx) => {
                const alloc = allocation?.lines?.[idx];
                const diff = alloc?.differenceBoxes ?? null;
                return (
                  <button
                    key={idx}
                    onClick={() => selectLine(idx)}
                    className="w-full text-left p-3 border rounded-xl hover:bg-indigo-50"
                  >
                    <div className="font-bold text-sm">{item.productCode}</div>
                    <div className="text-xs text-slate-500 truncate">{item.description}</div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">
                      {getCategoryLabel((item as any).category, materialCategories)}
                    </div>
                    <div className="text-xs mt-1 font-bold">
                      Attesi: {item.quantityBoxes} colli
                      {diff !== null && (
                        <span className={diff === 0 ? ' text-emerald-600' : ' text-amber-600'}>
                          {' '}· Allocati: {alloc?.allocatedBoxes ?? 0}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          <button
            type="button"
            onClick={onComplete}
            className="w-full py-3 rounded-xl border border-slate-200 text-slate-600 font-bold bg-slate-50"
          >
            Fine ricezione
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          {!selectedProduct ? (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  className="w-full pl-10 pr-4 py-4 border rounded-xl"
                  placeholder="Cerca prodotto..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              {searchResults.map(p => (
                <button
                  key={p.id}
                  onClick={() => { setSelectedProduct(p); setSearch(''); }}
                  className="w-full text-left p-3 border rounded-xl hover:bg-indigo-50"
                >
                  <div className="font-bold">{p.code}</div>
                  <div className="text-sm text-slate-500">{p.description}</div>
                </button>
              ))}
              {search.trim() && (
                <button
                  onClick={handleQuickProduct}
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-indigo-300 rounded-xl text-indigo-700 font-bold"
                >
                  <Plus size={18} /> Crea rapido: {search.trim()}
                </button>
              )}
            </>
          ) : (
            <>
              <div className="bg-indigo-50 rounded-xl p-3 flex justify-between items-start">
                <div>
                  <div className="font-bold">{selectedProduct.code}</div>
                  <div className="text-sm text-slate-600">{selectedProduct.description}</div>
                </div>
                <button onClick={() => setSelectedProduct(null)} className="text-slate-400">✕</button>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Codice bancale</label>
                <input
                  className="w-full mt-1 p-4 border rounded-xl font-black text-2xl font-mono uppercase"
                  value={palletCode}
                  onChange={e => setPalletCode(e.target.value.toUpperCase())}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Colli</label>
                  <input
                    type="number"
                    className="w-full mt-1 p-4 border rounded-xl font-black text-xl"
                    value={boxes}
                    onChange={e => setBoxes(e.target.value)}
                  />
                </div>
                {isSqmUnit(selectedProduct.unitType) && (
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">m² (auto)</label>
                    <input className="w-full mt-1 p-4 border rounded-xl bg-slate-50 font-bold" value={sqmPreview} disabled />
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Posizione</label>
                <WarehouseScanner
                  onScan={code => setLocation(code.replace(/^LOC:/, '').toUpperCase())}
                  placeholder="Scansiona LOC o digita..."
                />
                <input
                  className="w-full mt-2 p-3 border rounded-xl font-mono uppercase font-bold"
                  value={location}
                  onChange={e => setLocation(e.target.value.toUpperCase())}
                  placeholder="Es. A1-R3"
                />
              </div>

              <button
                onClick={handleReceive}
                disabled={busy}
                className="w-full bg-indigo-600 text-white py-4 rounded-xl font-black text-lg shadow-lg shadow-indigo-200 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Package size={22} /> SALVA BANCALE
              </button>
              <button
                type="button"
                onClick={onComplete}
                className="w-full py-3 rounded-xl border border-slate-200 text-slate-600 font-bold"
              >
                Fine ricezione
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
