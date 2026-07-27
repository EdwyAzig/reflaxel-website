import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Printer, X } from 'lucide-react';
import { DOC_HEADER_IMG } from '@cms/utils/documentAssets';
import { downloadMultiPagePdfFromElement, printMultiPagePdfPreviewFromElement } from '@cms/utils/documentPdf';
import { useOrganization } from '@cms/contexts/OrganizationContext';
import {
  buildPaymentReportSummary,
  buildFilterSummaryText,
  computeMonthPaymentTotals,
  computeReportOutlookBuckets,
  formatDaysUntilDue,
  formatInvoiceAmount,
  formatInvoiceDate,
  getPaymentRowStatusLabel,
  getReportPeriodLabel,
  getReportReferenceDate,
  addCalendarMonths,
  groupPaymentsByDueDate,
  groupPaymentsBySupplier,
  isPaymentOverdue,
  startOfDay,
  type SupplierInvoiceStatusFilter,
  type SupplierPaymentRow,
} from '@cms/utils/supplierInvoices';

/** Stile corporate — tabelle semplici, PDF-safe. */
const R = {
  font: 'Arial, Helvetica, "Segoe UI", sans-serif',
  ink: '#1a1a1a',
  muted: '#555555',
  faint: '#888888',
  line: '#cccccc',
  headBg: '#1e293b',
  headFg: '#ffffff',
  zebra: '#f5f5f5',
  groupBg: '#e8eaed',
} as const;

const cell = {
  border: `1px solid ${R.line}`,
  padding: '6px 9px',
  verticalAlign: 'top' as const,
  fontSize: 9,
  color: R.ink,
  lineHeight: 1.5,
};

const th = {
  ...cell,
  background: R.headBg,
  color: R.headFg,
  fontWeight: 700,
  fontSize: 8,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.04em',
  padding: '6px 9px',
};

const sectionGap = 14;
const sectionTitle: React.CSSProperties = {
  margin: '0 0 6px',
  fontSize: 9,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: R.ink,
};


export interface SupplierPaymentReportStats {
  totalUnpaid: number;
  totalPaid: number;
  overdueCount: number;
  overdueAmount: number;
  dueSoonCount: number;
  dueSoonAmount: number;
  thisMonthCount: number;
  thisMonthAmount: number;
  nextMonthCount: number;
  nextMonthAmount: number;
  unpaidCount: number;
}

interface SupplierPaymentReportModalProps {
  open: boolean;
  onClose: () => void;
  rows: SupplierPaymentRow[];
  allRows: SupplierPaymentRow[];
  stats: SupplierPaymentReportStats;
  statusFilter: SupplierInvoiceStatusFilter;
  supplierName?: string;
  dueFrom?: string;
  dueTo?: string;
  searchTerm?: string;
}

function buildFilterSummary(props: SupplierPaymentReportModalProps): string {
  return buildFilterSummaryText({
    statusFilter: props.statusFilter,
    supplierName: props.supplierName,
    dueFrom: props.dueFrom,
    dueTo: props.dueTo,
    searchTerm: props.searchTerm,
  });
}

function pctOf(value: number, total: number): string {
  if (total <= 0) return '—';
  return `${Math.round((value / total) * 100)}%`;
}

export function SupplierPaymentReportModal(props: SupplierPaymentReportModalProps) {
  const { open, onClose, rows, allRows, stats } = props;
  const { organization } = useOrganization();
  const paperRef = useRef<HTMLDivElement>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const companyName = organization?.legalName ?? organization?.name ?? 'ALDEM s.r.l.';
  const generatedAt = useMemo(
    () => new Date().toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' }),
    [open],
  );
  const reportPeriodLabel = getReportPeriodLabel({
    statusFilter: props.statusFilter,
    dueFrom: props.dueFrom,
    dueTo: props.dueTo,
  });
  const filterSummary = buildFilterSummary(props);
  const now = startOfDay(new Date());
  const reportRef = useMemo(
    () => getReportReferenceDate({
      statusFilter: props.statusFilter,
      dueFrom: props.dueFrom,
      dueTo: props.dueTo,
    }),
    [props.statusFilter, props.dueFrom, props.dueTo],
  );
  const followingMonthOutlook = useMemo(
    () => computeMonthPaymentTotals(allRows, addCalendarMonths(reportRef, 1)),
    [allRows, reportRef],
  );

  const tableTotal = useMemo(
    () => rows.reduce((sum, row) => sum + (row.isPaid ? 0 : row.amount), 0),
    [rows],
  );
  const paidInList = useMemo(
    () => rows.filter((row) => row.isPaid).reduce((sum, row) => sum + row.amount, 0),
    [rows],
  );
  const executiveSummary = useMemo(
    () => buildPaymentReportSummary(
      rows,
      stats,
      tableTotal,
      reportPeriodLabel,
      now,
      followingMonthOutlook,
    ),
    [rows, stats, tableTotal, reportPeriodLabel, now, followingMonthOutlook],
  );
  const cashFlowBuckets = useMemo(
    () => computeReportOutlookBuckets(allRows, 4, reportRef, now),
    [allRows, reportRef, now],
  );
  const cashFlowTotal = useMemo(
    () => cashFlowBuckets.reduce((sum, b) => sum + b.amount, 0),
    [cashFlowBuckets],
  );
  const topSuppliers = useMemo(
    () => groupPaymentsBySupplier(rows.filter((r) => !r.isPaid), 4),
    [rows],
  );
  const dateGroups = useMemo(() => groupPaymentsByDueDate(rows), [rows]);
  const supplierCountInReport = useMemo(
    () => new Set(rows.filter((r) => !r.isPaid).map((r) => r.supplierName)).size,
    [rows],
  );
  const reportPctOfTotal = stats.totalUnpaid > 0
    ? Math.round((tableTotal / stats.totalUnpaid) * 100)
    : 0;

  const handlePrint = useCallback(async () => {
    const paper = paperRef.current;
    if (!paper) return;
    setIsPrinting(true);
    try {
      await printMultiPagePdfPreviewFromElement(paper, {
        documentTitle: 'Scadenziario Fornitori',
        pageAlign: 'top',
      });
    } catch (error) {
      console.error('Print generation failed', error);
      alert('Errore durante la preparazione della stampa.');
    } finally {
      setIsPrinting(false);
    }
  }, []);

  const handleDownloadPdf = useCallback(async () => {
    const paper = paperRef.current;
    if (!paper) return;
    setIsGeneratingPdf(true);
    try {
      const stamp = new Date().toISOString().split('T')[0];
      await downloadMultiPagePdfFromElement(paper, {
        filename: `Scadenziario_Fornitori_${stamp}.pdf`,
        pageAlign: 'top',
      });
    } catch (error) {
      console.error('PDF generation failed', error);
      alert('Errore durante la generazione del PDF.');
    } finally {
      setIsGeneratingPdf(false);
    }
  }, []);

  if (!open) return null;

  const paperStyle: React.CSSProperties = {
    width: '210mm',
    maxWidth: '210mm',
    boxSizing: 'border-box',
    padding: '12mm 14mm',
    fontFamily: R.font,
    fontSize: 10,
    lineHeight: 1.5,
    color: R.ink,
    background: '#ffffff',
    boxShadow: '0 4px 24px rgba(0,0,0,0.12)',
  };

  const nextMonthLabel = followingMonthOutlook.label;
  const unpaidInReportCount = rows.filter((r) => !r.isPaid).length;

  const kpiItems = [
    { label: 'Esposizione totale', value: stats.totalUnpaid, sub: `${stats.unpaidCount} rate aperte` },
    { label: `Uscite ${reportPeriodLabel}`, value: tableTotal, sub: `${unpaidInReportCount} rate nel report` },
    { label: 'Scadute', value: stats.overdueAmount, sub: `${stats.overdueCount} rate` },
    {
      label: 'Mese successivo',
      value: followingMonthOutlook.amount,
      sub: `${followingMonthOutlook.count} rate · ${nextMonthLabel}`,
    },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm z-[130] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-900/95 border-b border-white/10 shrink-0 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <h3 className="font-bold text-white text-base truncate">Report scadenze fornitori</h3>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 text-white hover:text-red-400 p-2 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-white/10"
          aria-label="Chiudi anteprima"
        >
          <X size={24} />
        </button>
      </div>
      <div className="flex-1 flex flex-col md:flex-row gap-4 p-4 min-h-0 max-w-[1200px] w-full mx-auto overflow-hidden">

        <div className="w-full md:w-64 flex-shrink-0 flex flex-col gap-4 order-2 md:order-1">
          <div className="bg-white rounded-xl p-6 shadow-xl">
            <h3 className="font-bold text-slate-800 mb-2">Report scadenze</h3>
            <p className="text-sm text-slate-500 mb-4">
              Anteprima leggibile — PDF su una pagina A4.
            </p>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              <span className="font-bold text-slate-700">Filtro:</span> {filterSummary}
              <br />
              <span className="font-bold text-slate-700">{rows.length}</span> rate ·{' '}
              <span className="font-bold text-slate-700">{supplierCountInReport}</span> fornitori
            </p>
            <div className="space-y-3">
              <button
                type="button"
                onClick={handlePrint}
                disabled={isPrinting || isGeneratingPdf}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-900 py-3 rounded-lg font-bold shadow-sm flex items-center justify-center gap-2 border border-slate-200 disabled:opacity-60"
              >
                {isPrinting ? <Loader2 size={18} className="animate-spin" /> : <Printer size={18} />}
                {isPrinting ? 'Preparazione...' : 'Stampa'}
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf || isPrinting}
                className="w-full bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white py-3 rounded-lg font-bold shadow-md flex items-center justify-center gap-2"
              >
                {isGeneratingPdf ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                {isGeneratingPdf ? 'Generazione...' : 'Scarica PDF'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto rounded-xl shadow-2xl bg-slate-700/40 order-1 md:order-2">
          <div className="flex justify-center items-start p-4 md:p-8">
            <div ref={paperRef} id="supplier-payment-report" style={paperStyle}>
              <div style={{ marginBottom: sectionGap, borderBottom: `2px solid ${R.ink}`, paddingBottom: 12 }}>
                <img
                  src={DOC_HEADER_IMG}
                  alt="Intestazione"
                  crossOrigin="anonymous"
                  style={{ display: 'block', width: '100%', height: 'auto', marginBottom: 12 }}
                />
                <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                  <tbody>
                    <tr>
                      <td style={{ padding: 0, verticalAlign: 'bottom' }}>
                        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', lineHeight: 1.2 }}>
                          Scadenziario Fornitori
                        </p>
                        <p style={{ margin: '4px 0 0', fontSize: 9, color: R.muted, lineHeight: 1.4 }}>
                          {companyName} · Report pagamenti e uscite previste
                        </p>
                      </td>
                      <td style={{ padding: 0, verticalAlign: 'bottom', textAlign: 'right', width: '36%' }}>
                        <p style={{ margin: 0, fontSize: 8, color: R.faint, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Generato il</p>
                        <p style={{ margin: '4px 0 0', fontSize: 9, fontWeight: 700, lineHeight: 1.35 }}>{generatedAt}</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: sectionGap, border: `1px solid ${R.line}` }}>
                <tbody>
                  <tr>
                    <td style={{ ...cell, background: R.groupBg, fontWeight: 700, fontSize: 8, textTransform: 'uppercase', padding: '7px 10px' }}>
                      Sintesi operativa
                    </td>
                  </tr>
                  <tr>
                    <td style={{ ...cell, padding: '9px 10px', fontSize: 9, lineHeight: 1.55 }}>{executiveSummary}</td>
                  </tr>
                  <tr>
                    <td style={{ ...cell, fontSize: 8.5, color: R.muted, padding: '7px 10px', lineHeight: 1.45 }}>
                      Filtro: {filterSummary}
                      {reportPctOfTotal > 0 && reportPctOfTotal < 100 && (
                        <> · Copertura del report: {reportPctOfTotal}% dell&apos;esposizione totale</>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>

              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: sectionGap, tableLayout: 'fixed' }}>
                <thead>
                  <tr>
                    {kpiItems.map((kpi) => (
                      <th key={kpi.label} style={{ ...th, textAlign: 'center', width: '25%' }}>{kpi.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    {kpiItems.map((kpi) => (
                      <td key={kpi.label} style={{ ...cell, textAlign: 'center', padding: '8px 6px' }}>
                        <span style={{ display: 'block', fontWeight: 700, fontSize: 12, lineHeight: 1.2 }}>{formatInvoiceAmount(kpi.value)}</span>
                        <span style={{ display: 'block', fontSize: 8, color: R.muted, marginTop: 4 }}>{kpi.sub}</span>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>

              <p style={sectionTitle}>Prospetto uscite per mese — portafoglio completo</p>
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: sectionGap, tableLayout: 'fixed' }}>
                <thead>
                  <tr>
                    <th style={{ ...th, width: '34%' }}>Orizzonte temporale</th>
                    <th style={{ ...th, width: '12%', textAlign: 'center' }}>N. rate</th>
                    <th style={{ ...th, width: '28%', textAlign: 'right' }}>Importo</th>
                    <th style={{ ...th, width: '26%', textAlign: 'right' }}>Peso</th>
                  </tr>
                </thead>
                <tbody>
                  {cashFlowBuckets.length === 0 ? (
                    <tr><td colSpan={4} style={{ ...cell, color: R.muted, fontStyle: 'italic' }}>Nessuna rata aperta.</td></tr>
                  ) : (
                    cashFlowBuckets.map((bucket, idx) => (
                      <tr key={bucket.label} style={{ background: idx % 2 === 1 ? R.zebra : '#fff' }}>
                        <td style={cell}>{bucket.label}</td>
                        <td style={{ ...cell, textAlign: 'center' }}>{bucket.count}</td>
                        <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{formatInvoiceAmount(bucket.amount)}</td>
                        <td style={{ ...cell, textAlign: 'right', color: R.muted }}>{pctOf(bucket.amount, cashFlowTotal)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <p style={sectionTitle}>Top fornitori nel report</p>
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: sectionGap, tableLayout: 'fixed' }}>
                <thead>
                  <tr>
                    <th style={{ ...th, width: '6%', textAlign: 'center' }}>#</th>
                    <th style={{ ...th, width: '50%' }}>Fornitore</th>
                    <th style={{ ...th, width: '22%', textAlign: 'right' }}>Importo</th>
                    <th style={{ ...th, width: '22%', textAlign: 'right' }}>% del report</th>
                  </tr>
                </thead>
                <tbody>
                  {topSuppliers.length === 0 ? (
                    <tr><td colSpan={4} style={{ ...cell, color: R.muted, fontStyle: 'italic' }}>Nessun fornitore.</td></tr>
                  ) : (
                    topSuppliers.map((supplier, idx) => (
                      <tr key={supplier.supplierName} style={{ background: idx % 2 === 1 ? R.zebra : '#fff' }}>
                        <td style={{ ...cell, textAlign: 'center', color: R.muted }}>{idx + 1}</td>
                        <td style={{ ...cell, fontWeight: 700 }}>{supplier.supplierName}</td>
                        <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{formatInvoiceAmount(supplier.amount)}</td>
                        <td style={{ ...cell, textAlign: 'right', color: R.muted }}>{pctOf(supplier.amount, tableTotal)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <p style={{ ...sectionTitle, marginBottom: 8 }}>
                Dettaglio rate per scadenza ({rows.length})
              </p>

              {rows.length === 0 ? (
                <p style={{ fontSize: 9, color: R.muted, fontStyle: 'italic' }}>Nessuna rata corrisponde ai filtri selezionati.</p>
              ) : (
                <>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 8, tableLayout: 'fixed' }}>
                    <thead>
                      <tr>
                        <th style={{ ...th, width: '32%' }}>Fornitore</th>
                        <th style={{ ...th, width: '20%' }}>N. fattura</th>
                        <th style={{ ...th, width: '12%' }}>Rata</th>
                        <th style={{ ...th, width: '16%', textAlign: 'right' }}>Importo</th>
                        <th style={{ ...th, width: '20%', textAlign: 'center' }}>Stato</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dateGroups.map((group) => {
                        const overdue = group.rows.some((r) => isPaymentOverdue(r, now));
                        const daysLabel = formatDaysUntilDue(group.dueDate, now);
                        return (
                          <React.Fragment key={group.dueDate}>
                            <tr style={{ background: overdue ? '#4a3728' : R.headBg }}>
                              <td
                                colSpan={4}
                                style={{ ...cell, border: `1px solid ${R.line}`, color: R.headFg, fontWeight: 700, fontSize: 9, padding: '6px 9px' }}
                              >
                                {formatInvoiceDate(group.dueDate)} · {daysLabel} · {group.rows.length} rate
                              </td>
                              <td style={{ ...cell, border: `1px solid ${R.line}`, color: R.headFg, fontWeight: 700, textAlign: 'right', fontSize: 9, padding: '6px 9px' }}>
                                {formatInvoiceAmount(group.subtotal)}
                              </td>
                            </tr>
                            {group.rows.map((row, idx) => {
                              const status = getPaymentRowStatusLabel(row, now);
                              return (
                                <tr key={row.paymentId} style={{ background: idx % 2 === 1 ? R.zebra : '#fff' }}>
                                  <td style={{ ...cell, fontWeight: 700 }}>{row.supplierName}</td>
                                  <td style={{ ...cell, fontFamily: 'Consolas, monospace', fontSize: 8.5, wordBreak: 'break-all' }}>{row.invoiceNumber}</td>
                                  <td style={cell}>{row.label}</td>
                                  <td style={{ ...cell, textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>{formatInvoiceAmount(row.amount)}</td>
                                  <td style={{ ...cell, textAlign: 'center', fontSize: 8.5, fontWeight: 700, textTransform: 'uppercase' }}>{status}</td>
                                </tr>
                              );
                            })}
                          </React.Fragment>
                        );
                      })}
                      <tr style={{ background: R.groupBg }}>
                        <td colSpan={3} style={{ ...cell, fontWeight: 700, fontSize: 9, textTransform: 'uppercase' }}>
                          Totale da pagare nel report
                        </td>
                        <td style={{ ...cell, textAlign: 'right', fontWeight: 700, fontSize: 11 }}>
                          {formatInvoiceAmount(tableTotal)}
                        </td>
                        <td style={{ ...cell, fontSize: 8.5, color: R.muted, textAlign: 'center' }}>
                          {paidInList > 0 ? `${formatInvoiceAmount(paidInList)} saldati` : '—'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </>
              )}

              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: sectionGap, borderTop: `1px solid ${R.line}` }}>
                <tbody>
                  <tr>
                    <td style={{ ...cell, border: 'none', width: '33%', padding: '10px 0 0' }}>
                      <span style={{ fontSize: 8, color: R.faint, textTransform: 'uppercase' }}>Già saldato </span>
                      <span style={{ fontWeight: 700, fontSize: 9 }}>{formatInvoiceAmount(stats.totalPaid)}</span>
                    </td>
                    <td style={{ ...cell, border: 'none', width: '33%', padding: '10px 0 0' }}>
                      <span style={{ fontSize: 8, color: R.faint, textTransform: 'uppercase' }}>Fornitori </span>
                      <span style={{ fontWeight: 700, fontSize: 9 }}>{supplierCountInReport}</span>
                    </td>
                    <td style={{ ...cell, border: 'none', width: '34%', padding: '10px 0 0' }}>
                      <span style={{ fontSize: 8, color: R.faint, textTransform: 'uppercase' }}>Rate </span>
                      <span style={{ fontWeight: 700, fontSize: 9 }}>{rows.length}</span>
                    </td>
                  </tr>
                </tbody>
              </table>

              <p style={{ margin: '10px 0 0', fontSize: 8, color: R.faint, lineHeight: 1.45 }}>
                Documento interno — {companyName}. Non valido ai fini fiscali.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
