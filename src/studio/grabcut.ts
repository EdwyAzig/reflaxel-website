import type { PixelImage, SelectionRect } from './imageProcessing';

/** OpenCV 4.x is a custom thenable: returning/awaiting it directly can loop forever. */
export async function readyOpenCV(module: any): Promise<{ cv: any }> {
  let cv = module;
  if (module instanceof Promise) cv = await module;
  else if (!module.Mat) await new Promise<void>((resolve, reject) => {
    const previous = module.onRuntimeInitialized;
    const timer = setTimeout(() => reject(new Error('OpenCV non si è inizializzato. Riapri lo scontorno.')), 20000);
    module.onRuntimeInitialized = () => { clearTimeout(timer); previous?.(); resolve(); };
    module.onAbort = () => { clearTimeout(timer); reject(new Error('OpenCV non è disponibile in questo browser.')); };
  });
  if (typeof cv.grabCut !== 'function') throw new Error('La libreria OpenCV installata non contiene GrabCut.');
  return { cv };
}

/** Full GrabCut with a rectangle, a previous mask and hard foreground/background brush strokes. */
export function grabCutMask(cv: any, image: PixelImage, rect: SelectionRect, previous: Uint8ClampedArray, guidance: Uint8Array, refine: boolean): Uint8ClampedArray {
  const { width: w, height: h, data } = image;
  if (w < 4 || h < 4) throw new Error('L’immagine è troppo piccola per l’estrazione guidata.');
  const rgba = cv.matFromArray(h, w, cv.CV_8UC4, data), rgb = new cv.Mat(), mask = new cv.Mat(h, w, cv.CV_8UC1), bg = new cv.Mat(), fg = new cv.Mat();
  try {
    cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
    let foreground = 0, background = 0;
    for (let p = 0; p < w * h; p++) {
      const x = p % w, y = Math.floor(p / w);
      const inside = x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
      let label = refine ? previous[p] >= 128 ? cv.GC_PR_FGD : cv.GC_PR_BGD : inside ? cv.GC_PR_FGD : cv.GC_BGD;
      if (!data[p * 4 + 3]) label = cv.GC_BGD;
      if (refine && (x === 0 || y === 0 || x === w - 1 || y === h - 1) && guidance[p] !== 1) label = cv.GC_BGD;
      if (guidance[p] === 1 && data[p * 4 + 3]) label = cv.GC_FGD;
      else if (guidance[p] === 2) label = cv.GC_BGD;
      mask.data[p] = label;
      if (label === cv.GC_FGD || label === cv.GC_PR_FGD) foreground++; else background++;
    }
    if (foreground < 5 || background < 5) throw new Error('Lascia uno sfondo fuori dal rettangolo e indica il prodotto con Conserva. Servono entrambe le aree.');
    cv.grabCut(rgb, mask, new cv.Rect(), bg, fg, refine ? 2 : 4, cv.GC_INIT_WITH_MASK);
    return Uint8ClampedArray.from({ length: w * h }, (_, p) => mask.data[p] === cv.GC_FGD || mask.data[p] === cv.GC_PR_FGD ? data[p * 4 + 3] : 0);
  } finally { rgba.delete(); rgb.delete(); mask.delete(); bg.delete(); fg.delete(); }
}

export function resampleForSegmentation(image: PixelImage, mask: Uint8ClampedArray, guidance: Uint8Array, rect: SelectionRect, limit: number) {
  const scale = Math.min(1, limit / Math.max(image.width, image.height)), width = Math.max(1, Math.round(image.width * scale)), height = Math.max(1, Math.round(image.height * scale));
  if (scale === 1) return { image, mask, guidance, rect, scale };
  const data = new Uint8ClampedArray(width * height * 4), alpha = new Uint8ClampedArray(width * height), marks = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const old = Math.min(image.height - 1, Math.floor(y / scale)) * image.width + Math.min(image.width - 1, Math.floor(x / scale)), p = y * width + x;
    data.set(image.data.subarray(old * 4, old * 4 + 4), p * 4); alpha[p] = mask[old] ?? image.data[old * 4 + 3];
  }
  // Preserve small manual strokes that a nearest-neighbour sample could miss.
  for (let p = 0; p < guidance.length; p++) if (guidance[p]) marks[Math.min(height - 1, Math.floor(Math.floor(p / image.width) * scale)) * width + Math.min(width - 1, Math.floor(p % image.width * scale))] = guidance[p];
  return { image: { width, height, data }, mask: alpha, guidance: marks, rect: { x: rect.x * scale, y: rect.y * scale, width: rect.width * scale, height: rect.height * scale }, scale };
}
export function upscaleMask(mask: Uint8ClampedArray, smallWidth: number, smallHeight: number, original: PixelImage, guidance: Uint8Array): Uint8ClampedArray {
  const out = new Uint8ClampedArray(original.width * original.height);
  for (let y = 0; y < original.height; y++) for (let x = 0; x < original.width; x++) {
    const sx = Math.max(0, (x + .5) * smallWidth / original.width - .5), sy = Math.max(0, (y + .5) * smallHeight / original.height - .5), x0 = Math.min(smallWidth - 1, Math.floor(sx)), y0 = Math.min(smallHeight - 1, Math.floor(sy)), x1 = Math.min(smallWidth - 1, x0 + 1), y1 = Math.min(smallHeight - 1, y0 + 1), dx = sx - x0, dy = sy - y0;
    const value = (mask[y0 * smallWidth + x0] * (1 - dx) + mask[y0 * smallWidth + x1] * dx) * (1 - dy) + (mask[y1 * smallWidth + x0] * (1 - dx) + mask[y1 * smallWidth + x1] * dx) * dy;
    const p = y * original.width + x; out[p] = Math.min(original.data[p * 4 + 3], guidance[p] === 1 ? 255 : guidance[p] === 2 ? 0 : value);
  }
  return out;
}
