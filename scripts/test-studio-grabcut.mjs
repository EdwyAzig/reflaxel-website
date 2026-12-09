import assert from 'node:assert/strict';
import cvModule from '@techstark/opencv-js';
import { loadSource } from './load-source.mjs';
const { readyOpenCV, grabCutMask, resampleForSegmentation, upscaleMask } = await loadSource('src/studio/grabcut.ts');
const { cv } = await readyOpenCV(cvModule);
assert.equal(typeof cv.grabCut, 'function');
const width = 180, height = 180, data = new Uint8ClampedArray(width * height * 4);
for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
  const p = y * width + x, subject = x >= 55 && x <= 125 && y >= 30 && y <= 150, shade = (x * 7 + y * 3) % 9;
  const color = subject ? [35 + shade, 90 + shade, 175 + shade] : [235 + shade, 230 + shade, 225 + shade];
  data.set([...color, 255], p * 4);
}
const image = { width, height, data }, previous = new Uint8ClampedArray(width * height).fill(255), guidance = new Uint8Array(width * height), rect = { x: 35, y: 15, width: 110, height: 150 };
const first = grabCutMask(cv, image, rect, previous, guidance, false);
assert.equal(first[0], 0); assert.equal(first[80 * width + 80], 255); assert.equal(first[160 * width + 160], 0);
// Actual hard constraints: preserve a marked background-coloured pixel and remove a marked subject pixel.
for (let y = 70; y < 80; y++) for (let x = 75; x < 85; x++) { const p = y * width + x; data.set([240, 238, 230, 255], p * 4); guidance[p] = 1; }
for (let y = 100; y < 110; y++) for (let x = 100; x < 110; x++) guidance[y * width + x] = 2;
const refined = grabCutMask(cv, image, rect, first, guidance, true);
assert.equal(refined[75 * width + 80], 255, 'Keep strokes must constrain GrabCut');
assert.equal(refined[105 * width + 105], 0, 'Remove strokes must constrain GrabCut');
assert.equal(data[3], 255, 'Segmentation must preserve the original image');
const sampled = resampleForSegmentation(image, refined, guidance, rect, 90); assert.equal(sampled.image.width, 90); assert(sampled.guidance.some(v => v === 1)); assert(sampled.guidance.some(v => v === 2));
const upscaled = upscaleMask(sampled.mask, 90, 90, image, guidance); assert.equal(upscaled.length, width * height); assert.equal(upscaled[75 * width + 80], 255); assert.equal(upscaled[105 * width + 105], 0);
const transparent = { ...image, data: image.data.slice() }; transparent.data[(75 * width + 80) * 4 + 3] = 0; assert.equal(upscaleMask(sampled.mask, 90, 90, transparent, guidance)[75 * width + 80], 0);
console.log('PASS: real OpenCV 4.12 GrabCut, rectangle extraction, hard keep/remove refinement, source preservation, downsampling and transparent high-resolution mask reconstruction.');
