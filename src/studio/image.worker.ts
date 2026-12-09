import { extractObject, magicRemove, type PixelImage, type SelectionRect } from './imageProcessing';
import { grabCutMask, readyOpenCV, resampleForSegmentation, upscaleMask } from './grabcut';
import { cleanMask, selectSubject } from './subjectSelection';
export interface ImageJob { id: number; command: 'subject' | 'magic' | 'extract' | 'refine' | 'clean'; image: PixelImage; mask: Uint8ClampedArray; guidance: Uint8Array; x: number; y: number; tolerance: number; rect: SelectionRect }
export interface ImageResult { id: number; mask?: Uint8ClampedArray; error?: string; engine?: 'magic' | 'native' | 'opencv' | 'cleanup' }
self.onmessage = async (event: MessageEvent<ImageJob>) => {
  const job = event.data;
  try {
    let mask: Uint8ClampedArray, engine: ImageResult['engine'];
    if (job.command === 'magic') { mask = magicRemove(job.image, job.mask, job.x, job.y, job.tolerance); engine = 'magic'; }
    else if(job.command === 'clean'){mask=cleanMask(job.mask,job.image.width,job.image.height,job.guidance);engine='cleanup';}
    else {
      const loaded = await optionalOpenCV();
      if(job.command==='subject'&&!loaded)throw new Error('La selezione del soggetto richiede OpenCV. Ricarica lo studio oppure usa l’estrazione guidata.');
      const sampled = resampleForSegmentation(job.image, job.mask, job.guidance, job.rect, loaded ? 1024 : 128);
      const segmented = job.command==='subject'?selectSubject(loaded!.cv,sampled.image,job.x*sampled.scale,job.y*sampled.scale,sampled.guidance):loaded ? grabCutMask(loaded.cv, sampled.image, sampled.rect, sampled.mask, sampled.guidance, job.command === 'refine') : extractObject(sampled.image, sampled.rect, sampled.guidance, job.command === 'refine' ? sampled.mask : undefined);
      mask = upscaleMask(segmented, sampled.image.width, sampled.image.height, job.image, job.guidance); engine = loaded ? 'opencv' : 'native';
    }
    for (let p = 0; p < mask.length; p++) mask[p]=Math.min(job.image.data[p*4+3],job.guidance[p]===1?255:job.guidance[p]===2?0:mask[p]);
    self.postMessage({ id: job.id, mask, engine } satisfies ImageResult, { transfer: [mask.buffer] });
  } catch (error) { self.postMessage({ id: job.id, error: error instanceof Error ? error.message : 'Scontorno non riuscito.' } satisfies ImageResult); }
};
let cvPromise: Promise<{ cv: any } | null> | undefined;
function optionalOpenCV(): Promise<{ cv: any } | null> {
  return cvPromise ??= (async () => {
    const base = new URL(import.meta.env.BASE_URL + 'studio-vendor/', self.location.origin);
    const response = await fetch(new URL('manifest.json', base));
    if (!response.ok) return null;
    let manifest: { opencv?: boolean }; try { manifest = await response.json(); } catch { return null; }
    if (!manifest.opencv) return null;
    const module = await import(/* @vite-ignore */ new URL('opencv.mjs', base).href);
    return readyOpenCV(module.default);
  })();
}
