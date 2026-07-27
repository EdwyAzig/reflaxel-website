import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { optimize } from 'svgo';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');

const MARKETING_PNGS = [
  'Ordini.png',
  'DDT.png',
  'DDT2.png',
  'CentroEmail.png',
  'InventarioDDT.png',
  'DDT-Fornitore.png',
  'Scadenziario.png',
  'Scadenziario-PDF.png',
];

async function optimizeSvgs(dir, { onlyAssets = false } = {}) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (onlyAssets && entry.name !== 'assets') continue;
      await optimizeSvgs(full, { onlyAssets });
      continue;
    }
    if (!entry.name.endsWith('.svg')) continue;
    try {
      const input = await readFile(full, 'utf8');
      const result = optimize(input, {
        path: full,
        multipass: true,
        plugins: ['preset-default'],
      });
      if (result.data !== input) {
        await writeFile(full, result.data);
        const before = Buffer.byteLength(input, 'utf8');
        const after = Buffer.byteLength(result.data, 'utf8');
        console.log(`SVGO ${path.relative(root, full)}: ${(before / 1024).toFixed(1)}KB → ${(after / 1024).toFixed(1)}KB`);
      }
    } catch (err) {
      console.warn(`SVGO skip ${path.relative(root, full)}: ${err.message}`);
    }
  }
}

async function convertMarketingPngs() {
  for (const name of MARKETING_PNGS) {
    const pngPath = path.join(publicDir, name);
    const webpPath = pngPath.replace(/\.png$/i, '.webp');
    try {
      const meta = await sharp(pngPath).metadata();
      await sharp(pngPath).webp({ quality: 88, effort: 6 }).toFile(webpPath);
      const pngStat = (await readFile(pngPath)).length;
      const webpStat = (await readFile(webpPath)).length;
      console.log(
        `WebP ${name}: ${(pngStat / 1024).toFixed(1)}KB → ${(webpStat / 1024).toFixed(1)}KB (${meta.width}x${meta.height})`,
      );
    } catch (err) {
      console.warn(`Skip ${name}: ${err.message}`);
    }
  }
}

await optimizeSvgs(path.join(publicDir, 'assets'));
await convertMarketingPngs();
console.log('Asset optimization complete.');
