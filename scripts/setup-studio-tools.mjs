import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';
const root = path.resolve(import.meta.dirname, '..'), require = createRequire(import.meta.url);
const packages = ['fabric', '@techstark/opencv-js', '@supabase/supabase-js', '@fontsource/inter', '@fontsource/dm-sans', '@fontsource/playfair-display', '@fontsource/space-grotesk', '@fontsource/bebas-neue', '@fontsource/cormorant-garamond'];
const specs = ['fabric@7.4.0', '@techstark/opencv-js@4.12.0-release.1', '@supabase/supabase-js@2.118.0'];
if (process.argv.includes('--install')) {
  const command = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  // Explicit command, fixed package names, no user input or shell interpolation.
  const result = spawnSync(command, ['install', '--save-exact', '--ignore-scripts', '--no-audit', '--no-fund', '--fetch-retries=0', '--fetch-timeout=15000', ...specs], { cwd: root, stdio: 'inherit', windowsHide: true, shell: process.platform === 'win32' });
  if (result.status !== 0) { console.error('Installazione non completata. Verificare DNS e connessione al registro npm. Gli strumenti nativi restano disponibili.'); process.exit(result.status || 1); }
}
const installed = Object.fromEntries(packages.map(name => { try { require.resolve(name); return [name, true]; } catch { return [name, false]; } }));
console.log(JSON.stringify({ nativeEditor: true, nativeCutout: true, sharp: !!require.resolve('sharp'), ...installed }));
if (process.argv.includes('--check')) process.exit(0);
const directory = path.join(root, 'public', 'studio-vendor'); await fs.mkdir(directory, { recursive: true });
if (installed.fabric) await build({ stdin: { contents: "export { Canvas, Rect, Ellipse, Textbox, FabricImage, Shadow, Gradient, filters } from 'fabric';", resolveDir: root }, bundle: true, minify: true, format: 'esm', platform: 'browser', outfile: path.join(directory, 'fabric.mjs'), legalComments: 'eof' });
if (installed['@techstark/opencv-js']) await build({ stdin: { contents: "import cv from '@techstark/opencv-js'; export default cv;", resolveDir: root }, bundle: true, minify: true, format: 'esm', platform: 'browser', external: ['fs','path','crypto'], outfile: path.join(directory, 'opencv.mjs'), legalComments: 'eof' });
// Retain upstream licences with locally bundled tools; no runtime CDN dependency.
for (const name of packages.filter(name => installed[name])) {
  let directory = path.dirname(require.resolve(name)); while (directory !== path.dirname(directory)) { try { const pkg = JSON.parse(await fs.readFile(path.join(directory, 'package.json'), 'utf8')); if (pkg.name === name) break; } catch {} directory = path.dirname(directory); }
  for (const license of ['LICENSE','LICENSE.txt','LICENSE.md','LICENSE-3RD-PARTY.txt']) { try { await fs.copyFile(path.join(directory, license), path.join(root, 'public', 'studio-vendor', name.replaceAll('/', '-') + '-' + license)); } catch {} }
}
await fs.writeFile(path.join(directory, 'manifest.json'), JSON.stringify({ fabric: installed.fabric, opencv: installed['@techstark/opencv-js'] }));
console.log('Bundle locali preparati. Avvia npm run dev o ricostruisci il sito.');
