import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

// Temporary local QA page. It never writes the real studio's IndexedDB archive.
const root = path.resolve(import.meta.dirname, '..');
const code = `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StudioCanvas, exportArtboard } from './src/studio/StudioCanvas';
import { seedData, readImage, validateBackup } from './src/studio/storage';
import { createProject } from './src/studio/engine';
const result = document.getElementById('result');
const check = (condition, name) => { if (!condition) throw new Error(name); result.textContent += '✓ ' + name + '\\n'; };
document.getElementById('run').onclick = async () => {
 result.textContent = ''; const button = document.getElementById('run'); button.disabled = true;
 try {
  const source = document.createElement('canvas'); source.width = 40; source.height = 40;
  const context = source.getContext('2d'); context.fillStyle = '#1264cc'; context.fillRect(0,0,40,40); context.clearRect(0,0,3,3);
  const sourceBlob = await new Promise(resolve => source.toBlob(resolve, 'image/png'));
  const uploaded = await readImage(new File([sourceBlob], 'prodotto.png', {type:'image/png'}));
  check(uploaded.src.startsWith('data:image/png;base64,'), 'Caricamento PNG con trasparenza');
  check(uploaded.color === '#1264cc', 'Estrazione del colore dominante dai pixel');
  let rejected = false; try { await readImage(new File(['not an image'], 'test.txt', {type:'text/plain'})); } catch { rejected = true; }
  check(rejected, 'Rifiuto di file non supportati');
  const data = seedData(); data.assets[0].src = uploaded.src; data.assets[0].color = uploaded.color;
  const project = createProject(data.brands[0], 'minimal', 'framed', 'portrait', data.assets[0]); data.projects.push(project);
  validateBackup(JSON.parse(JSON.stringify(data))); check(true, 'Backup completo con immagine incorporata');
  document.getElementById('art').innerHTML = renderToStaticMarkup(React.createElement(StudioCanvas, {project, selected:'title', guides:true, onSelect:()=>{}}));
  const svg = document.querySelector('svg');
  const originalURL = URL.createObjectURL.bind(URL), originalClick = HTMLAnchorElement.prototype.click;
  let captured;
  URL.createObjectURL = blob => { captured = blob; return originalURL(blob); };
  HTMLAnchorElement.prototype.click = function() {};
  const inspect = async (type, transparent) => {
    captured = null; await exportArtboard(svg, project, type, transparent);
    const blob = captured; check(blob && blob.type === 'image/' + type, 'Esportazione ' + type.toUpperCase() + (transparent ? ' trasparente' : ''));
    const bitmap = await createImageBitmap(blob); check(bitmap.width === 1080 && bitmap.height === 1350, 'Dimensioni effettive 1080 × 1350');
    const test = document.createElement('canvas'); test.width = bitmap.width; test.height = bitmap.height; const ctx = test.getContext('2d'); ctx.drawImage(bitmap,0,0);
    check(ctx.getImageData(0,0,1,1).data[3] === (transparent ? 0 : 255), 'Canale alpha ' + (transparent ? 'trasparente' : 'opaco'));
    const center = ctx.getImageData(540,450,1,1).data; check(center[2] > center[0] + 80, 'Fotografia inclusa nel file esportato'); bitmap.close();
  };
  try { await inspect('png',false); await inspect('png',true); await inspect('jpeg',false); }
  finally { URL.createObjectURL = originalURL; HTMLAnchorElement.prototype.click = originalClick; }
  document.getElementById('status').textContent = 'Tutti i controlli browser superati.';
 } catch(error) { document.getElementById('status').textContent = 'ERRORE: ' + error.message; result.textContent += error.stack; }
 finally { button.disabled = false; }
};`;
const output = await build({ stdin: { contents: code, resolveDir: root, loader: 'js' }, bundle: true, format: 'esm', write: false, jsx: 'automatic' });
const html = `<!doctype html><html lang="it"><meta charset="utf-8"><title>Creative Studio · controlli browser</title><style>body{font:14px system-ui;background:#f4f4ed;color:#30382e;padding:35px}button{padding:12px 20px;background:#726489;color:white;border:0;border-radius:6px;cursor:pointer}pre{line-height:1.9;font-size:12px;white-space:pre-wrap}#art{position:fixed;right:30px;top:30px;width:300px;opacity:.9}main{max-width:650px}h1{font-size:26px}</style><main><h1>RE: Creative Studio / Controlli browser</h1><button id="run">Esegui controlli</button><h2 id="status">Pronto.</h2><pre id="result"></pre></main><div id="art"></div><script type="module">${output.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></html>`;
const target = path.join(root, 'dist', '__studio-qa.html');
await writeFile(target, html);
console.log('Temporary QA page: http://127.0.0.1:5186/__studio-qa.html');
console.log('Remove dist/__studio-qa.html after the check. It is not part of the app.');
