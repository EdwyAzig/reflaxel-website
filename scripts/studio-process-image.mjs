import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
// Trusted operator CLI; never exposed as an unauthenticated image-processing endpoint.
const [input, output, operation = 'optimize'] = process.argv.slice(2);
if (!input || !output || !['optimize','grayscale','transparent-trim'].includes(operation)) {
  console.log('Usage: npm run studio:process-image -- input.png output.png [optimize|grayscale|transparent-trim]'); process.exit(input ? 1 : 0);
}
if (path.resolve(input) === path.resolve(output)) throw new Error('Scegli un file di uscita diverso: l’originale viene conservato.');
const data = await fs.readFile(input); if (data.byteLength > 12 * 1024 * 1024) throw new Error('Limite: 12 MB.');
let pipeline = sharp(data, { limitInputPixels: 40000000 }).rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true });
if (operation === 'grayscale') pipeline = pipeline.grayscale();
if (operation === 'transparent-trim') pipeline = pipeline.trim({ threshold: 10 });
await pipeline.png({ compressionLevel: 9 }).toFile(output); console.log('PNG pronto:', path.resolve(output));
