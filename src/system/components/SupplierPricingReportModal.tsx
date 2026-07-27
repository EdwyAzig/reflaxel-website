import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Printer, X } from 'lucide-react';
import type { CatalogProduct } from '@cms/types/catalog';
import { PRICING_REPORT_HEADER_IMG } from '@cms/utils/documentAssets';
import { downloadMultiPagePdfFromElement, printMultiPagePdfPreviewFromElement } from '@cms/utils/documentPdf';
import { useOrganization } from '@cms/contexts/OrganizationContext';
import type { ListinoCategoryFilter } from '@cms/utils/supplierPricingCategoryExport';
import {
  buildPricingReportItems,
  buildReportFilterSummary,
  countPricingReportRows,
  paginatePricingReportItems,
  REPORT_VARIANT_DESCRIPTIONS,
  REPORT_VARIANT_LABELS,
  reportPdfFilename,
  formatReportMoney,
  type PricingReportItem,
  type PricingReportRow,
  type SupplierPricingReportVariant,
} from '@cms/utils/supplierPricingReport';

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
  writeCell: '#fafafa',
} as const;

const cell = {
  border: `1px solid ${R.line}`,
  padding: '5px 7px',
  verticalAlign: 'top' as const,
  fontSize: 8.5,
  color: R.ink,
  lineHeight: 1.45,
};

const th = {
  ...cell,
  background: R.headBg,
  color: R.headFg,
  fontWeight: 700,
  fontSize: 7.5,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.04em',
  padding: '5px 7px',
};

const sectionGap = 10;

const VARIANTS: SupplierPricingReportVariant[] = [
  'boss_worksheet',
  'internal_comparison',
  'client_listino',
];

export interface SupplierPricingReportModalProps {
  open: boolean;
  onClose: () => void;
  products: CatalogProduct[];
  activeCategory: ListinoCategoryFilter;
  supplierNames?: string[];
  searchTerm?: string;
  missingCostOnly?: boolean;
  needsVerifyOnly?: boolean;
}

function SectionHeaderRow({
  label,
  count,
  colSpan,
}: {
  label: string;
  count: number;
  colSpan: number;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        style={{
          ...cell,
          background: R.groupBg,
          fontWeight: 700,
          fontSize: 8.5,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          padding: '6px 8px',
          borderTop: `2px solid ${R.line}`,
        }}
      >
        {label}
        <span style={{ fontWeight: 500, textTransform: 'none', letterSpacing: 0, color: R.muted, marginLeft: 8 }}>
          {count} {count === 1 ? 'articolo' : 'articoli'}
        </span>
      </td>
    </tr>
  );
}

function ReportTable({
  variant,
  items,
  showSupplier,
  showCategory,
}: {
  variant: SupplierPricingReportVariant;
  items: PricingReportItem[];
  showSupplier: boolean;
  showCategory: boolean;
}) {
  const colSpan = (base: number) => base + (showSupplier ? 1 : 0) + (showCategory ? 1 : 0);

  const renderRows = (rows: PricingReportRow[], keyPrefix: string) =>
    rows.map((row, idx) => {
      const rowKey = `${keyPrefix}-${row.code}-${idx}`;
      if (variant === 'boss_worksheet') {
        return (
          <tr key={rowKey} style={{ background: idx % 2 === 1 ? R.zebra : '#fff' }}>
            <td style={{ ...cell, fontFamily: 'Consolas, monospace', fontSize: 8, wordBreak: 'break-all' }}>{row.code}</td>
            <td style={{ ...cell, fontWeight: 600 }}>{row.name}</td>
            {showSupplier && <td style={{ ...cell, fontSize: 8 }}>{row.supplier}</td>}
            {showCategory && <td style={{ ...cell, fontSize: 8 }}>{row.category}</td>}
            <td style={{ ...cell, fontSize: 8, color: R.muted }}>{row.collection}</td>
            <td style={{ ...cell, textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
              {formatReportMoney(row.internalCost)}
            </td>
            <td
              style={{
                ...cell,
                background: R.writeCell,
                minHeight: 22,
                borderBottom: `1px dashed ${R.line}`,
              }}
            />
          </tr>
        );
      }
      if (variant === 'internal_comparison') {
        return (
          <tr key={rowKey} style={{ background: idx % 2 === 1 ? R.zebra : '#fff' }}>
            <td style={{ ...cell, fontFamily: 'Consolas, monospace', fontSize: 8, wordBreak: 'break-all' }}>{row.code}</td>
            <td style={{ ...cell, fontWeight: 600 }}>{row.name}</td>
            {showSupplier && <td style={{ ...cell, fontSize: 8 }}>{row.supplier}</td>}
            {showCategory && <td style={{ ...cell, fontSize: 8 }}>{row.category}</td>}
            <td style={{ ...cell, textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
              {formatReportMoney(row.internalCost)}
            </td>
            <td style={{ ...cell, textAlign: 'right', whiteSpace: 'nowrap' }}>
              {formatReportMoney(row.suggestedGross)}
            </td>
            <td style={{ ...cell, textAlign: 'right', fontWeight: 700, whiteSpace: 'nowrap' }}>
              {formatReportMoney(row.clientGross)}
            </td>
            <td style={{ ...cell, textAlign: 'right', color: R.muted, whiteSpace: 'nowrap' }}>
              {formatReportMoney(row.margin)}
            </td>
          </tr>
        );
      }
      return (
        <tr key={rowKey} style={{ background: idx % 2 === 1 ? R.zebra : '#fff' }}>
          <td style={{ ...cell, fontFamily: 'Consolas, monospace', fontSize: 8, wordBreak: 'break-all' }}>{row.code}</td>
          <td style={{ ...cell, fontWeight: 600 }}>{row.name}</td>
          {showSupplier && <td style={{ ...cell, fontSize: 8 }}>{row.supplier}</td>}
          {showCategory && <td style={{ ...cell, fontSize: 8 }}>{row.category}</td>}
          <td style={{ ...cell, fontSize: 8, color: R.muted }}>{row.collection}</td>
          <td style={{ ...cell, textAlign: 'right', fontWeight: 700, fontSize: 9, whiteSpace: 'nowrap' }}>
            {formatReportMoney(row.clientGross)}
          </td>
          <td style={{ ...cell, fontSize: 8, color: R.muted }}>{row.delivery}</td>
        </tr>
      );
    });

  const body: React.ReactNode[] = [];
  let zebraIndex = 0;

  if (!items.length) {
    body.push(
      <tr key="empty">
        <td colSpan={colSpan(variant === 'internal_comparison' ? 5 : 5)} style={{ ...cell, color: R.muted, fontStyle: 'italic' }}>
          Nessun prodotto nel listino con i filtri attuali.
        </td>
      </tr>,
    );
  } else {
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item.kind === 'section') {
        body.push(
          <SectionHeaderRow
            key={`section-${item.label}-${i}`}
            label={item.label}
            count={item.count}
            colSpan={colSpan(variant === 'internal_comparison' ? 5 : 5)}
          />,
        );
        continue;
      }
      const rowNodes = renderRows([item.row], `r${i}`);
      if (rowNodes[0]) {
        const el = rowNodes[0] as React.ReactElement;
        body.push(
          React.cloneElement(el, {
            key: el.key,
            style: { ...(el.props.style || {}), background: zebraIndex % 2 === 1 ? R.zebra : '#fff' },
          }),
        );
        zebraIndex += 1;
      }
    }
  }

  if (variant === 'boss_worksheet') {
    return (
      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
        <thead>
          <tr>
            <th style={{ ...th, width: '11%' }}>Codice</th>
            <th style={{ ...th, width: showSupplier ? '24%' : '30%' }}>Descrizione</th>
            {showSupplier && <th style={{ ...th, width: '14%' }}>Fornitore</th>}
            {showCategory && <th style={{ ...th, width: '12%' }}>Categoria</th>}
            <th style={{ ...th, width: '10%' }}>Collezione</th>
            <th style={{ ...th, width: '11%', textAlign: 'right' }}>Nostro costo</th>
            <th style={{ ...th, width: '14%', textAlign: 'center' }}>Prezzo vendita</th>
          </tr>
        </thead>
        <tbody>{body}</tbody>
      </table>
    );
  }

  if (variant === 'internal_comparison') {
    return (
      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
        <thead>
          <tr>
            <th style={{ ...th, width: '11%' }}>Codice</th>
            <th style={{ ...th, width: showSupplier ? '22%' : '28%' }}>Descrizione</th>
            {showSupplier && <th style={{ ...th, width: '13%' }}>Fornitore</th>}
            {showCategory && <th style={{ ...th, width: '11%' }}>Categoria</th>}
            <th style={{ ...th, width: '11%', textAlign: 'right' }}>Nostro costo</th>
            <th style={{ ...th, width: '12%', textAlign: 'right' }}>Suggerito lordo</th>
            <th style={{ ...th, width: '11%', textAlign: 'right' }}>Cliente lordo</th>
            <th style={{ ...th, width: '9%', textAlign: 'right' }}>Margine</th>
          </tr>
        </thead>
        <tbody>{body}</tbody>
      </table>
    );
  }

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
      <thead>
        <tr>
          <th style={{ ...th, width: '12%' }}>Codice</th>
          <th style={{ ...th, width: showSupplier ? '26%' : '32%' }}>Descrizione</th>
          {showSupplier && <th style={{ ...th, width: '14%' }}>Fornitore</th>}
          {showCategory && <th style={{ ...th, width: '12%' }}>Categoria</th>}
          <th style={{ ...th, width: '12%' }}>Collezione</th>
          <th style={{ ...th, width: '12%', textAlign: 'right' }}>Prezzo lordo</th>
          <th style={{ ...th, width: '12%' }}>Consegna</th>
        </tr>
      </thead>
      <tbody>{body}</tbody>
    </table>
  );
}

export function SupplierPricingReportModal(props: SupplierPricingReportModalProps) {
  const {
    open,
    onClose,
    products,
    activeCategory,
    supplierNames,
    searchTerm,
    missingCostOnly,
    needsVerifyOnly,
  } = props;
  const { organization } = useOrganization();
  const paperRef = useRef<HTMLDivElement>(null);
  const [variant, setVariant] = useState<SupplierPricingReportVariant>('boss_worksheet');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const companyName = organization?.legalName ?? organization?.name ?? 'ALDEM s.r.l.';
  const generatedAt = useMemo(
    () => new Date().toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' }),
    [open],
  );

  const filterSummary = useMemo(
    () =>
      buildReportFilterSummary({
        category: activeCategory,
        supplierNames,
        searchTerm,
        missingCostOnly,
        needsVerifyOnly,
      }),
    [activeCategory, supplierNames, searchTerm, missingCostOnly, needsVerifyOnly],
  );

  const reportItems = useMemo(
    () => buildPricingReportItems(products, activeCategory),
    [products, activeCategory],
  );

  const reportRowCount = useMemo(() => countPricingReportRows(reportItems), [reportItems]);

  const categoryOverview = useMemo(
    () =>
      reportItems
        .filter((item): item is { kind: 'section'; label: string; count: number } => item.kind === 'section')
        .map((item) => `${item.label} (${item.count})`),
    [reportItems],
  );

  const pageChunks = useMemo(() => paginatePricingReportItems(reportItems), [reportItems]);

  const showSupplier = useMemo(() => {
    const names = new Set(
      reportItems
        .filter((item): item is { kind: 'row'; row: PricingReportRow } => item.kind === 'row')
        .map((item) => item.row.supplier)
        .filter((s) => s !== '—'),
    );
    return names.size > 1;
  }, [reportItems]);

  const showCategory = false;

  const variantTitle = REPORT_VARIANT_LABELS[variant];
  const documentTitle =
    variant === 'client_listino'
      ? 'Listino prezzi clienti'
      : variant === 'internal_comparison'
        ? 'Listino costi e prezzi suggeriti'
        : 'Foglio prezzi — costo e annotazioni';

  const handlePrint = useCallback(async () => {
    const paper = paperRef.current;
    if (!paper) return;
    setIsPrinting(true);
    try {
      await printMultiPagePdfPreviewFromElement(paper, {
        documentTitle,
        pageAlign: 'top',
        uniformPageScale: true,
      });
    } catch (error) {
      console.error('Print generation failed', error);
      alert('Errore durante la preparazione della stampa.');
    } finally {
      setIsPrinting(false);
    }
  }, [documentTitle]);

  const handleDownloadPdf = useCallback(async () => {
    const paper = paperRef.current;
    if (!paper) return;
    setIsGeneratingPdf(true);
    try {
      await downloadMultiPagePdfFromElement(paper, {
        filename: reportPdfFilename(variant, activeCategory),
        pageAlign: 'top',
        uniformPageScale: true,
      });
    } catch (error) {
      console.error('PDF generation failed', error);
      alert('Errore durante la generazione del PDF.');
    } finally {
      setIsGeneratingPdf(false);
    }
  }, [variant, activeCategory]);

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
    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.12)',
  };

  const withCost = reportItems.filter(
    (item) => item.kind === 'row' && item.row.internalCost != null,
  ).length;
  const withClientPrice = reportItems.filter(
    (item) => item.kind === 'row' && item.row.clientGross != null,
  ).length;

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm z-[130] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-900/95 border-b border-white/10 shrink-0 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <h3 className="font-bold text-white text-base truncate">Esporta listino PDF</h3>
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

        <div className="w-full md:w-72 flex-shrink-0 flex flex-col gap-4 order-2 md:order-1 overflow-y-auto max-h-full">
          <div className="bg-white rounded-xl p-6 shadow-xl">
            <h3 className="font-bold text-slate-800 mb-2">Esporta listino PDF</h3>
            <p className="text-sm text-slate-500 mb-4">
              Scegli il formato, anteprima e scarica il PDF multipagina.
            </p>

            <div className="space-y-2 mb-5">
              {VARIANTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVariant(v)}
                  className={`w-full text-left rounded-xl border px-3 py-2.5 transition-colors ${
                    variant === v
                      ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-200'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="block text-sm font-semibold text-slate-800">
                    {REPORT_VARIANT_LABELS[v]}
                  </span>
                  <span className="block text-xs text-slate-500 mt-0.5 leading-snug">
                    {REPORT_VARIANT_DESCRIPTIONS[v]}
                  </span>
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              <span className="font-bold text-slate-700">Filtro:</span> {filterSummary}
              <br />
              <span className="font-bold text-slate-700">{reportRowCount}</span> prodotti ·{' '}
              <span className="font-bold text-slate-700">{pageChunks.length}</span> pagine
            </p>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handlePrint}
                disabled={isPrinting || isGeneratingPdf || !reportRowCount}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-900 py-3 rounded-lg font-bold shadow-sm flex items-center justify-center gap-2 border border-slate-200 disabled:opacity-60"
              >
                {isPrinting ? <Loader2 size={18} className="animate-spin" /> : <Printer size={18} />}
                {isPrinting ? 'Preparazione...' : 'Stampa'}
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf || isPrinting || !reportRowCount}
                className="w-full bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white py-3 rounded-lg font-bold shadow-md flex items-center justify-center gap-2"
              >
                {isGeneratingPdf ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                {isGeneratingPdf ? 'Generazione...' : 'Scarica PDF'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto rounded-xl shadow-2xl bg-slate-700/40 order-1 md:order-2">
          <div className="flex flex-col items-center gap-6 p-4 md:p-8">
            <div ref={paperRef} id="supplier-pricing-report">
              {pageChunks.map((chunk, pageIndex) => (
                <div
                  key={`page-${pageIndex}`}
                  data-pdf-page
                  style={{
                    ...paperStyle,
                    marginBottom: pageIndex < pageChunks.length - 1 ? 24 : 0,
                  }}
                >
                  <div
                    style={{
                      marginBottom: sectionGap,
                      borderBottom: `2px solid ${R.ink}`,
                      paddingBottom: pageIndex === 0 ? 10 : 6,
                    }}
                  >
                    {pageIndex === 0 ? (
                      <img
                        src={PRICING_REPORT_HEADER_IMG}
                        alt="Intestazione"
                        crossOrigin="anonymous"
                        style={{ display: 'block', width: '100%', height: 'auto', marginBottom: 10 }}
                      />
                    ) : null}
                    <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                      <tbody>
                        <tr>
                          <td style={{ padding: 0, verticalAlign: 'bottom' }}>
                            <p
                              style={{
                                margin: 0,
                                fontSize: pageIndex === 0 ? 14 : 11,
                                fontWeight: 700,
                                letterSpacing: '0.04em',
                                textTransform: 'uppercase',
                                lineHeight: 1.2,
                              }}
                            >
                              {documentTitle}
                            </p>
                            <p style={{ margin: '3px 0 0', fontSize: 9, color: R.muted, lineHeight: 1.4 }}>
                              {companyName} · {variantTitle}
                            </p>
                          </td>
                          <td style={{ padding: 0, verticalAlign: 'bottom', textAlign: 'right', width: '34%' }}>
                            {pageIndex === 0 ? (
                              <>
                                <p style={{ margin: 0, fontSize: 8, color: R.faint, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  Generato il
                                </p>
                                <p style={{ margin: '3px 0 0', fontSize: 9, fontWeight: 700, lineHeight: 1.35 }}>
                                  {generatedAt}
                                </p>
                              </>
                            ) : null}
                            {pageChunks.length > 1 && (
                              <p style={{ margin: pageIndex === 0 ? '4px 0 0' : 0, fontSize: 8, color: R.muted }}>
                                Pagina {pageIndex + 1} di {pageChunks.length}
                              </p>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {pageIndex === 0 && (
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        marginBottom: sectionGap,
                        border: `1px solid ${R.line}`,
                      }}
                    >
                      <tbody>
                        <tr>
                          <td
                            style={{
                              ...cell,
                              background: R.groupBg,
                              fontWeight: 700,
                              fontSize: 8,
                              textTransform: 'uppercase',
                              padding: '6px 9px',
                            }}
                          >
                            Riepilogo listino
                          </td>
                        </tr>
                        <tr>
                          <td style={{ ...cell, padding: '7px 9px', fontSize: 8.5, lineHeight: 1.5 }}>
                            {reportRowCount} articoli nel report
                            {withCost > 0 && (
                              <> · {withCost} con costo interno</>
                            )}
                            {withClientPrice > 0 && variant !== 'boss_worksheet' && (
                              <> · {withClientPrice} con prezzo cliente</>
                            )}
                            {variant === 'boss_worksheet' && (
                              <> · Colonna «Prezzo vendita» vuota per annotazioni manuali</>
                            )}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ ...cell, fontSize: 8, color: R.muted, padding: '6px 9px', lineHeight: 1.45 }}>
                            Filtro: {filterSummary}
                          </td>
                        </tr>
                        {categoryOverview.length > 0 && (
                          <tr>
                            <td style={{ ...cell, fontSize: 8, color: R.muted, padding: '6px 9px', lineHeight: 1.55 }}>
                              Categorie: {categoryOverview.join(' · ')}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  )}

                  <ReportTable
                    variant={variant}
                    items={chunk}
                    showSupplier={showSupplier}
                    showCategory={showCategory}
                  />

                  <p style={{ margin: '8px 0 0', fontSize: 8, color: R.faint, lineHeight: 1.45 }}>
                    Documento interno — {companyName}.
                    {variant === 'client_listino'
                      ? ' Prezzi IVA inclusa dove indicato.'
                      : ' Non valido ai fini fiscali.'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
