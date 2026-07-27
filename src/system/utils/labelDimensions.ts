import type { LabelPrintFormat } from '@cms/utils/labelPdf';

export function getLabelDimensions(format: LabelPrintFormat): { widthMm: number; heightMm: number } {
  switch (format) {
    case '50x80': return { widthMm: 50, heightMm: 80 };
    case '70x50': return { widthMm: 70, heightMm: 50 };
    case 'A4': return { widthMm: 210, heightMm: 297 };
    case 'A6': return { widthMm: 105, heightMm: 148 };
    case 'A7': return { widthMm: 74, heightMm: 105 };
  }
}
