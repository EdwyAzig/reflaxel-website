import React, { useEffect, useState } from 'react';
import { ArrowLeft, Map, Package, Send, ScanLine } from 'lucide-react';
import { Product } from '@cms/types';
import { api } from '@cms/services/api';
import { ProvisionalOrderFlow } from '@cms/components/warehouse/ProvisionalOrderFlow';
import { parseCatalogScanId } from '@cms/utils/qrPayload';

interface ShowroomProductScanProps {
  catalogProductId: string;
  products: Product[];
  onNavigate: (tab: string) => void;
  onBack?: () => void;
}

export const ShowroomProductScan: React.FC<ShowroomProductScanProps> = ({
  catalogProductId,
  products,
  onNavigate,
  onBack,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ctx, setCtx] = useState<Awaited<ReturnType<typeof api.getShowroomContext>> | null>(null);
  const [showOrder, setShowOrder] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api.getShowroomContext(catalogProductId)
      .then((data) => { if (!cancelled) setCtx(data); })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Prodotto non trovato');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [catalogProductId]);

  if (showOrder && ctx?.inventoryProduct) {
    return (
      <ProvisionalOrderFlow
        products={products}
        initialPallet={null}
        initialProductId={ctx.inventoryProduct.id}
        onBack={() => setShowOrder(false)}
        onComplete={() => {
          setShowOrder(false);
          onNavigate('notifications');
        }}
      />
    );
  }

  return (
    <div className="page-container max-w-3xl mx-auto space-y-4 page-enter">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack || (() => onNavigate('warehouse'))}
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <ScanLine size={22} className="text-indigo-600" />
            Piastrella showroom
          </h2>
          <p className="text-sm text-slate-500">Bancali e disponibilità magazzino</p>
        </div>
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
          Caricamento...
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <p className="font-bold text-red-800">{error}</p>
        </div>
      )}

      {ctx && !loading && (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="flex flex-col sm:flex-row gap-4 p-4">
              {ctx.catalogProduct.imageUrl ? (
                <img
                  src={ctx.catalogProduct.imageUrl}
                  alt=""
                  className="w-full sm:w-40 h-40 object-cover rounded-xl bg-slate-100 shrink-0"
                />
              ) : (
                <div className="w-full sm:w-40 h-40 rounded-xl bg-slate-100 flex items-center justify-center text-slate-300">
                  <Package size={40} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                {ctx.catalogProduct.collection && (
                  <p className="text-xs uppercase tracking-widest text-slate-400 font-bold">
                    {ctx.catalogProduct.collection.name}
                  </p>
                )}
                <h3 className="text-2xl font-bold text-slate-900">{ctx.catalogProduct.name}</h3>
                <p className="text-sm text-slate-500 mt-1 font-mono">{ctx.catalogProduct.supplierCode}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {ctx.catalogProduct.format && (
                    <span className="px-2 py-1 bg-slate-100 rounded-lg text-xs font-bold">{ctx.catalogProduct.format}</span>
                  )}
                  {ctx.catalogProduct.color && (
                    <span className="px-2 py-1 bg-slate-100 rounded-lg text-xs font-bold">{ctx.catalogProduct.color}</span>
                  )}
                </div>
              </div>
            </div>

            {ctx.linked && ctx.inventoryProduct ? (
              <div className="px-4 pb-4 grid grid-cols-3 gap-2">
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-bold text-emerald-600 uppercase">Stock totale</p>
                  <p className="font-black text-lg text-emerald-900">{ctx.inventoryProduct.totalSqm?.toFixed(1) ?? 0} m²</p>
                </div>
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-bold text-blue-600 uppercase">Colli</p>
                  <p className="font-black text-lg text-blue-900">{ctx.inventoryProduct.boxesInStock}</p>
                </div>
                <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-bold text-indigo-600 uppercase">Bancali</p>
                  <p className="font-black text-lg text-indigo-900">{ctx.totals.palletCount}</p>
                </div>
              </div>
            ) : (
              <div className="mx-4 mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
                Prodotto catalogo non collegato all&apos;inventario.
              </div>
            )}
          </div>

          {ctx.pallets.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 font-bold text-slate-800">
                Bancali ({ctx.pallets.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[10px] uppercase text-slate-400 border-b">
                      <th className="text-left px-4 py-2">Codice</th>
                      <th className="text-left px-4 py-2">Posizione</th>
                      <th className="text-right px-4 py-2">m²</th>
                      <th className="text-right px-4 py-2">Colli</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ctx.pallets.map((p) => (
                      <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50">
                        <td className="px-4 py-2">
                          <button
                            type="button"
                            onClick={() => onNavigate(`warehouse?scan=${encodeURIComponent(p.palletCode)}`)}
                            className="font-mono font-bold text-indigo-600 hover:underline"
                          >
                            {p.palletCode}
                          </button>
                        </td>
                        <td className="px-4 py-2 text-slate-600">{p.location || '—'}</td>
                        <td className="px-4 py-2 text-right font-semibold">{p.sqmQty?.toFixed(2) ?? '—'}</td>
                        <td className="px-4 py-2 text-right">{p.boxesQty}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-bold">
                      <td colSpan={2} className="px-4 py-2 text-xs uppercase text-slate-500">Totale bancali</td>
                      <td className="px-4 py-2 text-right">{ctx.totals.sqm.toFixed(2)} m²</td>
                      <td className="px-4 py-2 text-right">{ctx.totals.boxes}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('warehouse-map')}
              className="flex items-center justify-center gap-2 py-4 bg-cyan-600 text-white rounded-xl font-bold shadow-lg shadow-cyan-200"
            >
              <Map size={20} /> Mappa magazzino
            </button>
            <button
              type="button"
              disabled={!ctx.inventoryProduct}
              onClick={() => setShowOrder(true)}
              className="flex items-center justify-center gap-2 py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 disabled:opacity-50"
            >
              <Send size={20} /> Ordine provvisorio
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export function resolveShowroomCatalogId(activeTab: string): string | null {
  const query = activeTab.includes('?') ? activeTab.split('?')[1] : '';
  const params = new URLSearchParams(query);
  const product = params.get('product');
  if (product) return product;
  const scan = params.get('scan') || new URLSearchParams(window.location.search).get('scan');
  if (scan) return parseCatalogScanId(scan);
  return null;
}
