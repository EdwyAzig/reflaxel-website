import React from 'react';
import { FileText, ChevronRight, Trash2 } from 'lucide-react';
import type { Shipment } from '@cms/types';
import type { MaterialCategory } from '@cms/types';
import { DdtStatusBadge } from './DdtStatusBadge';
import { countShipmentPieces, getShipmentIncompleteIssues } from '@cms/utils/inventoryHelpers';

interface DdtListProps {
  shipments: Shipment[];
  categories: MaterialCategory[];
  onSelect: (shipment: Shipment) => void;
  onDelete?: (e: React.MouseEvent, id: string) => void;
}

export const DdtList: React.FC<DdtListProps> = ({
  shipments,
  categories,
  onSelect,
  onDelete,
}) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in">
    {shipments.map((shipment) => {
      const pieceCount = countShipmentPieces(shipment.items, categories);
      const incomplete = getShipmentIncompleteIssues(shipment.items, categories);
      const canDelete = shipment.status === 'PROVISIONAL' || !shipment.status;

      return (
        <div
          key={shipment.id}
          onClick={() => onSelect(shipment)}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all cursor-pointer group relative"
        >
          {canDelete && onDelete && (
            <button
              onClick={(e) => onDelete(e, shipment.id)}
              className="absolute top-4 right-4 text-slate-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors z-10"
              title="Elimina DDT provvisorio"
            >
              <Trash2 size={16} />
            </button>
          )}

          <div className="flex items-center gap-3 mb-3 pr-8">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
              <FileText size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-bold text-slate-800 text-sm">{shipment.documentNumber}</p>
                <DdtStatusBadge status={shipment.status} />
                {incomplete.hasIssues && shipment.status === 'PROVISIONAL' && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                    Colli auto
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">{shipment.date}</p>
            </div>
          </div>
          <div className="mb-4">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Fornitore</p>
            <p className="text-sm font-medium text-slate-700 truncate">{shipment.supplier}</p>
          </div>
          <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
            <div className="flex gap-4">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Mq</span>
                <span className="text-sm font-bold text-slate-800">
                  {typeof shipment.totalSqm === 'number'
                    ? shipment.totalSqm.toFixed(2)
                    : String(shipment.totalSqm || '0')}
                </span>
              </div>
              {pieceCount > 0 && (
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Pezzi</span>
                  <span className="text-sm font-bold text-indigo-700">{pieceCount}</span>
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Righe</span>
                <span className="text-sm font-bold text-slate-600">{shipment.items?.length || 0}</span>
              </div>
            </div>
            <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
          </div>
        </div>
      );
    })}
    {shipments.length === 0 && (
      <div className="col-span-full text-center py-12 text-slate-400">Nessun DDT trovato.</div>
    )}
  </div>
);
