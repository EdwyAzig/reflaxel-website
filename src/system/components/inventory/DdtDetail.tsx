import React, { useEffect, useState } from 'react';
import {
  ArrowLeft, AlertCircle, Check, Edit2, ScanLine, CheckSquare, FileText, Mail, Cloud, Eye,
} from 'lucide-react';
import type { Shipment, ShipmentItem, VaultDocument } from '@cms/types';
import type { MaterialCategory } from '@cms/types';
import { DataTable } from '@cms/components/DataTable';
import { DdtStatusBadge } from './DdtStatusBadge';
import { DdtAllocationPanel } from './DdtAllocationPanel';
import { aggregateShipmentItems, isDdtReadyToConfirm, getShipmentIncompleteIssues, isShipmentItemMissingColli, shipmentItemNeedsM2PerBox } from '@cms/utils/inventoryHelpers';
import { buildDdtHighlights } from '@cms/utils/ddtItemParsing';
import { categoryUsesSqm, getCategoryLabel } from '@cms/utils/materialCategories';
import { api } from '@cms/services/api';
import { DocumentPreviewModal } from './DocumentPreviewModal';
interface DdtDetailProps {
  shipment: Shipment;
  viewMode: 'DETAIL' | 'SUMMARY';
  onViewModeChange: (mode: 'DETAIL' | 'SUMMARY') => void;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCancel: () => void;
  onConfirm: () => void;
  categories: MaterialCategory[];
  purchaseRequests: any[];
  onPurchaseRequestStatusChange: (prId: string, status: string) => void;
}

export const DdtDetail: React.FC<DdtDetailProps> = ({
  shipment,
  viewMode,
  onViewModeChange,
  onBack,
  onEdit,
  onDelete,
  onCancel,
  onConfirm,
  categories,
  purchaseRequests,
  onPurchaseRequestStatusChange,
}) => {
  const displayItems =
    viewMode === 'DETAIL' ? shipment.items : aggregateShipmentItems(shipment.items);
  const highlights = buildDdtHighlights(shipment.items, categories);
  const incomplete = getShipmentIncompleteIssues(shipment.items, categories);
  const readyToConfirm =
    shipment.status === 'PROVISIONAL' && isDdtReadyToConfirm(shipment.items, categories);

  const linkedPr = shipment.purchaseRequestId
    ? purchaseRequests.find((pr) => pr.id === shipment.purchaseRequestId)
    : null;

  const [linkedDocs, setLinkedDocs] = useState<VaultDocument[]>([]);
  const [previewDoc, setPreviewDoc] = useState<VaultDocument | null>(null);

  useEffect(() => {
    api.getShipmentDocuments(shipment.id)
      .then((res) => setLinkedDocs(res.items))
      .catch(console.error);
  }, [shipment.id]);

  return (
    <div className="bg-white shadow-sm rounded-lg overflow-hidden border border-slate-200 animate-in slide-in-from-right-4 fade-in">
      <div className="bg-slate-50 border-b border-slate-200 p-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-1.5 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors"
          >
            <ArrowLeft size={18} className="text-slate-500" />
          </button>
          <div>
            <h3 className="font-bold text-slate-800 flex items-center gap-2 flex-wrap">
              {shipment.documentNumber}
              <DdtStatusBadge status={shipment.status} size="md" />
            </h3>
            <p className="text-xs text-slate-500">
              {shipment.date} • {shipment.supplier}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 flex-wrap justify-end">
          <div className="flex gap-2 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => onViewModeChange('DETAIL')}
              className={`px-3 py-1.5 text-sm font-bold rounded transition-all ${
                viewMode === 'DETAIL'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dettaglio
            </button>
            <button
              onClick={() => onViewModeChange('SUMMARY')}
              className={`px-3 py-1.5 text-sm font-bold rounded transition-all ${
                viewMode === 'SUMMARY'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Riepilogo
            </button>
          </div>
          {shipment.status === 'PROVISIONAL' && (
            <>
              <button
                onClick={onEdit}
                className="px-3 py-1.5 text-sm font-bold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Edit2 size={14} /> Modifica
              </button>
              <button
                onClick={() => {
                  window.location.href = `/?tab=warehouse&receiveDdt=${shipment.id}`;
                }}
                className="px-3 py-1.5 text-sm font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 flex items-center gap-1.5"
              >
                <ScanLine size={14} /> Ricevi bancali
              </button>
            </>
          )}
          <div className="flex gap-6 text-right">
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold">Colli</p>
              <p className="font-bold text-slate-700">{shipment.totalBoxes}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold">Mq Totali</p>
              <p className="font-bold text-blue-600 text-lg">
                {typeof shipment.totalSqm === 'number'
                  ? shipment.totalSqm.toFixed(2)
                  : String(shipment.totalSqm || '0')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {readyToConfirm && !incomplete.hasIssues && (
        <div className="mx-4 mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 font-medium">
          Pronto per conferma: tutte le righe hanno codice e quantità.
        </div>
      )}

      {shipment.status === 'PROVISIONAL' && incomplete.hasIssues && (
        <div className="mx-4 mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            {incomplete.missingColli.length} righe con colli da calcolare
          </p>
          <p className="mt-1 text-amber-800">
            {incomplete.needsM2PerBox.length > 0
              ? `Imposta mq/collo sulla scheda prodotto (es. 1,44) o durante un ordine: i colli verranno calcolati automaticamente sui DDT provvisori. Puoi confermare il DDT anche solo con i mq.`
              : 'Puoi confermare il DDT con i soli mq; i colli possono essere completati dopo.'}
          </p>
        </div>
      )}

      {(shipment.status === 'CONFIRMED' || shipment.status === 'PROVISIONAL') && (
        <DdtAllocationPanel shipmentId={shipment.id} />
      )}

      {linkedDocs.length > 0 && (
        <div className="mx-4 mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Documenti collegati
          </p>
          <ul className="space-y-2">
            {linkedDocs.map((doc) => (
              <li
                key={`${doc.source}-${doc.id}`}
                className="flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-slate-50 border border-slate-100"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText size={16} className="text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-800 truncate">{doc.filename}</span>
                  {doc.source === 'EMAIL' ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-indigo-600 shrink-0">
                      <Mail size={10} /> Email
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-600 shrink-0">
                      <Cloud size={10} /> Upload
                    </span>
                  )}
                  {doc.detectedType && (
                    <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0">{doc.detectedType}</span>
                  )}
                </div>
                <button
                  onClick={() => setPreviewDoc(doc)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 shrink-0"
                  title="Anteprima"
                >
                  <Eye size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />

      {viewMode === 'SUMMARY' && highlights.length > 0 && (
        <div className="mx-4 mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-800 mb-2">
            Riepilogo articoli speciali
          </p>
          <ul className="space-y-1.5">
            {highlights.map((note, i) => (
              <li key={i} className="text-sm text-amber-900 flex items-start gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <DdtItemsTable items={displayItems} categories={categories} />

      {linkedPr && (
        <PurchaseRequestComparison
          linkedPr={linkedPr}
          shipment={shipment}
          shipmentStatus={shipment.status}
          onStatusChange={(status) => onPurchaseRequestStatusChange(linkedPr.id, status)}
        />
      )}

      <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex justify-between items-center flex-wrap gap-3">
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={onBack}
            className="px-4 py-2 text-slate-600 hover:text-slate-800 font-bold transition-colors"
          >
            Chiudi
          </button>
          {shipment.status === 'PROVISIONAL' && (
            <button
              onClick={onDelete}
              className="px-4 py-2 text-red-600 hover:text-red-800 font-bold transition-colors"
            >
              Elimina
            </button>
          )}
          {shipment.status === 'CONFIRMED' && (
            <button
              onClick={onCancel}
              className="px-4 py-2 text-red-600 hover:text-red-800 font-bold transition-colors border border-red-200 rounded-lg bg-red-50 hover:bg-red-100"
              title="Storna stock e imposta a CANCELLED"
            >
              Annulla DDT (storno)
            </button>
          )}
        </div>
        {shipment.status === 'PROVISIONAL' && (
          <button
            onClick={onConfirm}
            disabled={!readyToConfirm}
            title={
              !readyToConfirm
                ? 'Ogni riga deve avere codice e quantità (mq o pezzi)'
                : incomplete.hasIssues
                  ? 'Conferma con mq; i colli si completeranno quando mq/collo è noto'
                  : undefined
            }
            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check size={16} /> Conferma DDT
          </button>
        )}
      </div>
    </div>
  );
};

function formatItemColli(item: ShipmentItem, categories: MaterialCategory[]): string {
  if (item.unitType === 'PIECES' || !categoryUsesSqm(item.category, categories)) {
    return `${item.quantityPieces ?? item.quantityBoxes ?? 0} pz`;
  }
  if (item.quantityBoxes === -1 || item.isND) return 'ND';
  if (isShipmentItemMissingColli(item, categories)) return 'Mancano';
  return String(item.quantityBoxes ?? 0);
}

function DdtItemsTable({
  items,
  categories,
}: {
  items: ShipmentItem[];
  categories: MaterialCategory[];
}) {
  return (
    <>
      <div className="md:hidden divide-y divide-slate-100">
        {items.map((item, idx) => (
          <div key={idx} className={`p-4 ${isShipmentItemMissingColli(item, categories) ? 'bg-amber-50/60' : ''}`}>
            <p className="font-mono font-bold text-sm text-slate-800">{item.productCode}</p>
            <p className="text-sm text-slate-600 mt-0.5">{item.description}</p>
            {isShipmentItemMissingColli(item, categories) && (
              <p className="text-xs text-amber-800 font-medium mt-1">
                Colli in attesa
                {shipmentItemNeedsM2PerBox(item, categories) ? ' — serve mq/collo prodotto' : ''}
              </p>
            )}
            <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">
              <span>{item.format || '-'}</span>
              <span>{getCategoryLabel(item.category, categories)}</span>
              <span className={`font-bold ${isShipmentItemMissingColli(item, categories) ? 'text-amber-700' : 'text-slate-700'}`}>
                {formatItemColli(item, categories)}
                {!isShipmentItemMissingColli(item, categories) && item.unitType !== 'PIECES' && categoryUsesSqm(item.category, categories) ? ' colli' : ''}
              </span>
              {(item.unitType === 'SQM' || categoryUsesSqm(item.category, categories)) && (
                <span className="font-bold text-blue-600">
                  {item.quantitySqm === -1
                    ? 'ND'
                    : `${typeof item.quantitySqm === 'number' ? item.quantitySqm.toFixed(2) : item.quantitySqm} mq`}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block">
        <DataTable variant="bordered" flat>
          <thead>
            <tr className="bg-white border-b border-slate-200">
              <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-100">
                Codice
              </th>
              <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-100 col-wrap">
                Descrizione
              </th>
              <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-100">
                Formato
              </th>
              <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-100">
                Categoria
              </th>
              <th className="px-4 py-2 text-right text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-100">
                Colli
              </th>
              <th className="px-4 py-2 text-right text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-100">
                Mq
              </th>
              <th className="px-4 py-2 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">
                Mq/collo
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const missingColli = isShipmentItemMissingColli(item, categories);
              const needsM2 = shipmentItemNeedsM2PerBox(item, categories);
              const usesSqm = item.unitType === 'SQM' || categoryUsesSqm(item.category, categories);
              return (
              <tr key={idx} className={`hover:bg-slate-50 border-b border-slate-100 last:border-0 ${missingColli ? 'bg-amber-50/50' : ''}`}>
                <td className="px-4 py-2 text-sm font-mono font-bold text-slate-700 border-r border-slate-100">
                  {item.productCode}
                </td>
                <td className="px-4 py-2 text-sm text-slate-600 border-r border-slate-100 col-wrap">
                  {item.description}
                </td>
                <td className="px-4 py-2 text-sm text-slate-500 border-r border-slate-100">
                  {item.format}
                </td>
                <td className="px-4 py-2 text-sm text-slate-500 border-r border-slate-100">
                  {getCategoryLabel(item.category, categories)}
                </td>
                <td className={`px-4 py-2 text-sm text-right font-medium border-r border-slate-100 ${missingColli ? 'text-amber-700 font-bold' : 'text-slate-600'}`}>
                  {usesSqm ? formatItemColli(item, categories) : '—'}
                  {missingColli && (
                    <span className="block text-[10px] font-normal text-amber-700">da completare</span>
                  )}
                </td>
                <td className="px-4 py-2 text-sm text-right font-bold text-slate-800 border-r border-slate-100">
                  {usesSqm
                    ? item.quantitySqm === -1
                      ? 'ND'
                      : typeof item.quantitySqm === 'number'
                        ? item.quantitySqm.toFixed(2)
                        : String(item.quantitySqm || '0')
                    : '—'}
                </td>
                <td className="px-4 py-2 text-sm text-right text-slate-600">
                  {usesSqm ? (
                    needsM2 ? (
                      <span className="text-amber-700 font-semibold text-xs">Da impostare</span>
                    ) : Number(item.m2PerBox) > 0 ? (
                      Number(item.m2PerBox).toFixed(4)
                    ) : (
                      '—'
                    )
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            );})}
          </tbody>
        </DataTable>
      </div>
    </>
  );
}

function PurchaseRequestComparison({
  linkedPr,
  shipment,
  shipmentStatus,
  onStatusChange,
}: {
  linkedPr: any;
  shipment: Shipment;
  shipmentStatus?: string;
  onStatusChange: (status: string) => void;
}) {
  return (
    <div className="bg-purple-50 p-4 border-t border-purple-100">
      <div className="flex justify-between items-center mb-3">
        <h4 className="font-bold text-purple-900 flex items-center gap-2">
          <CheckSquare size={18} /> Confronto con Ordine Acquisto {linkedPr.internalId}
        </h4>
        {shipmentStatus === 'PROVISIONAL' && (
          <select
            className="text-sm font-bold text-purple-700 bg-white border border-purple-200 rounded px-2 py-1 outline-none focus:ring-2 ring-purple-500"
            value={linkedPr.status}
            onChange={(e) => onStatusChange(e.target.value)}
          >
            <option value="ORDER_CONFIRMED">Ordine Confermato</option>
            <option value="MATERIAL_INCOMING">Materiale in arrivo</option>
            <option value="PARTIAL">Arrivato Parziale</option>
            <option value="COMPLETED">Arrivato Completo</option>
          </select>
        )}
      </div>
      <div className="hidden md:block bg-white rounded border border-purple-200 overflow-hidden text-sm">
        <DataTable flat variant="bordered">
          <thead className="bg-purple-100/50">
            <tr>
              <th className="px-3 py-2 text-left font-bold text-purple-900 border-r border-purple-100">
                Prodotto PR
              </th>
              <th className="px-3 py-2 text-right font-bold text-purple-900 border-r border-purple-100">
                Ordinato
              </th>
              <th className="px-3 py-2 text-right font-bold text-purple-900 border-r border-purple-100">
                DDT
              </th>
              <th className="px-3 py-2 text-right font-bold text-purple-900">Diff</th>
            </tr>
          </thead>
          <tbody>
            {linkedPr.items?.map((prItem: any) => {
              const prCode = prItem.catalogProduct?.supplierCode;
              const ddtSqm = shipment.items
                .filter((i) => i.productCode === prCode)
                .reduce((acc, i) => acc + (Number(i.quantitySqm) || 0), 0);
              const ddtBoxes = shipment.items
                .filter((i) => i.productCode === prCode)
                .reduce((acc, i) => acc + (Number(i.quantityBoxes) || 0), 0);
              const isMq = prItem.unit === 'mq';
              const diff = isMq ? ddtSqm - prItem.quantity : ddtBoxes - prItem.quantity;
              const diffColor =
                diff < 0 ? 'text-red-600' : diff > 0 ? 'text-blue-600' : 'text-green-600';

              return (
                <tr key={prItem.id} className="border-t border-purple-100">
                  <td className="px-3 py-2 border-r border-purple-100">
                    <div className="font-bold text-slate-800 font-mono text-xs">{prCode || 'N/A'}</div>
                    <div className="text-slate-600 text-xs truncate">
                      {prItem.catalogProduct?.name}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right border-r border-purple-100 font-medium">
                    {prItem.quantity} <span className="text-xs text-slate-400">{prItem.unit}</span>
                  </td>
                  <td className="px-3 py-2 text-right border-r border-purple-100 font-medium">
                    {isMq ? (ddtSqm || 0).toFixed(2) : ddtBoxes || 0}{' '}
                    <span className="text-xs text-slate-400">{prItem.unit}</span>
                  </td>
                  <td className={`px-3 py-2 text-right font-bold ${diffColor}`}>
                    {diff > 0 ? '+' : ''}
                    {isMq ? diff.toFixed(2) : diff}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      </div>
    </div>
  );
}
