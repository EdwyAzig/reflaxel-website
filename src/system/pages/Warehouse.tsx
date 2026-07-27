
import React, { useCallback, useEffect, useState } from 'react';
import { Product, Pallet, Shipment } from '@cms/types';
import { ScanLine, Package, MapPin, Send, ArrowLeft, Map } from 'lucide-react';
import { api } from '@cms/services/api';
import { WarehouseScanner } from '@cms/components/warehouse/WarehouseScanner';
import { PalletScanPanel, fetchPalletByCode } from '@cms/components/warehouse/PalletScanPanel';
import { ReceivePalletFlow } from '@cms/components/warehouse/ReceivePalletFlow';
import { MovePalletFlow } from '@cms/components/warehouse/MovePalletFlow';
import { ProvisionalOrderFlow } from '@cms/components/warehouse/ProvisionalOrderFlow';
import { normalizePalletCode } from '@cms/utils/palletUtils';

type WarehouseMode = 'HOME' | 'SCAN' | 'RECEIVE' | 'MOVE' | 'PICK';

interface WarehouseProps {
  products: Product[];
  pallets: Pallet[];
  shipments: Shipment[];
  setPallets: React.Dispatch<React.SetStateAction<Pallet[]>>;
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  initialScan?: string | null;
}

export const Warehouse: React.FC<WarehouseProps> = ({
  products,
  pallets,
  shipments,
  setPallets,
  setProducts,
  initialScan,
}) => {
  const [mode, setMode] = useState<WarehouseMode>('HOME');
  const [scannedPallet, setScannedPallet] = useState<Pallet | null>(null);
  const [receiveDdtId, setReceiveDdtId] = useState<string | undefined>();
  const [scanNotFound, setScanNotFound] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingScan, setPendingScan] = useState<string | null>(null);

  const reloadPallets = async () => {
    const fresh = await api.getPallets();
    setPallets(fresh || []);
  };

  const handleScan = useCallback(async (rawCode: string) => {
    const upper = rawCode.trim().toUpperCase();
    if (upper.startsWith('LOC:') || upper.startsWith('LOC-')) {
      const locCode = upper.replace(/^LOC[-:]/, '');
      window.location.href = `/?tab=warehouse-map&highlight=${encodeURIComponent(`LOC:${locCode}`)}`;
      return;
    }

    const code = normalizePalletCode(rawCode);
    if (!code) return;

    setBusy(true);
    setScanNotFound(null);
    setScanError(null);
    try {
      let found = await fetchPalletByCode(code);
      if (!found) {
        found = pallets.find(p => normalizePalletCode(p.code || '') === code) ?? null;
      }
      if (found) {
        setScannedPallet(found);
      } else {
        setScannedPallet(null);
        setScanNotFound(code);
      }
    } catch (e: unknown) {
      setScannedPallet(null);
      setScanError(e instanceof Error ? e.message : 'Errore durante la ricerca del bancale');
    } finally {
      setBusy(false);
    }
  }, [pallets]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const scan = initialScan || params.get('scan');
    const receiveDdt = params.get('receiveDdt');
    if (receiveDdt) {
      setReceiveDdtId(receiveDdt);
      setMode('RECEIVE');
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    if (scan && (scan.startsWith('PAL-') || /^\d+$/.test(scan))) {
      setMode('SCAN');
      setPendingScan(scan);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [initialScan]);

  useEffect(() => {
    if (pendingScan && mode === 'SCAN' && !busy) {
      const code = pendingScan;
      setPendingScan(null);
      handleScan(code);
    }
  }, [pendingScan, mode, busy, handleScan]);

  const goHome = () => {
    setMode('HOME');
    setScannedPallet(null);
    setScanNotFound(null);
    setScanError(null);
  };

  const handlePalletUpdated = async (pallet: Pallet) => {
    setScannedPallet(pallet);
    setPallets(prev => {
      const exists = prev.find(p => p.id === pallet.id);
      if (exists) return prev.map(p => (p.id === pallet.id ? pallet : p));
      return [pallet, ...prev];
    });
    await reloadPallets();
  };

  const handleFlowComplete = async () => {
    await reloadPallets();
    goHome();
  };

  const handleViewOnMap = () => {
    if (!scannedPallet?.location) return;
    window.location.href = `/?tab=warehouse-map&highlight=${encodeURIComponent(`LOC:${scannedPallet.location}`)}`;
  };

  const handleReprint = () => {
    if (!scannedPallet?.code) return;
    window.location.href = `/?tab=qr-creator&reprint=${encodeURIComponent(scannedPallet.code)}`;
  };

  const homeButtons = [
    { id: 'SCAN' as const, label: 'Scansiona QR', icon: ScanLine, color: 'bg-indigo-600 text-white shadow-indigo-200' },
    { id: 'RECEIVE' as const, label: 'Ricevi Bancale', icon: Package, color: 'bg-emerald-600 text-white shadow-emerald-200' },
    { id: 'MOVE' as const, label: 'Sposta Bancale', icon: MapPin, color: 'bg-blue-600 text-white shadow-blue-200' },
    { id: 'PICK' as const, label: 'Ordine provvisorio', icon: Send, color: 'bg-violet-600 text-white shadow-violet-200' },
  ];

  return (
    <div className="p-3 md:p-6 max-w-lg mx-auto min-h-full bg-slate-100">
      {mode === 'HOME' && (
        <div className="space-y-6 pt-4 animate-in fade-in">
          <div className="text-center px-2">
            <h1 className="text-2xl font-black text-slate-900">Magazzino</h1>
            <p className="text-slate-500 text-sm mt-1">Azioni rapide per il lavoro in showroom</p>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {homeButtons.map(btn => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  onClick={() => setMode(btn.id)}
                  className={`${btn.color} w-full py-6 px-6 rounded-2xl font-black text-lg flex items-center gap-4 shadow-lg active:scale-[0.98] transition-transform`}
                >
                  <Icon size={32} strokeWidth={2.5} />
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'SCAN' && (
        <div className="space-y-4 animate-in fade-in">
          <TopBar title="Scansiona QR" onBack={goHome} />
          {!scannedPallet ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <WarehouseScanner onScan={handleScan} autoStartCamera />
              {busy && <p className="text-center text-sm text-slate-400 mt-3">Caricamento...</p>}
              {scanError && !busy && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-center">
                  <p className="font-bold text-red-800">Errore scansione</p>
                  <p className="text-sm text-red-700 mt-1">{scanError}</p>
                </div>
              )}
              {scanNotFound && !busy && !scanError && (
                <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-center">
                  <p className="font-bold text-amber-800">Bancale non trovato</p>
                  <p className="text-sm text-amber-700 mt-1">Codice: <span className="font-mono">{scanNotFound}</span></p>
                  <p className="text-xs text-amber-600 mt-2">Usa "Ricevi Bancale" per registrarlo oppure riprova la scansione.</p>
                </div>
              )}
            </div>
          ) : (
            <PalletScanPanel
              pallet={scannedPallet}
              products={products}
              onBack={() => setScannedPallet(null)}
              onUpdated={handlePalletUpdated}
              onMove={() => setMode('MOVE')}
              onPick={() => setMode('PICK')}
              onReprint={handleReprint}
              onViewMap={scannedPallet.location ? handleViewOnMap : undefined}
              onOpenPallet={(code) => handleScan(code)}
            />
          )}
        </div>
      )}

      {mode === 'RECEIVE' && (
        <ReceivePalletFlow
          products={products}
          shipments={shipments}
          setProducts={setProducts}
          onBack={goHome}
          onComplete={handleFlowComplete}
          initialShipmentId={receiveDdtId}
        />
      )}

      {mode === 'MOVE' && (
        <MovePalletFlow
          initialPallet={scannedPallet}
          products={products}
          onBack={goHome}
          onComplete={async (p) => {
            await handlePalletUpdated(p);
            goHome();
          }}
        />
      )}

      {mode === 'PICK' && (
        <ProvisionalOrderFlow
          initialPallet={scannedPallet?.productId ? scannedPallet : null}
          products={products}
          onBack={goHome}
          onComplete={async () => {
            await reloadPallets();
            goHome();
          }}
        />
      )}
    </div>
  );
};

const TopBar: React.FC<{ title: string; onBack: () => void }> = ({ title, onBack }) => (
  <div className="flex items-center gap-3">
    <button onClick={onBack} className="p-3 bg-white rounded-xl border border-slate-200">
      <ArrowLeft size={20} />
    </button>
    <h2 className="text-xl font-black text-slate-900">{title}</h2>
  </div>
);
