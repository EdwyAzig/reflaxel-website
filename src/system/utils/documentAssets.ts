/** Root-absolute paths — required for Netlify SPA and nested routes (e.g. /orders/123). */
import { IS_WEBSITE_DEMO } from '../demo/demoConfig';
import { DEMO_DOC_HEADER_IMG, DEMO_DOC_SIGNATURE_IMG } from '../demo/demoBranding';

export const DOC_HEADER_IMG = IS_WEBSITE_DEMO ? DEMO_DOC_HEADER_IMG : '/aldem-header.svg';
export const DOC_HEADER_ALT = IS_WEBSITE_DEMO ? 'Flexius Header' : 'ALDEM HEADER';
export const PRICING_REPORT_HEADER_IMG = '/Header-Prezzi.png';
export const DOC_SIGNATURE_IMG = IS_WEBSITE_DEMO ? DEMO_DOC_SIGNATURE_IMG : '/aldem-signature.png';
/** Timbro Flexius (bianco su nero): niente multiply, altrimenti scompare sul foglio bianco. */
export const DOC_SIGNATURE_IMG_STYLE: { mixBlendMode?: 'multiply' } = IS_WEBSITE_DEMO
  ? {}
  : { mixBlendMode: 'multiply' };
export const DOC_SIGNATURE_BOX_CLASS = IS_WEBSITE_DEMO ? 'relative h-36 w-full' : 'relative h-40 w-full';
export const DOC_SIGNATURE_IMG_CLASS = IS_WEBSITE_DEMO
  ? 'absolute bottom-0 left-0 h-32 w-32 object-contain'
  : 'absolute bottom-0 left-0 max-h-full max-w-full object-contain';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/** Wait until document images have loaded (or timed out). */
export async function waitForDocumentImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 4000);
      });
    })
  );
}

/**
 * Inline img sources as data URLs before html2canvas capture.
 * Fixes missing header/signature on Netlify (static assets + SVG rendering).
 */
export async function inlineImagesForPdfCapture(root: HTMLElement): Promise<() => void> {
  const restores: Array<{ img: HTMLImageElement; src: string }> = [];

  for (const img of Array.from(root.querySelectorAll('img'))) {
    const src = img.currentSrc || img.src;
    if (!src || src.startsWith('data:')) continue;

    try {
      const absolute = new URL(src, window.location.origin).href;
      const response = await fetch(absolute);
      if (!response.ok) continue;
      const dataUrl = await blobToDataUrl(await response.blob());
      restores.push({ img, src: img.src });
      img.src = dataUrl;
      await new Promise<void>((resolve) => {
        if (img.complete) resolve();
        else {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        }
      });
    } catch {
      // keep original src if fetch fails
    }
  }

  return () => {
    for (const { img, src } of restores) {
      img.src = src;
    }
  };
}
