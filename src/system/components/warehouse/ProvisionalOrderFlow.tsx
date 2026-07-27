import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search, Send, Trash2 } from 'lucide-react';
import { Pallet, Product } from '@cms/types';
import { api } from '@cms/services/api';
import { WarehouseScanner } from './WarehouseScanner';
import { fetchPalletByCode } from './PalletScanPanel';
import {
  getProductFromPallet,
  isSqmUnit,
  normalizePalletCode,
} from '@cms/utils/palletUtils';

interface CartLine {
  key: string;
  productId: string;
  product: Product;
  quantitySqm: number;
  quantityBoxes: number;
  palletId?: string;
  fromPallet?: boolean;
}

interface ProvisionalOrderFlowProps {
  initialPallet?: Pallet | null;
  initialProductId?: string | null;
  products: Product[];
  onBack: () => void;
  onComplete: () => void;
}

function buildCartFromProduct(product: Product): CartLine[] {
  const usesSqm = isSqmUnit(product.unitType);
  const m2 = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;
  return [{
    key: `${product.id}-${Date.now()}`,
    productId: product.id,
    product,
    quantitySqm: usesSqm ? m2 : 0,
    quantityBoxes: usesSqm ? 1 : 1,
  }];
}

export const ProvisionalOrderFlow: React.FC<ProvisionalOrderFlowProps> = ({
  initialPallet,
  initialProductId,
  products,
  onBack,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'scan' | 'form'>(() => {
    if (initialPallet || initialProductId) return 'form';
    return 'scan';
  });
  const [clientName, setClientName] = useState('');
  const [note, setNote] = useState('');
  const [cart, setCart] = useState<CartLine[]>(() => {
    if (initialPallet) {
      const product = getProductFromPallet(initialPallet, products);
      if (!product) return [];
      const usesSqm = isSqmUnit(product.unitType);
      const m2 = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;
      const sqm = initialPallet.quantitySqm ?? (initialPallet.quantityBoxes * m2);
      const boxes = usesSqm ? Math.ceil(sqm / m2) : initialPallet.quantityBoxes;
      return [{
        key: `${initialPallet.id}-${product.id}`,
        productId: product.id,
        product,
        quantitySqm: usesSqm ? Number(sqm) : 0,
        quantityBoxes: boxes,
        palletId: initialPallet.id,
        fromPallet: true,
      }];
    }
    if (initialProductId) {
      const product = products.find((p) => p.id === initialProductId);
      if (product) return buildCartFromProduct(product);
    }
    return [];
  });
  const [productSearch, setProductSearch] = useState('');
  const [busy, setBusy] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) =>
        p.description?.toLowerCase().includes(q) ||
        p.code?.toLowerCase().includes(q) ||
        p.supplier?.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [productSearch, products]);

  const addProductLine = (product: Product) => {
    const usesSqm = isSqmUnit(product.unitType);
    setCart((prev) => [...prev, {
      key: `${product.id}-${Date.now()}`,
      productId: product.id,
      product,
      quantitySqm: usesSqm ? 1 : 0,
      quantityBoxes: usesSqm ? Math.ceil(1 / (Number(product.m2PerBox) || 1)) : 1,
    }]);
    setProductSearch('');
  };

  const handleScan = async (code: string) => {
    setBusy(true);
    try {
      const found = await fetchPalletByCode(code);
      if (!found || !found.productId) {
        alert(found ? 'Bancale vuoto' : `Bancale ${normalizePalletCode(code)} non trovato`);
        return;
      }
      const product = getProductFromPallet(found, products);
      if (!product) {
        alert('Prodotto del bancale non trovato in anagrafica');
        return;
      }
      const usesSqm = isSqmUnit(product.unitType);
      const m2 = Number(product.m2PerBox) > 0 ? Number(product.m2PerBox) : 1;
      const sqm = found.quantitySqm ?? (found.quantityBoxes * m2);
      const boxes = usesSqm ? Math.ceil(sqm / m2) : found.quantityBoxes;
      setCart((prev) => {
        const existing = prev.find((l) => l.palletId === found.id);
        if (existing) return prev;
        return [...prev, {
          key: `${found.id}-${product.id}`,
          productId: product.id,
          product,
          quantitySqm: usesSqm ? Number(sqm) : 0,
          quantityBoxes: boxes,
          palletId: found.id,
          fromPallet: true,
        }];
      });
      setPhase('form');
    } finally {
      setBusy(false);
    }
  };

  const updateLineQty = (key: string, rawValue: string) => {
    setCart((prev) => prev.map((line) => {
      if (line.key !== key) return line;
      const val = Number(rawValue.replace(',', '.'));
      if (!val || val <= 0) return line;
      const usesSqm = isSqmUnit(line.product.unitType);
      const m2 = Number(line.product.m2PerBox) > 0 ? Number(line.product.m2PerBox) : 1;
      if (usesSqm) {
        return { ...line, quantitySqm: val, quantityBoxes: Math.ceil(val / m2) };
      }
      return { ...line, quantityBoxes: Math.ceil(val), quantitySqm: 0 };
    }));
  };

  const removeLine = (key: string) => {
    setCart((prev) => prev.filter((l) => l.key !== key));
  };

  const handleSubmit = async () => {
    if (!clientName.trim()) {
      alert('Inserisci il nome del cliente');
      return;
    }
    if (cart.length === 0) {
      alert('Aggiungi almeno un prodotto');
      return;
    }

    setBusy(true);
    try {
      for (const line of cart.filter((l) => l.palletId)) {
        const usesSqm = isSqmUnit(line.product.unitType);
        await api.pickFromPallet(line.palletId!, {
          boxesQty: line.quantityBoxes,
          sqmQty: usesSqm ? line.quantitySqm : 0,
          note: note.trim() || undefined,
        });
      }

      const payload = {
        clientName: clientName.trim(),
        note: note.trim() || undefined,
        items: cart.map((line) => ({
          productId: line.productId,
          quantitySqm: line.quantitySqm,
          quantityBoxes: line.quantityBoxes,
        })),
      };

      // #region agent log
      fetch('http://127.0.0.1:7709/ingest/34344774-7748-42bf-b545-8b53c04ab74e',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'6b83b6'},body:JSON.stringify({sessionId:'6b83b6',location:'ProvisionalOrderFlow.tsx:submit',message:'Submitting provisional order',data:{clientName:payload.clientName,itemCount:payload.items.length,palletPicks:cart.filter(l=>l.palletId).length},timestamp:Date.now(),hypothesisId:'B'})}).catch(()=>{});
      // #endregion

      await api.createProvisionalOrder(payload);
      alert('Ordine provvisorio inviato in ufficio');
      onComplete();
    } catch (e: any) {
      alert(e?.message || 'Errore invio ordine provvisorio');
    } finally {
      setBusy(false);
    }
  };

  if (phase === 'scan') {
    return (
      <div className="space-y-4">
        <FlowHeader
          onBack={onBack}
          title="Ordine provvisorio"
          subtitle="Scansiona bancale o aggiungi prodotti"
        />
        <div className="bg-white rounded-2xl border p-4 space-y-3">
          <WarehouseScanner onScan={handleScan} />
          <button
            type="button"
            onClick={() => setPhase('form')}
            className="w-full py-3 rounded-xl border-2 border-dashed border-slate-300 text-slate-600 font-bold"
          >
            Salta scansione — aggiungi prodotti manualmente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <FlowHeader
        onBack={onBack}
        title="Creazione ordine provvisorio"
        subtitle="Compila cosa vuole il cliente"
      />

      <div className="bg-white rounded-2xl border p-4 space-y-4">
        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">Cliente *</label>
          <input
            className="w-full mt-1 p-3 border rounded-xl font-bold"
            placeholder="Nome cliente"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">Note (opz.)</label>
          <input
            className="w-full mt-1 p-3 border rounded-xl"
            placeholder="Urgenza, ritiro, dettagli..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase">Articoli</label>
          {cart.length === 0 && (
            <p className="text-sm text-slate-400 py-4 text-center">Nessun articolo — scansiona un bancale o cerca un prodotto</p>
          )}
          {cart.map((line) => {
            const usesSqm = isSqmUnit(line.product.unitType);
            const qtyValue = usesSqm ? line.quantitySqm : line.quantityBoxes;
            return (
              <div key={line.key} className="border rounded-xl p-3 bg-slate-50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 leading-tight">{line.product.description}</div>
                    <div className="text-xs text-slate-500">{line.product.code} · € {Number(line.product.priceGross).toFixed(2)}</div>
                    {line.fromPallet && (
                      <div className="text-[10px] font-bold text-indigo-600 uppercase mt-1">Da bancale — prelievo fisico</div>
                    )}
                  </div>
                  <button type="button" onClick={() => removeLine(line.key)} className="p-2 text-red-500">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="mt-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">
                    {usesSqm ? 'Mq' : 'Colli'}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step={usesSqm ? '0.01' : '1'}
                    className="w-full mt-1 p-3 border rounded-xl font-black text-xl text-center"
                    value={qtyValue}
                    onChange={(e) => updateLineQty(line.key, e.target.value)}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
            <Search size={12} /> Aggiungi altro prodotto
          </label>
          <input
            className="w-full mt-1 p-3 border rounded-xl"
            placeholder="Cerca per codice o descrizione..."
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
          />
          {filteredProducts.length > 0 && (
            <div className="mt-2 border rounded-xl overflow-hidden divide-y">
              {filteredProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addProductLine(p)}
                  className="w-full text-left p-3 hover:bg-indigo-50 flex items-center justify-between gap-2"
                >
                  <span className="min-w-0">
                    <span className="font-bold block truncate">{p.description}</span>
                    <span className="text-xs text-slate-500">{p.code}</span>
                  </span>
                  <Plus size={18} className="text-indigo-600 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={busy}
          className="w-full bg-violet-600 text-white py-4 rounded-xl font-black text-lg flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Send size={22} /> INVIA ORDINE PROVVISORIO IN UFFICIO
        </button>
      </div>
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
