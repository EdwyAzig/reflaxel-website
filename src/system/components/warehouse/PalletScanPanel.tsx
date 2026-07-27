import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, ArrowLeft, Calculator, MapPin, Package, Printer, RotateCcw, Send, Truck, Map, Layers
} from 'lucide-react';
import { Pallet, PalletByQrResult, Product } from '@cms/types';
import { api } from '@cms/services/api';
import {
  formatPalletQuantity, getProductFromPallet, PALLET_STATUS_LABELS, normalizePalletCode, isSqmUnit
} from '@cms/utils/palletUtils';

interface PalletScanPanelProps {
  pallet: Pallet;
  products: Product[];
  onBack: () => void;
  onUpdated: (pallet: Pallet) => void;
  onMove: () => void;
  onPick: () => void;
  onReprint: () => void;
  onViewMap?: () => void;
  onOpenPallet?: (code: string) => void;
}

export const PalletScanPanel: React.FC<PalletScanPanelProps> = ({
  pallet,
  products,
  onBack,
  onUpdated,
  onMove,
  onPick,
  onReprint,
  onViewMap,
  onOpenPallet,
}) => {
  const product = getProductFromPallet(pallet, products);
  const [similarPallets, setSimilarPallets] = useState<Pallet[]>([]);
  const [showAdjust, setShowAdjust] = useState(false);
  const [showIssue, setShowIssue] = useState(false);
  const [adjustBoxes, setAdjustBoxes] = useState(() => {
    if (product && isSqmUnit(product.unitType)) {
      const sqm = pallet.quantitySqm ?? (pallet.quantityBoxes * (product.m2PerBox || 1));
      return String(Number(sqm).toFixed(2));
    }
    return String(pallet.quantityBoxes || 0);
  });
  const [issueType, setIssueType] = useState('DAMAGE');
  const [issueNotes, setIssueNotes] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchPalletByCode(pallet.code).then((result) => {
      if (!cancelled && result?.similarPallets) {
        setSimilarPallets(result.similarPallets);
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [pallet.code, pallet.id]);

  const allPallets = useMemo(() => [pallet, ...similarPallets], [pallet, similarPallets]);

  const totalSqm = useMemo(() => {
    const m2 = Number(product?.m2PerBox) > 0 ? Number(product?.m2PerBox) : 1;
    return allPallets.reduce((sum, p) => {
      const sqm = p.quantitySqm ?? (p.quantityBoxes * m2);
      return sum + Number(sqm || 0);
    }, 0);
  }, [allPallets, product?.m2PerBox]);

  const totalBoxes = useMemo(
    () => allPallets.reduce((sum, p) => sum + Number(p.quantityBoxes || 0), 0),
    [allPallets],
  );

  const handleEmpty = async () => {
    if (!confirm('Svuotare il bancale?')) return;
    setBusy(true);
    try {
      await api.closePalletLoad(pallet.id, 'EMPTY');
      onUpdated({ ...pallet, productId: null, quantityBoxes: 0, quantitySqm: 0, status: 'EMPTY' });
    } catch (e: any) {
      alert(e?.message || 'Errore');
    } finally {
      setBusy(false);
    }
  };

  const handleAdjust = async () => {
    setBusy(true);
    try {
      const m2 = Number(product?.m2PerBox) > 0 ? Number(product?.m2PerBox) : 1;
      const usesSqm = product ? isSqmUnit(product.unitType) : false;
      let boxes: number;
      let sqm: number;
      if (usesSqm) {
        sqm = Number(adjustBoxes);
        boxes = Math.ceil(sqm / m2);
      } else {
        boxes = Number(adjustBoxes);
        sqm = product ? boxes * m2 : 0;
      }
      const updated = await api.adjustPallet(pallet.id, { boxesQty: boxes, sqmQty: sqm });
      onUpdated(updated);
      setShowAdjust(false);
    } catch (e: any) {
      alert(e?.message || 'Errore rettifica');
    } finally {
      setBusy(false);
    }
  };

  const handleIssue = async () => {
    if (!issueNotes.trim()) return;
    setBusy(true);
    try {
      await api.reportPalletIssue(pallet.id, { issueType, notes: issueNotes.trim() });
      alert('Problema segnalato. Ufficio avvisato.');
      setShowIssue(false);
      onUpdated({ ...pallet, status: 'TO_CHECK' });
    } catch (e: any) {
      alert(e?.message || 'Errore segnalazione');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in">
      <div className="p-4 bg-indigo-600 text-white flex items-center gap-3">
        <button onClick={onBack} className="p-2 bg-white/10 rounded-lg"><ArrowLeft size={20} /></button>
        <div className="flex-1 min-w-0">
          <div className="text-3xl font-black tracking-tight">{pallet.code}</div>
          <div className="text-indigo-100 text-xs font-bold uppercase truncate">
            {pallet.location || 'Posizione non assegnata'}
          </div>
        </div>
        <span className="bg-white/20 px-2 py-1 rounded-lg text-xs font-bold uppercase">
          {PALLET_STATUS_LABELS[pallet.status as keyof typeof PALLET_STATUS_LABELS] || pallet.status || '—'}
        </span>
      </div>

      <div className="p-4 space-y-4">
        {product ? (
          <>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Prodotto</p>
              <p className="font-bold text-lg text-slate-900 leading-tight">{product.description}</p>
              <p className="text-sm text-slate-500">{product.code} · {product.format || '—'}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Quantità</p>
                <p className="font-black text-xl">{formatPalletQuantity(pallet, product)}</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase">Posizione</p>
                <p className="font-black text-xl text-indigo-700">{pallet.location || '—'}</p>
              </div>
            </div>

            {(product.supplier || product.tone || product.caliber) && (
              <div className="text-sm text-slate-600 space-y-1">
                {product.supplier && <div><span className="text-slate-400">Fornitore:</span> {product.supplier}</div>}
                {(product.tone || product.caliber) && (
                  <div><span className="text-slate-400">Tono/Calibro:</span> {[product.tone, product.caliber].filter(Boolean).join(' / ')}</div>
                )}
              </div>
            )}

            {pallet.shipment && (
              <div className="flex items-center gap-2 bg-amber-50 border border-amber-100 rounded-xl p-3 text-sm">
                <Truck size={18} className="text-amber-600 shrink-0" />
                <div>
                  <div className="font-bold text-amber-900">DDT {pallet.shipment.documentNumber}</div>
                  <div className="text-amber-700 text-xs">{pallet.shipment.date} · {pallet.shipment.supplier}</div>
                </div>
              </div>
            )}

            {(similarPallets.length > 0 || allPallets.length > 1) && (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
                  <Layers size={16} className="text-indigo-600" />
                  <span className="text-xs font-bold text-slate-700 uppercase">
                    Altri bancali stesso prodotto ({allPallets.length})
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-[10px] uppercase text-slate-400 border-b border-slate-100">
                        <th className="text-left px-3 py-2 font-bold">Bancale</th>
                        <th className="text-left px-3 py-2 font-bold">Posizione</th>
                        <th className="text-right px-3 py-2 font-bold">Quantità</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allPallets.map((p) => {
                        const isCurrent = p.id === pallet.id;
                        const rowProduct = getProductFromPallet(p, products) || product;
                        return (
                          <tr
                            key={p.id}
                            className={isCurrent ? 'bg-indigo-50/80' : 'hover:bg-slate-50'}
                          >
                            <td className="px-3 py-2 font-mono font-bold text-slate-800">
                              {isCurrent ? (
                                <span>{p.code} <span className="text-indigo-600 text-[10px]">(questo)</span></span>
                              ) : onOpenPallet ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenPallet(p.code)}
                                  className="text-indigo-600 hover:underline"
                                >
                                  {p.code}
                                </button>
                              ) : (
                                p.code
                              )}
                            </td>
                            <td className="px-3 py-2 text-slate-600">{p.location || '—'}</td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-800">
                              {rowProduct ? formatPalletQuantity(p, rowProduct) : `${p.quantityBoxes} colli`}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-emerald-50 border-t border-emerald-100">
                        <td colSpan={2} className="px-3 py-2 text-xs font-bold text-emerald-800 uppercase">
                          Totale su tutti i bancali
                        </td>
                        <td className="px-3 py-2 text-right font-black text-emerald-900">
                          {product && isSqmUnit(product.unitType)
                            ? `${totalSqm.toFixed(2)} m²`
                            : `${totalBoxes} colli`}
                          {product && isSqmUnit(product.unitType) && totalBoxes > 0 && (
                            <span className="block text-[10px] font-semibold text-emerald-700">
                              ~{totalBoxes} colli
                            </span>
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <ActionBtn icon={MapPin} label="Sposta" color="blue" onClick={onMove} disabled={busy} />
              <ActionBtn icon={Send} label="Ordine prov." color="indigo" onClick={onPick} disabled={busy} />
              {onViewMap && (
                <ActionBtn icon={Map} label="Mappa" color="cyan" onClick={onViewMap} disabled={busy} />
              )}
              <ActionBtn icon={Calculator} label="Rettifica" color="amber" onClick={() => setShowAdjust(true)} disabled={busy} />
              <ActionBtn icon={AlertCircle} label="Segnala" color="red" onClick={() => setShowIssue(true)} disabled={busy} />
              <ActionBtn icon={RotateCcw} label="Svuota" color="slate" onClick={handleEmpty} disabled={busy} />
              <ActionBtn icon={Printer} label="Ristampa" color="slate" onClick={onReprint} disabled={busy} />
            </div>
          </>
        ) : (
          <div className="text-center py-6">
            <Package size={40} className="mx-auto text-slate-300 mb-3" />
            <p className="font-bold text-slate-700">Bancale vuoto o da collegare</p>
            <p className="text-sm text-slate-500 mt-1">Usa Ricevi Bancale per caricarlo.</p>
          </div>
        )}
      </div>

      {showAdjust && (
        <Modal title="Rettifica quantità" onClose={() => setShowAdjust(false)}>
          <label className="text-xs font-bold text-slate-500 uppercase">
            {product && isSqmUnit(product.unitType) ? 'Mq totali' : 'Colli'}
          </label>
          <input
            type="number"
            inputMode="decimal"
            step={product && isSqmUnit(product.unitType) ? '0.01' : '1'}
            className="w-full mt-2 p-4 border-2 rounded-xl font-black text-2xl"
            value={adjustBoxes}
            onChange={e => setAdjustBoxes(e.target.value)}
          />
          <div className="flex gap-2 mt-4">
            <button onClick={() => setShowAdjust(false)} className="flex-1 py-3 bg-slate-100 rounded-xl font-bold">Annulla</button>
            <button onClick={handleAdjust} disabled={busy} className="flex-1 py-3 bg-amber-600 text-white rounded-xl font-bold">Salva</button>
          </div>
        </Modal>
      )}

      {showIssue && (
        <Modal title="Segnala problema" onClose={() => setShowIssue(false)}>
          <select
            className="w-full p-3 border rounded-xl font-bold mb-3"
            value={issueType}
            onChange={e => setIssueType(e.target.value)}
          >
            <option value="DAMAGE">Materiale danneggiato</option>
            <option value="MISSING">Colli mancanti</option>
            <option value="WRONG_PRODUCT">Prodotto errato</option>
            <option value="LABEL">Etichetta illeggibile</option>
            <option value="OTHER">Altro</option>
          </select>
          <textarea
            className="w-full p-3 border rounded-xl min-h-[100px] text-sm"
            placeholder="Descrivi il problema..."
            value={issueNotes}
            onChange={e => setIssueNotes(e.target.value)}
          />
          <div className="flex gap-2 mt-4">
            <button onClick={() => setShowIssue(false)} className="flex-1 py-3 bg-slate-100 rounded-xl font-bold">Annulla</button>
            <button onClick={handleIssue} disabled={busy || !issueNotes.trim()} className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold">Invia</button>
          </div>
        </Modal>
      )}
    </div>
  );
};

const ActionBtn: React.FC<{
  icon: React.ElementType;
  label: string;
  color: 'blue' | 'cyan' | 'indigo' | 'amber' | 'red' | 'slate';
  onClick: () => void;
  disabled?: boolean;
}> = ({ icon: Icon, label, color, onClick, disabled }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-800',
    cyan: 'bg-cyan-600 text-white shadow-lg shadow-cyan-200',
    indigo: 'bg-indigo-600 text-white shadow-lg shadow-indigo-200',
    amber: 'bg-amber-100 text-amber-800',
    red: 'bg-red-100 text-red-800',
    slate: 'bg-slate-100 text-slate-700',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${colors[color]} p-4 rounded-xl font-bold text-sm flex flex-col items-center gap-1 active:scale-95 disabled:opacity-50`}
    >
      <Icon size={22} /> {label}
    </button>
  );
};

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-end sm:items-center justify-center p-4">
    <div className="bg-white rounded-2xl w-full max-w-sm p-4 shadow-2xl">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-black text-lg">{title}</h3>
        <button onClick={onClose} className="text-slate-400">✕</button>
      </div>
      {children}
    </div>
  </div>
);

export async function fetchPalletByCode(code: string): Promise<PalletByQrResult | null> {
  const normalized = normalizePalletCode(code);
  if (!normalized) return null;
  try {
    const data = await api.getPalletByQrCode(normalized) as PalletByQrResult;
    if (!data?.id) return null;
    return {
      ...data,
      similarPallets: data.similarPallets ?? [],
    };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '';
    if (msg.includes('404') || msg.toLowerCase().includes('not found')) return null;
    throw e;
  }
}
