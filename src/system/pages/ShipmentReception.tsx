import React, { useState, useEffect } from 'react';
import { Package, Search, Plus, Save, ScanLine, Printer, AlertTriangle, Check, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { Shipment, Product, Pallet } from '../types';

interface Props {
  products: Product[];
  shipments: Shipment[];
  pallets: Pallet[];
}

export const ShipmentReception: React.FC<Props> = ({ products, shipments, pallets }) => {
  const [selectedShipmentId, setSelectedShipmentId] = useState<string>('');
  const [shipmentPallets, setShipmentPallets] = useState<Pallet[]>([]);

  // Form State
  const [assignSearch, setAssignSearch] = useState('');
  const [assignSelectedProduct, setAssignSelectedProduct] = useState<Product | null>(null);
  const [assignPalletCode, setAssignPalletCode] = useState('');
  const [assignBoxes, setAssignBoxes] = useState<string>('');

  // Filter only provisional shipments
  const availableShipments = shipments.filter(s => s.status === 'PROVISIONAL');
  const selectedShipment = availableShipments.find(s => s.id === selectedShipmentId);

  useEffect(() => {
    if (selectedShipmentId) {
      // Find pallets associated with this shipment
      const sp = pallets.filter(p => p.shipmentId === selectedShipmentId);
      setShipmentPallets(sp);
    } else {
      setShipmentPallets([]);
    }
  }, [selectedShipmentId, pallets]);

  const handleSmartAssignProduct = async () => {
    if (!selectedShipmentId || !assignSelectedProduct || !assignPalletCode || !assignBoxes) {
      alert("Compila tutti i campi richiesti.");
      return;
    }
    
    // Normalize code
    const rawCode = assignPalletCode.trim().toUpperCase();
    const code = /^\d+$/.test(rawCode) ? `PAL-${rawCode.padStart(3, '0')}` : rawCode;

    try {
      // 1. Create or get pallet
      let palletId = code;
      const exists = pallets.find(p => p.code === code);
      if (!exists) {
        try {
           const newP = await api.createPallet(code) as any;
           palletId = newP.id;
        } catch(e) {
           const existing = await api.getPalletByQrCode(code) as any;
           palletId = existing.id;
        }
      } else {
        palletId = exists.id;
      }

      // 2. Add load with shipmentId
      const boxes = Number(assignBoxes);
      const sqm = boxes * (assignSelectedProduct.m2PerBox || 1);

      await api.createPalletLoad(palletId, {
        productId: assignSelectedProduct.id,
        boxesQty: boxes,
        sqmQty: sqm,
        shipmentId: selectedShipmentId
      });

      alert(`Bancale ${code} registrato e collegato al DDT!`);
      
      setAssignPalletCode('');
      setAssignSelectedProduct(null);
      setAssignSearch('');
      setAssignBoxes('');
      
      // We rely on polling from App.tsx or we could manually refresh pallets here
    } catch (e) {
       console.error(e);
       alert("Errore nel salvataggio del bancale.");
    }
  };

  const handlePrintAllQR = () => {
    if (!selectedShipmentId || shipmentPallets.length === 0) return;
    const ids = shipmentPallets.map(p => p.id).join(',');
    window.open(`/api/print/labels?pallets=${ids}`, '_blank');
  };

  // Compare DDT vs Verified
  const getComparison = () => {
    if (!selectedShipment) return [];
    
    return selectedShipment.items.map(item => {
       const mappedProduct = products.find(p => p.code === item.productCode);
       const verifiedBoxes = mappedProduct 
          ? shipmentPallets.filter(p => p.productId === mappedProduct.id).reduce((sum, p) => sum + p.quantityBoxes, 0)
          : 0;
       
       return {
         ...item,
         verifiedBoxes,
         difference: verifiedBoxes - item.quantityBoxes,
         mappedProduct
       };
    });
  };

  const comparison = getComparison();
  
  // Search products inside the selection form
  const parsedSearch = assignSearch.trim().toLowerCase();
  const searchResults = parsedSearch ? products.filter(p => p.code.toLowerCase().includes(parsedSearch) || p.description.toLowerCase().includes(parsedSearch)).slice(0, 4) : [];

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-6 animate-in fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 border-b-4 border-indigo-600 inline-block pb-1">Ricezione Bancali</h1>
          <p className="text-slate-500 mt-2 font-medium">Controlla fisicamente i bancali in arrivo e collegali al DDT provvisorio per stamparne i QR code.</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <label className="block text-sm font-bold text-slate-700 mb-2">Seleziona DDT Provvisorio da scaricare</label>
        <select
          value={selectedShipmentId}
          onChange={(e) => setSelectedShipmentId(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
        >
          <option value="">-- Seleziona DDT --</option>
          {availableShipments.map(s => (
            <option key={s.id} value={s.id}>DDT {s.documentNumber} del {s.date} - {s.supplier}</option>
          ))}
        </select>
      </div>

      {selectedShipment && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
             <div className="bg-indigo-50 p-6 rounded-2xl border border-indigo-100 shadow-sm">
                <h3 className="font-bold tracking-tight text-indigo-900 text-lg mb-4 flex items-center gap-2">
                   <Package size={20} />
                   Dichiara Bancale Controllato
                </h3>
                
                {assignSelectedProduct ? (
                  <div className="bg-white p-4 rounded-xl border border-indigo-200 mb-4 animate-in fade-in relative">
                      <div className="font-bold text-slate-800">{assignSelectedProduct.code}</div>
                      <div className="text-sm text-slate-600">{assignSelectedProduct.description}</div>
                      <button onClick={() => setAssignSelectedProduct(null)} className="absolute top-2 right-2 text-slate-400 hover:text-slate-600">✕</button>
                  </div>
                ) : (
                  <div className="relative mb-4">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input
                          className="w-full bg-white border border-indigo-200 rounded-xl py-3 pl-10 pr-4 text-sm font-bold outline-none ring-offset-2 focus:ring-2 focus:ring-indigo-500 selection:bg-indigo-100"
                          placeholder="Cerca per selezionare prodotto..."
                          value={assignSearch}
                          onChange={e => setAssignSearch(e.target.value)}
                      />
                      {searchResults.length > 0 && (
                          <div className="absolute top-full mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-20">
                              {searchResults.map(p => (
                                  <button
                                      key={p.id}
                                      onClick={() => { setAssignSelectedProduct(p); setAssignSearch(''); }}
                                      className="w-full text-left px-4 py-3 hover:bg-slate-50 border-b border-slate-50 last:border-0"
                                  >
                                      <div className="font-bold text-slate-800">{p.code}</div>
                                      <div className="text-xs text-slate-500 truncate">{p.description}</div>
                                  </button>
                              ))}
                          </div>
                      )}
                  </div>
                )}
                
                <div className="space-y-3">
                   <input value={assignPalletCode} onChange={(e) => setAssignPalletCode(e.target.value.toUpperCase())} className="w-full px-4 py-3 border border-indigo-200 rounded-xl font-bold bg-white outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Codice Bancale (es. 1, 2, A3)" />
                   
                   <div className="grid grid-cols-2 gap-3">
                      <input type="number" value={assignBoxes} onChange={(e) => setAssignBoxes(e.target.value)} className="px-4 py-3 border border-indigo-200 rounded-xl font-bold bg-white outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Colli" />
                      <input type="text" value={assignSelectedProduct && Number(assignBoxes) > 0 ? (Number(assignBoxes) * (assignSelectedProduct.m2PerBox || 1)).toFixed(2) + ' mq' : ''} className="px-4 py-3 border border-indigo-200 rounded-xl font-bold bg-slate-100 text-slate-500" placeholder="Mq (Calcolati)" disabled />
                   </div>
                   
                   <button onClick={handleSmartAssignProduct} disabled={!assignSelectedProduct || !assignPalletCode || !assignBoxes} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black py-4 px-4 rounded-xl shadow-lg shadow-indigo-100 transition-all block mt-2 text-sm active:scale-[0.98]">
                      CENSISCI BANCALE
                   </button>
                </div>
             </div>
          </div>
          
          <div className="space-y-4 h-full flex flex-col">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex-grow flex flex-col">
               <div className="flex justify-between items-start mb-6">
                 <div>
                   <h3 className="font-bold tracking-tight text-slate-900 text-lg">Riepilogo DDT vs Controllato</h3>
                   <p className="text-slate-500 text-xs mt-1">Confronta la merce attesa con i bancali che hai censito.</p>
                 </div>
                 {shipmentPallets.length > 0 && (
                   <button onClick={handlePrintAllQR} className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-2 transition-colors">
                     <Printer size={14} /> Stampa {shipmentPallets.length} QR
                   </button>
                 )}
               </div>
               
               <div className="flex-grow space-y-3 overflow-y-auto max-h-[400px] pr-2">
                 {comparison.map((row, idx) => (
                    <div key={idx} className={`p-3 border rounded-xl flex flex-col gap-2 ${row.difference === 0 ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-200'}`}>
                       <div className="flex justify-between items-start">
                         <div>
                            <p className="font-bold text-sm text-slate-800 leading-tight">{row.productCode}</p>
                            <p className="text-xs text-slate-500 truncate max-w-[200px]">{row.description}</p>
                         </div>
                         {row.difference === 0 ? (
                           <CheckCircle2 size={24} className="text-emerald-500 shrink-0" />
                         ) : (
                           <div className="text-right">
                              <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${row.difference < 0 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                                {row.difference > 0 ? '+' : ''}{row.difference} colli
                              </span>
                           </div>
                         )}
                       </div>
                       
                       <div className="flex justify-between text-xs mt-1">
                          <div className="font-medium text-slate-500"><span className="text-slate-400">Attesi:</span> {row.quantityBoxes}</div>
                          <div className="font-bold text-slate-900"><span className="text-slate-400 font-medium">Letti:</span> {row.verifiedBoxes}</div>
                       </div>
                    </div>
                 ))}
                 {comparison.length === 0 && (
                   <div className="py-8 text-center text-slate-400 italic text-sm">Nessuna riga nel DDT</div>
                 )}
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
