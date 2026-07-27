import React, { useEffect, useState } from 'react';
import { Loader2, Package } from 'lucide-react';
import { api } from '@cms/services/api';
import type { ShipmentAllocationLine } from '@cms/types';

interface DdtAllocationPanelProps {
  shipmentId: string;
}

export const DdtAllocationPanel: React.FC<DdtAllocationPanelProps> = ({ shipmentId }) => {
  const [lines, setLines] = useState<ShipmentAllocationLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState<Record<string, number>>({});

  useEffect(() => {
    setLoading(true);
    api
      .getShipmentAllocation(shipmentId)
      .then((data) => {
        setLines(data.lines || []);
        setTotals(data.totals || {});
      })
      .catch(() => {
        setLines([]);
        setTotals({});
      })
      .finally(() => setLoading(false));
  }, [shipmentId]);

  if (loading) {
    return (
      <div className="mx-4 mt-4 flex items-center gap-2 text-slate-400 text-sm py-2">
        <Loader2 size={14} className="animate-spin" />
        Caricamento allocazione pallet...
      </div>
    );
  }

  if (!lines.length) return null;

  const declaredTotal = totals.declaredBoxes ?? 0;
  const allocatedTotal = totals.allocatedBoxes ?? 0;
  const residualTotal = Math.max(0, declaredTotal - allocatedTotal);
  const hasResidual = residualTotal > 0;

  return (
    <div className="mx-4 mt-4 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h4 className="font-bold text-indigo-900 flex items-center gap-2 text-sm">
          <Package size={16} />
          Allocazione pallet
        </h4>
        {hasResidual && (
          <span className="text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
            Residuo da ricevere
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 mb-3 text-center">
        <div className="bg-white rounded-lg p-2 border border-indigo-100">
          <p className="text-[10px] text-slate-400 font-bold uppercase">Dichiarato</p>
          <p className="font-bold text-slate-800 text-sm">{totals.declaredBoxes ?? 0} colli</p>
        </div>
        <div className="bg-white rounded-lg p-2 border border-indigo-100">
          <p className="text-[10px] text-slate-400 font-bold uppercase">Ricevuto</p>
          <p className="font-bold text-green-700 text-sm">{totals.allocatedBoxes ?? 0} colli</p>
        </div>
        <div className="bg-white rounded-lg p-2 border border-indigo-100">
          <p className="text-[10px] text-slate-400 font-bold uppercase">Residuo</p>
          <p className={`font-bold text-sm ${hasResidual ? 'text-amber-700' : 'text-slate-600'}`}>
            {residualTotal} colli
          </p>
        </div>
      </div>
      <div className="space-y-1.5 max-h-40 overflow-y-auto">
        {lines.map((line) => (
          <div
            key={line.lineIndex}
            className="flex justify-between items-center text-xs bg-white rounded-lg px-3 py-2 border border-indigo-50"
          >
            <span className="font-mono font-bold text-slate-700 truncate flex-1">{line.productCode}</span>
            <span className="text-slate-500 mx-2">
              {line.allocatedBoxes}/{line.declaredBoxes} colli
            </span>
            {line.declaredBoxes > line.allocatedBoxes && (
              <span className="text-amber-600 font-bold">
                −{line.declaredBoxes - line.allocatedBoxes}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
