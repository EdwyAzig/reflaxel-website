import { inlineImagesForPdfCapture, waitForDocumentImages } from '@cms/utils/documentAssets';

/** A4 @ 96 DPI */
export const A4_WIDTH_PX = 794;
export const A4_HEIGHT_PX = 1123;

const MM_TO_PX = 96 / 25.4;
/** Document padding: 10mm vertical, 15mm horizontal */
export const A4_PADDING_Y_PX = 10 * MM_TO_PX;
export const A4_PADDING_X_PX = 15 * MM_TO_PX;
/** Vertical padding on order documents: 10mm top + 10mm bottom */
const ORDER_DOC_PADDING_Y_PX = 20 * MM_TO_PX;

/** Fit an A4 page preview inside a narrow viewport without changing paper dimensions. */
export function computeViewportPreviewScale(
  containerWidth: number,
  paperWidth = A4_WIDTH_PX,
  maxScale = 1,
): number {
  if (!containerWidth || containerWidth >= paperWidth) return maxScale;
  return Math.min(maxScale, containerWidth / paperWidth);
}

/** Scale content to fit a single A4 page — uses fixed A4 px, not viewport size. */
export function computeA4FitScale(contentEl: HTMLElement, minScale = 0.6): number {
  const naturalHeight = contentEl.scrollHeight;
  if (!naturalHeight) return 1;
  const available = A4_HEIGHT_PX - ORDER_DOC_PADDING_Y_PX - 10;
  return Math.max(minScale, Math.min(1, available / naturalHeight));
}

/** Fit dense legal pages: slightly higher minimum scale for readability. */
export function computeA4ClausesFitScale(contentEl: HTMLElement): number {
  return computeA4FitScale(contentEl, 0.82);
}

const PDF_CAPTURE_SCALE = 2.5;
const PDF_JPEG_QUALITY = 0.9;

export interface DownloadMultiPagePdfOptions {
  filename: string;
  inlineImages?: boolean;
  /** Allinea il contenuto in alto (default: centrato verticalmente). */
  pageAlign?: 'top' | 'center';
  /** Stessa scala su tutte le pagine (evita che la pagina più piena rimpicciolisca solo sé stessa). */
  uniformPageScale?: boolean;
}

export interface PrintMultiPagePdfOptions {
  documentTitle?: string;
  inlineImages?: boolean;
  pageAlign?: 'top' | 'center';
  uniformPageScale?: boolean;
}

interface SavedOverflow {
  el: HTMLElement;
  overflow: string;
  maxHeight: string;
}

function unlockScrollContainers(root: HTMLElement): SavedOverflow[] {
  const saved: SavedOverflow[] = [];
  let el: HTMLElement | null = root.parentElement;
  while (el && el !== document.body) {
    saved.push({
      el,
      overflow: el.style.overflow,
      maxHeight: el.style.maxHeight,
    });
    el.style.overflow = 'visible';
    el.style.maxHeight = 'none';
    el = el.parentElement;
  }
  return saved;
}

function restoreScrollContainers(saved: SavedOverflow[]) {
  for (const { el, overflow, maxHeight } of saved) {
    el.style.overflow = overflow;
    el.style.maxHeight = maxHeight;
  }
}

async function waitForIframeImages(doc: Document): Promise<void> {
  const images = Array.from(doc.images);
  await Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    }),
  );
}

async function capturePreviewCanvas(
  paper: HTMLElement,
  inlineImages: boolean,
): Promise<HTMLCanvasElement> {
  const scrollHost = paper.closest('.overflow-y-auto') as HTMLElement | null;
  const savedScrollTop = scrollHost?.scrollTop ?? 0;
  let restoreImages: (() => void) | undefined;

  if (scrollHost) scrollHost.scrollTop = 0;
  paper.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior });

  try {
    if (inlineImages) {
      await waitForDocumentImages(paper);
      restoreImages = await inlineImagesForPdfCapture(paper);
    }

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    const { default: html2canvas } = await import('html2canvas');

    return html2canvas(paper, {
      scale: PDF_CAPTURE_SCALE,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      allowTaint: true,
    });
  } finally {
    restoreImages?.();
    if (scrollHost) scrollHost.scrollTop = savedScrollTop;
  }
}

function canvasToJpeg(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/jpeg', PDF_JPEG_QUALITY);
}

function canvasNaturalHeightMm(canvas: HTMLCanvasElement, pdfW: number): number {
  return pdfW * (canvas.height / canvas.width);
}

function canvasFitScale(canvas: HTMLCanvasElement, pdfW: number, pdfH: number): number {
  const naturalH = canvasNaturalHeightMm(canvas, pdfW);
  return Math.min(1, pdfH / naturalH);
}

function canvasPlacement(
  canvas: HTMLCanvasElement,
  pdfW: number,
  pdfH: number,
  pageAlign: 'top' | 'center',
  forcedScale?: number,
): { x: number; y: number; w: number; h: number } {
  const naturalH = canvasNaturalHeightMm(canvas, pdfW);
  const scale = forcedScale ?? Math.min(1, pdfH / naturalH);
  const w = pdfW * scale;
  const h = naturalH * scale;
  const x = (pdfW - w) / 2;
  const y = pageAlign === 'top' ? 0 : (pdfH - h) / 2;
  return { x, y, w, h };
}

/** Ridimensiona il contenuto per riempire una singola pagina A4 (larghezza piena). */
function addCanvasSinglePageToPdf(
  canvas: HTMLCanvasElement,
  pdf: import('jspdf').jsPDF,
  pageAlign: 'top' | 'center' = 'center',
  forcedScale?: number,
): void {
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  const imgData = canvasToJpeg(canvas);
  const { x, y, w, h } = canvasPlacement(canvas, pdfW, pdfH, pageAlign, forcedScale);
  pdf.addImage(imgData, 'JPEG', x, y, w, h, undefined, 'FAST');
}

function collectPdfPages(root: HTMLElement): HTMLElement[] {
  const pages = Array.from(root.querySelectorAll<HTMLElement>('[data-pdf-page]'));
  return pages.length > 0 ? pages : [root];
}

function canvasPlacementOnA4(
  canvas: HTMLCanvasElement,
  pageAlign: 'top' | 'center' = 'center',
  forcedScale?: number,
): { x: number; y: number; w: number; h: number } {
  return canvasPlacement(canvas, 210, 297, pageAlign, forcedScale);
}

/** Save a lightweight multi-page A4 PDF from the report preview. */
export async function downloadMultiPagePdfFromElement(
  paper: HTMLElement,
  options: DownloadMultiPagePdfOptions,
): Promise<void> {
  const { filename, inlineImages = true, pageAlign = 'center', uniformPageScale = false } = options;
  const unlocked = unlockScrollContainers(paper);
  const pages = collectPdfPages(paper);

  try {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pdfW = pdf.internal.pageSize.getWidth();
    const pdfH = pdf.internal.pageSize.getHeight();
    const canvases = await Promise.all(
      pages.map((page) => capturePreviewCanvas(page, inlineImages)),
    );
    const sharedScale = uniformPageScale && canvases.length > 1
      ? Math.min(...canvases.map((canvas) => canvasFitScale(canvas, pdfW, pdfH)))
      : undefined;

    for (let i = 0; i < canvases.length; i += 1) {
      if (i > 0) pdf.addPage();
      addCanvasSinglePageToPdf(canvases[i], pdf, pageAlign, sharedScale);
    }

    pdf.save(filename);
  } finally {
    restoreScrollContainers(unlocked);
  }
}

/** Print the same lightweight capture used for PDF export. */
export async function printMultiPagePdfPreviewFromElement(
  paper: HTMLElement,
  options: PrintMultiPagePdfOptions = {},
): Promise<void> {
  const { documentTitle = 'Report', inlineImages = true, pageAlign = 'center', uniformPageScale = false } = options;
  const unlocked = unlockScrollContainers(paper);

  try {
    const pages = collectPdfPages(paper);
    const canvases = await Promise.all(
      pages.map((pageEl) => capturePreviewCanvas(pageEl, inlineImages)),
    );
    const sharedScale = uniformPageScale && canvases.length > 1
      ? Math.min(...canvases.map((canvas) => canvasFitScale(canvas, 210, 297)))
      : undefined;
    const pageImages = canvases.map((canvas) => {
      const { x, y, w, h } = canvasPlacementOnA4(canvas, pageAlign, sharedScale);
      return { imgData: canvasToJpeg(canvas), x, y, w, h };
    });

    const iframe = document.createElement('iframe');
    iframe.title = documentTitle;
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(iframe);

    const printDoc = iframe.contentDocument ?? iframe.contentWindow?.document;
    if (!printDoc) throw new Error('Print frame not available.');

    const pageMarkup = pageImages
      .map(
        ({ imgData, x, y, w, h }) =>
          `<div class="page"><img src="${imgData}" alt="" style="left:${x}mm;top:${y}mm;width:${w}mm;height:${h}mm;" /></div>`,
      )
      .join('\n');

    printDoc.open();
    printDoc.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${documentTitle}</title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      html, body { margin: 0; padding: 0; background: #fff; }
      .page {
        width: 210mm;
        height: 297mm;
        overflow: hidden;
        background: #fff;
        position: relative;
        page-break-after: always;
      }
      .page:last-child { page-break-after: auto; }
      img {
        display: block;
        position: absolute;
      }
    </style>
  </head>
  <body>
    ${pageMarkup}
  </body>
</html>`);
    printDoc.close();

    await waitForIframeImages(printDoc);

    const cleanup = () => iframe.remove();
    iframe.contentWindow?.addEventListener('afterprint', cleanup, { once: true });
    window.setTimeout(cleanup, 60_000);

    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  } finally {
    restoreScrollContainers(unlocked);
  }
}
