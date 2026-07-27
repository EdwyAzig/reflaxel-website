import React from 'react';
import type { SupplierDocKind, SupplierElectronicDocument } from './types';
import { getSupplierBrand } from './branding';
import { FlexiusIndustriesLogo, SupplierLogoMark } from './SupplierLogoMarks';

const KIND_LABELS: Record<SupplierDocKind, string> = {
  FATTURA: 'FATTURA',
  DDT: 'DOCUMENTO DI TRASPORTO (DDT)',
  LISTINO: 'LISTINO PREZZI',
};

function fmtMoney(n: number): string {
  return n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function fmtDateTime(iso: string): string {
  const [datePart, timePart] = iso.split('T');
  if (!timePart) return fmtDate(iso);
  const [h, min] = timePart.split(':');
  return `${fmtDate(datePart)} ${h}:${min}`;
}

function fmtQty(n: number, unit: string): string {
  if (unit === 'MQ') return n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return String(n);
}

interface Props {
  document: SupplierElectronicDocument;
  className?: string;
}

export const SupplierDocumentPreview: React.FC<Props> = ({ document: doc, className = '' }) => {
  const kindLabel = KIND_LABELS[doc.kind];
  const branding = doc.branding ?? {
    ...getSupplierBrand(doc.category),
    supplierLogoUrl: '',
    buyerLogoUrl: '',
  };
  const metadata = doc.metadata ?? {
    issueDateTime: `${doc.documentDate}T09:00:00`,
    sdiProtocol: 'DEMO',
    rea: getSupplierBrand(doc.category).rea,
    shareCapital: getSupplierBrand(doc.category).shareCapital,
    iban: getSupplierBrand(doc.category).iban,
    bankName: getSupplierBrand(doc.category).bankName,
  };
  const accent = branding.accentColor;

  return (
    <div className={`supplier-doc-preview mx-auto ${className}`}>
      <div
        className="bg-white text-slate-900 shadow-xl border border-slate-200 mx-auto overflow-hidden"
        style={{ width: '210mm', minHeight: '297mm', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '11px', lineHeight: 1.35 }}
      >
        {/* Accent stripe */}
        <div style={{ height: 4, background: `linear-gradient(90deg, ${accent}, ${accent}88)` }} />

        {/* Header with logos */}
        <div className="px-8 pt-5 pb-4 border-b border-slate-200">
          <div className="flex justify-between items-start gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <SupplierLogoMark
                category={doc.category}
                className="h-14 shrink-0 rounded-md"
                style={{ width: 200, minWidth: 160 }}
              />
              <div className="min-w-0 pt-1">
                <p className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: accent }}>
                  {branding.tagline}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">{branding.website}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div
                className="inline-block px-3 py-1 rounded text-[10px] font-bold uppercase tracking-wider text-white mb-2"
                style={{ backgroundColor: accent }}
              >
                {kindLabel}
              </div>
              <p className="font-bold text-xl text-slate-900 tabular-nums">n. {doc.documentNumber}</p>
              <p className="text-slate-600 mt-1 text-xs">
                <span className="font-semibold">Data documento:</span> {fmtDate(doc.documentDate)}
              </p>
              <p className="text-slate-500 text-[10px] mt-0.5">
                Emesso il {fmtDateTime(metadata.issueDateTime)}
              </p>
              {doc.receptionDate && doc.receptionDate !== doc.documentDate && (
                <p className="text-slate-500 text-[10px]">
                  Ricezione SdI: {fmtDate(doc.receptionDate)}
                </p>
              )}
            </div>
          </div>

          {metadata.orderReference && (
            <div
              className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium"
              style={{ backgroundColor: branding.accentLight, color: accent }}
            >
              <span className="font-bold">Rif. ordine:</span> {metadata.orderReference}
            </div>
          )}

          {doc.kind === 'LISTINO' && metadata.listinoValidFrom && metadata.listinoValidTo && (
            <div className="mt-3 text-xs text-slate-600">
              <span className="font-semibold">Validità listino:</span>{' '}
              {fmtDate(metadata.listinoValidFrom)} — {fmtDate(metadata.listinoValidTo)}
            </div>
          )}
        </div>

        {/* Parties */}
        <div className="grid grid-cols-2 gap-0 border-b border-slate-300">
          <div className="px-8 py-4 border-r border-slate-300" style={{ backgroundColor: `${branding.accentLight}80` }}>
            <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: accent }}>
              Cedente / Prestatore
            </p>
            <p className="font-bold text-sm text-slate-900">{doc.supplier.name}</p>
            <p className="text-xs text-slate-600 mt-1">{doc.supplier.address}</p>
            <p className="text-xs text-slate-600">
              {doc.supplier.zip} {doc.supplier.city} ({doc.supplier.province})
            </p>
            <p className="text-xs text-slate-600 mt-2">
              P.IVA {doc.supplier.vat} · C.F. {doc.supplier.taxId}
            </p>
            <p className="text-[10px] text-slate-500 mt-1">
              {metadata.rea} · {metadata.shareCapital}
            </p>
            {doc.supplier.phone && <p className="text-xs text-slate-500 mt-1">Tel. {doc.supplier.phone}</p>}
            {doc.supplier.email && <p className="text-xs text-slate-500">{doc.supplier.email}</p>}
          </div>
          <div className="px-8 py-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Cessionario / Committente
            </p>
            <div className="flex items-start gap-3">
              <FlexiusIndustriesLogo className="h-10 shrink-0" style={{ maxWidth: 140 }} />
              <div>
                <p className="font-bold text-sm text-slate-900">{doc.buyer.name}</p>
                <p className="text-xs text-slate-600 mt-1">{doc.buyer.address}</p>
                <p className="text-xs text-slate-600">
                  {doc.buyer.zip} {doc.buyer.city} ({doc.buyer.province})
                </p>
                <p className="text-xs text-slate-600 mt-2">
                  P.IVA {doc.buyer.vat} · C.F. {doc.buyer.taxId}
                </p>
                {doc.buyer.recipientCode && (
                  <p className="text-xs text-slate-500 mt-1">Cod. destinatario: {doc.buyer.recipientCode}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Related documents */}
        {doc.relatedDocuments && doc.relatedDocuments.length > 0 && (
          <div className="px-8 py-2.5 border-b text-xs" style={{ backgroundColor: branding.accentLight, color: accent }}>
            <span className="font-bold uppercase tracking-wide mr-2">Documenti collegati:</span>
            {doc.relatedDocuments.map((rel, i) => (
              <span key={i}>
                {i > 0 && ' · '}
                {rel.type} n. {rel.number} del {fmtDate(rel.date)}
                {rel.lineRefs ? ` (righe ${rel.lineRefs})` : ''}
              </span>
            ))}
          </div>
        )}

        {/* Lines table */}
        <div className="px-8 py-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            {doc.kind === 'LISTINO' ? 'Articoli a listino' : 'Dettaglio linee'}
          </p>
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-y border-slate-300 text-white" style={{ backgroundColor: accent }}>
                <th className="text-left py-2 px-2 font-bold w-8">#</th>
                <th className="text-left py-2 px-2 font-bold">Descrizione</th>
                <th className="text-right py-2 px-2 font-bold w-16">Q.tà</th>
                <th className="text-center py-2 px-2 font-bold w-10">U.M.</th>
                <th className="text-right py-2 px-2 font-bold w-20">Prezzo</th>
                <th className="text-right py-2 px-2 font-bold w-14">Sc.%</th>
                <th className="text-right py-2 px-2 font-bold w-24">Importo</th>
                <th className="text-right py-2 px-2 font-bold w-10">IVA</th>
              </tr>
            </thead>
            <tbody>
              {doc.lines.map((line, idx) => (
                <tr
                  key={line.lineNumber}
                  className={`border-b border-slate-200 ${line.isReference ? 'bg-slate-50 italic text-slate-500' : idx % 2 === 1 ? 'bg-slate-50/40' : ''}`}
                >
                  <td className="py-2 px-2 text-slate-500">{line.lineNumber}</td>
                  <td className="py-2 px-2">
                    <span className={line.isReference ? '' : 'font-medium text-slate-800'}>{line.description}</span>
                    {line.productCode && !line.isReference && (
                      <span className="block text-[10px] text-slate-400 font-mono mt-0.5">{line.productCode}</span>
                    )}
                    {line.notes && (
                      <span className="block text-[10px] text-slate-400 mt-0.5">{line.notes}</span>
                    )}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">{line.isReference ? '—' : fmtQty(line.quantity, line.unit)}</td>
                  <td className="py-2 px-2 text-center text-slate-500">{line.isReference ? '' : line.unit}</td>
                  <td className="py-2 px-2 text-right tabular-nums">{line.isReference ? '' : fmtMoney(line.unitPrice)}</td>
                  <td className="py-2 px-2 text-right tabular-nums text-slate-500">
                    {line.discountPct ? `${line.discountPct}%` : ''}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-medium">
                    {line.isReference ? '' : fmtMoney(line.amount)}
                  </td>
                  <td className="py-2 px-2 text-right text-slate-500">{line.isReference ? '' : `${line.vatPct}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Transport */}
        {doc.transport && (
          <div className="px-8 py-3 border-t border-slate-200 text-xs text-slate-600 grid grid-cols-2 gap-4">
            <div>
              <span className="font-bold text-slate-700">Trasporto a mezzo:</span>{' '}
              {doc.transport.carrier ?? 'Vettore proprio'}
              {doc.transport.reason && ` · Causale: ${doc.transport.reason}`}
              {doc.transport.packages != null && ` · ${doc.transport.packages} colli`}
            </div>
            <div className="text-right">
              {(doc.transport.grossWeightKg != null || doc.transport.netWeightKg != null) && (
                <>
                  {doc.transport.grossWeightKg != null && `Lordo ${fmtMoney(doc.transport.grossWeightKg)} kg`}
                  {doc.transport.netWeightKg != null && ` · Netto ${fmtMoney(doc.transport.netWeightKg)} kg`}
                </>
              )}
              {doc.transport.trackingCode && (
                <p className="text-[10px] text-slate-400 mt-0.5 font-mono">Tracking: {doc.transport.trackingCode}</p>
              )}
            </div>
          </div>
        )}

        {/* Totals + payment */}
        {doc.kind !== 'LISTINO' && (
          <div className="px-8 py-4 border-t border-slate-300 flex justify-between gap-8">
            <div className="text-xs text-slate-600 flex-1 max-w-xs">
              {doc.paymentTerms && doc.paymentTerms.length > 0 && (
                <>
                  <p className="font-bold text-slate-700 mb-2 uppercase tracking-wide text-[10px]">Modalità di pagamento</p>
                  {doc.paymentTerms.map((p, i) => (
                    <p key={i} className="mb-1">
                      {p.method} — scad. {fmtDate(p.dueDate)} — € {fmtMoney(p.amount)}
                    </p>
                  ))}
                  <p className="mt-3 text-[10px] text-slate-400">
                    {metadata.bankName}<br />
                    IBAN {metadata.iban}
                  </p>
                </>
              )}
            </div>
            <div className="w-56 text-sm border border-slate-300 shrink-0">
              <div className="flex justify-between px-3 py-2 border-b border-slate-200">
                <span className="text-slate-600">Imponibile</span>
                <span className="font-medium tabular-nums">€ {fmtMoney(doc.totals.taxable)}</span>
              </div>
              <div className="flex justify-between px-3 py-2 border-b border-slate-200">
                <span className="text-slate-600">IVA 22%</span>
                <span className="font-medium tabular-nums">€ {fmtMoney(doc.totals.vat)}</span>
              </div>
              <div className="flex justify-between px-3 py-2 font-bold text-white" style={{ backgroundColor: accent }}>
                <span>TOTALE</span>
                <span className="tabular-nums">€ {fmtMoney(doc.totals.total)}</span>
              </div>
            </div>
          </div>
        )}

        {/* SdI footer */}
        <div className="px-8 py-4 mt-auto border-t-2 border-slate-200 bg-slate-50 text-[9px] text-slate-500 leading-relaxed">
          {doc.kind === 'FATTURA' && (
            <p className="mb-2 font-semibold text-slate-600">
              Fattura elettronica inviata allo SDI — Identificativo: {metadata.sdiProtocol}
            </p>
          )}
          <p>
            Documento dimostrativo Flexius Demo · Dati, P.IVA, IBAN e protocolli SdI sono fittizi.
            Non ha valore fiscale né commerciale.
          </p>
          <div className="mt-2 flex justify-between text-[8px] text-slate-400 font-mono">
            <span>{doc.supplier.name} · {metadata.rea}</span>
            <span>{doc.id}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SupplierDocumentPreview;
