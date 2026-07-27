import type { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { PalletLabelData } from '@cms/types';
import type { LabelFieldLayout, QrLabelTemplate } from '@cms/types/qrStudio';
import { PHOMEMO_DPI, PHOMEMO_HEIGHT_PX, PHOMEMO_WIDTH_PX } from '@cms/utils/phomemoConstants';

const PX_PER_MM = PHOMEMO_DPI / 25.4;

function truncate(text: string, max: number) {
  const t = String(text || '').trim();
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

function ptToPx(pt: number): number {
  return Math.round((pt * PHOMEMO_DPI) / 72);
}

import { collectDetailLines } from '@cms/utils/labelDetailLines';

export { collectDetailLines } from '@cms/utils/labelDetailLines';

function alignX(field: LabelFieldLayout, labelWidthMm: number): number {
  if (field.align === 'left') return field.xMm;
  if (field.align === 'right') return field.xMm;
  return field.xMm;
}

async function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  payload: string,
  xMm: number,
  yMm: number,
  sizeMm: number,
  qrDataUrl?: string,
  template?: QrLabelTemplate,
): Promise<void> {
  const x = Math.round(xMm * PX_PER_MM);
  const y = Math.round(yMm * PX_PER_MM);
  const sizePx = Math.round(sizeMm * PX_PER_MM);
  ctx.imageSmoothingEnabled = false;

  if (payload) {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, payload, {
      margin: template?.qrGen.margin ?? 1,
      width: sizePx,
      errorCorrectionLevel: template?.qrGen.errorCorrectionLevel ?? 'M',
      color: { dark: '#000000', light: '#ffffff' },
    });
    ctx.drawImage(qrCanvas, x, y, sizePx, sizePx);
    return;
  }

  if (qrDataUrl) {
    const img = await loadImage(qrDataUrl);
    ctx.drawImage(img, x, y, sizePx, sizePx);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Impossibile caricare immagine QR'));
    img.src = src;
  });
}

function wrapLinesCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidthPx: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidthPx && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawFieldCanvas(
  ctx: CanvasRenderingContext2D,
  field: LabelFieldLayout | undefined,
  text: string,
  labelWidthMm: number,
  bold = false,
): void {
  if (!field?.visible || !text) return;

  const xPx = Math.round(field.xMm * PX_PER_MM);
  const yPx = Math.round(field.yMm * PX_PER_MM);
  const maxWidthPx = field.maxWidthMm ? Math.round(field.maxWidthMm * PX_PER_MM) : undefined;

  ctx.fillStyle = '#000000';
  ctx.textBaseline = 'top';
  ctx.textAlign = field.align;
  const isBold = bold || field.bold;
  ctx.font = `${isBold ? 'bold ' : ''}${ptToPx(field.fontSizePt)}px system-ui, sans-serif`;

  const lines = maxWidthPx
    ? wrapLinesCanvas(ctx, text, maxWidthPx, 6)
    : [text];

  let y = yPx;
  const lineHeight = Math.round(field.fontSizePt * 0.45 * PX_PER_MM);
  for (const line of lines) {
    ctx.fillText(line, xPx, y);
    y += lineHeight;
  }
}

function drawFieldPdf(
  pdf: jsPDF,
  field: LabelFieldLayout | undefined,
  text: string,
  bold = false,
): void {
  if (!field?.visible || !text) return;

  pdf.setFont('helvetica', (bold || field.bold) ? 'bold' : 'normal');
  pdf.setFontSize(field.fontSizePt);

  const lines = field.maxWidthMm
    ? pdf.splitTextToSize(text, field.maxWidthMm)
    : [text];

  let y = field.yMm;
  const lineAdvance = field.fontSizePt * 0.45;
  for (const line of lines) {
    pdf.text(line, field.xMm, y, { align: field.align });
    y += lineAdvance;
  }
}

export async function renderLabelToCanvas(
  ctx: CanvasRenderingContext2D,
  label: PalletLabelData,
  template: QrLabelTemplate,
  qrDataUrl?: string,
  canvasWidthPx = PHOMEMO_WIDTH_PX,
  canvasHeightPx = PHOMEMO_HEIGHT_PX,
): Promise<void> {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvasWidthPx, canvasHeightPx);
  ctx.imageSmoothingEnabled = false;

  await drawQrOnCanvas(
    ctx,
    label.qrData,
    template.qr.xMm,
    template.qr.yMm,
    template.qr.sizeMm,
    qrDataUrl,
    template,
  );

  drawFieldCanvas(ctx, template.fields.qrType, truncate(label.qrType, 12), template.widthMm, true);
  drawFieldCanvas(ctx, template.fields.code, label.palletCode, template.widthMm, true);
  drawFieldCanvas(ctx, template.fields.productName, truncate(label.productName, 80), template.widthMm, true);

  const details = collectDetailLines(label);
  const detailsField = template.fields.details;
  if (detailsField?.visible && details.length > 0) {
    let yMm = detailsField.yMm;
    const lineAdvance = detailsField.fontSizePt * 0.45;
    for (const line of details.slice(0, 5)) {
      drawFieldCanvas(ctx, { ...detailsField, yMm }, line, template.widthMm, false);
      yMm += lineAdvance;
    }
  }

  for (const custom of template.customTexts ?? []) {
    if (custom.visible && custom.text) {
      drawFieldCanvas(ctx, custom, custom.text, template.widthMm, custom.bold ?? false);
    }
  }
}

export function renderLabelToPdf(
  pdf: jsPDF,
  label: PalletLabelData,
  template: QrLabelTemplate,
  qrDataUrl?: string,
): void {
  if (qrDataUrl) {
    pdf.addImage(
      qrDataUrl,
      'PNG',
      template.qr.xMm,
      template.qr.yMm,
      template.qr.sizeMm,
      template.qr.sizeMm,
    );
  }

  drawFieldPdf(pdf, template.fields.qrType, truncate(label.qrType, 12), true);
  drawFieldPdf(pdf, template.fields.code, label.palletCode, true);
  drawFieldPdf(pdf, template.fields.productName, truncate(label.productName, 80), true);

  const details = collectDetailLines(label);
  const detailsField = template.fields.details;
  if (detailsField?.visible && details.length > 0) {
    let y = detailsField.yMm;
    for (const line of details.slice(0, 5)) {
      drawFieldPdf(pdf, { ...detailsField, yMm: y }, line, false);
      y += detailsField.fontSizePt * 0.45;
    }
  }

  for (const custom of template.customTexts ?? []) {
    if (custom.visible && custom.text) {
      drawFieldPdf(pdf, custom, custom.text, custom.bold ?? false);
    }
  }
}

export async function renderLabelToImageData(
  label: PalletLabelData,
  template: QrLabelTemplate,
  qrDataUrl?: string,
): Promise<ImageData> {
  const canvas = document.createElement('canvas');
  canvas.width = PHOMEMO_WIDTH_PX;
  canvas.height = PHOMEMO_HEIGHT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas non supportato');

  await renderLabelToCanvas(ctx, label, template, qrDataUrl);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

export function mmToPreviewPx(mm: number, scale: number): number {
  return mm * scale;
}

export { alignX };
