import type { jsPDF } from 'jspdf';
import type { PalletLabelData } from '@cms/types';
import type { QrLabelTemplate } from '@cms/types/qrStudio';
import { renderLabelToPdf } from '@cms/utils/qrLabelRenderer';

export type LabelPrintFormat = 'A4' | 'A6' | 'A7' | '70x50' | '50x80';

export interface LabelPdfOptions {
  format: LabelPrintFormat;
  layout: 'compact' | 'large';
  template?: QrLabelTemplate;
}

function pdfPageFormat(format: LabelPrintFormat): { orientation: 'portrait' | 'landscape'; format: string | [number, number] } {
  switch (format) {
    case 'A4': return { orientation: 'portrait', format: 'a4' };
    case 'A6': return { orientation: 'portrait', format: 'a6' };
    case 'A7': return { orientation: 'portrait', format: 'a7' };
    case '70x50': return { orientation: 'landscape', format: [70, 50] };
    case '50x80': return { orientation: 'portrait', format: [50, 80] };
  }
}

export async function buildLabelPdf(
  labels: PalletLabelData[],
  qrImages: Record<string, string>,
  options: LabelPdfOptions,
): Promise<jsPDF> {
  const { jsPDF } = await import('jspdf');
  const { format, template } = options;
  const page = pdfPageFormat(format);
  const pdf = new jsPDF({ orientation: page.orientation, unit: 'mm', format: page.format });

  if (!template) {
    throw new Error('Template QR richiesto per buildLabelPdf');
  }

  labels.forEach((label, i) => {
    if (i > 0) pdf.addPage(page.format as string | [number, number], page.orientation);
    const qr = qrImages[label.qrData];
    renderLabelToPdf(pdf, label, template, qr);
  });

  return pdf;
}

export function labelPdfFilename(tab: string, format: LabelPrintFormat, count: number) {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  return `etichette-${tab.toLowerCase()}-${format}-${count}pz-${stamp}.pdf`;
}
