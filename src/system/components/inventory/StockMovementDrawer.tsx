import React, { useEffect, useState } from 'react';
import { X, Loader2, History } from 'lucide-react';
import type { Product, StockMovement } from '@cms/types';
import { api } from '@cms/services/api';

const TYPE_LABELS: Record<string, string> = {
  SHIPMENT_IN: 'Carico DDT',
  ORDER_OUT: 'Scarico ordine',
  ADJUSTMENT: 'Rettifica',
  PALLET_ALLOC: 'Pallet',
};

interface StockMovementDrawerProps {
  product: Product | null;
  onClose: () => void;
}

export const StockMovementDrawer: React.FC<StockMovementDrawerProps> = ({ product, onClose }) => {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!product) return;
    setLoading(true);
    api
      .getStockMovements(product.id)
      .then(setMovements)
      .catch(() => setMovements([]))
      .finally(() => setLoading(false));
  }, [product?.id]);

  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white shadow-2xl h-full flex flex-col animate-in slide-in-from-right duration-200">
        <div className="p-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase">
              <History size={14} />
              Storico movimenti
            </div>
            <h3 className="font-bold text-slate-900 mt-1">{product.code}</h3>
            <p className="text-sm text-slate-500 truncate">{product.description}</p>
            <p className="text-xs font-bold text-blue-600 mt-1">
              Stock: {product.boxesInStock} {product.unitType === 'PIECE' ? 'pz' : 'colli'}
              {product.unitType !== 'PIECE' && ` · ${Number(product.totalSqm).toFixed(2)} mq`}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-slate-400" />
            </div>
          ) : movements.length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-12">Nessun movimento registrato.</p>
          ) : (
            <ul className="space-y-3">
              {movements.map((m) => (
                <li key={m.id} className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      {TYPE_LABELS[m.type] || m.type}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(m.createdAt).toLocaleString('it-IT')}
                    </span>
                  </div>
                  <p className="text-sm font-mono font-bold mt-1">
                    {m.qtyBoxesDelta > 0 ? '+' : ''}
                    {m.qtyBoxesDelta} colli
                    {m.qtySqmDelta !== 0 && (
                      <span className="text-blue-600 ml-2">
                        {m.qtySqmDelta > 0 ? '+' : ''}
                        {m.qtySqmDelta.toFixed(2)} mq
                      </span>
                    )}
                  </p>
                  {m.shipment && (
                    <p className="text-xs text-slate-500 mt-1">DDT {m.shipment.documentNumber}</p>
                  )}
                  {m.note && <p className="text-xs text-slate-400 mt-0.5">{m.note}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
