/**
 * components/InventoryAdjustmentModal.tsx
 * Modal per rettifica inventario manuale e impostazione stock minimo/ubicazione.
 *
 * Props:
 *   product     — prodotto da rettificare
 *   onClose     — callback chiusura
 *   onSaved     — callback con prodotto aggiornato
 */

import React, { useState } from 'react';
import { api } from '../services/api';
import type { Product } from '../types';

interface Props {
  product: Product;
  onClose: () => void;
  onSaved: (updated: Product) => void;
}

export function InventoryAdjustmentModal({ product, onClose, onSaved }: Props) {
  const [actualBoxes, setActualBoxes] = useState(product.boxesInStock?.toString() || '0');
  const [minStock, setMinStock] = useState(product.minStock?.toString() || '0');
  const [location, setLocation] = useState(product.location || '');
  const [note, setNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = 'auto'; };
  }, []);

  const handleSave = async () => {
    setIsLoading(true);
    const m2PerBox = product.m2PerBox || 1;
    const actualBoxesNum = Number(actualBoxes);
    const actualSqm = actualBoxesNum * m2PerBox;

    try {
      const res = await api.inventoryApi.adjustment({
        productId: product.id,
        actualBoxes: actualBoxesNum,
        actualSqm,
        note,
        minStock: Number(minStock),
        location
      });
      // @ts-ignore
      onSaved(res.product);
    } catch (err: any) {
      alert(err.message || 'Errore durante la rettifica');
    } finally {
      setIsLoading(false);
    }
  };

  const overlay: React.CSSProperties = {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
  };
  
  return (
    <div style={overlay} onPointerDown={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-slate-50 border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 bg-white border-b border-slate-100 flex justify-between items-start">
          <div>
            <h3 className="text-lg font-bold text-slate-800">{product.code}</h3>
            <p className="text-sm text-slate-500">{product.description}</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors">
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Stock Reale (Colli)</label>
              <input 
                type="number" 
                value={actualBoxes} 
                onChange={e => setActualBoxes(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-900 font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
              <p className="text-xs text-slate-400 mt-1">
                Stock attuale: {product.boxesInStock} colli
              </p>
            </div>
            
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Nuovo Mq Totali</label>
              <div className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-slate-600 font-medium">
                {(Number(actualBoxes) * (product.m2PerBox || 1)).toFixed(2)} mq
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Calculato (x {product.m2PerBox} mq/collo)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Soglia Minima (Colli)</label>
              <input 
                type="number" 
                value={minStock} 
                onChange={e => setMinStock(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-900 font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
            
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Ubicazione</label>
              <input 
                type="text" 
                value={location} 
                onChange={e => setLocation(e.target.value)}
                placeholder="es. Scaffale A-1"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-900 font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 block">Nota / Motivo Rettifica</label>
            <input 
              type="text" 
              value={note} 
              onChange={e => setNote(e.target.value)}
              placeholder="es. Inventario di fine mese, pezzo rotto..."
              className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-900 font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 bg-white border-t border-slate-100 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 text-slate-600 hover:text-slate-900 font-semibold bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Annulla
          </button>
          <button 
            onClick={handleSave}
            disabled={isLoading || !actualBoxes}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            {isLoading ? 'Salvataggio...' : 'Conferma Rettifica'}
          </button>
        </div>
      </div>
    </div>
  );
}
