import { strToU8, zipSync } from 'fflate';
import { renderProjectBlob } from './fabricScene';
import { formats, type Brand, type Project, type StudioData } from './types';
import { creativeFingerprint, deliveryChecks, usedAssets } from './workflow';
import { downloadFile } from './storage';
const escape = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const slug = (s: string) => s.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 60) || 'creazione';
const csvCell = (s: string) => '"' + (/^[\s]*[=+@-]/.test(s) ? "'" + s : s).replaceAll('"', '""') + '"';
export async function exportClientPackage(data: StudioData, brand: Brand, projects: Project[], mode: 'review' | 'delivery') {
  if (!projects.length || projects.length > 20 || projects.some(p => p.brandId !== brand.id)) throw new Error('Scegli da 1 a 20 progetti dello stesso cliente.');
  if (mode === 'delivery' && projects.some(p => deliveryChecks(p, data.assets, brand).length)) throw new Error('Completa i controlli di consegna per tutti i progetti selezionati.');
  const files: Record<string, Uint8Array> = {}, items: string[] = [], manifest: object[] = [];
  const allAssets = [...new Map(projects.flatMap(p => usedAssets(p, data.assets)).map(a => [a.id, { ...a, brandId: brand.id, scope: 'company' as const }])).values()];
  for (const [index, p] of projects.entries()) {
    const name = `${String(index + 1).padStart(2, '0')}-${slug(p.name)}-${p.format}`;
    const proof = mode==='review'?{...p,layers:[...p.layers,{id:'proof-watermark',role:'proof',name:'BOZZA',type:'text' as const,x:30,y:20,width:700,height:55,rotation:0,opacity:1,hidden:false,locked:true,fill:'#ffffff',stroke:'#222222',strokeWidth:1,text:'BOZZA · DA APPROVARE',fontSize:28,fontFamily:'sans-serif'}]}:p;
    const png = await renderProjectBlob(proof,'png',false,brand); files[`${name}.png`] = new Uint8Array(await png.arrayBuffer()); files[`${name}.txt`] = strToU8(p.caption);
    items.push(`<article><img src="${escape(name)}.png" alt="${escape(p.name)}"><div><small>${mode === 'delivery' ? 'CONSEGNA' : 'REVISIONE'} · ${escape(formats[p.format].label)} · ${formats[p.format].width} × ${formats[p.format].height} px</small><h2>${escape(p.name)}</h2><p>${escape(p.caption).replaceAll('\n', '<br>')}</p><p>Versione: ${creativeFingerprint(p)}<br>Data prevista: ${escape(p.scheduledFor || 'Da concordare')}</p></div></article>`);
    manifest.push({ id: p.id, name: p.name, format: p.format, fingerprint: creativeFingerprint(p), scheduledFor: p.scheduledFor, status: p.status, reviews: p.reviews ?? [], fonts:[...new Set(p.layers.filter(l=>!l.hidden&&l.type==='text').map(l=>l.fontFamily??'sans-serif'))].map(family=>{const f=brand.fonts?.find(f=>f.family===family);return f?{family,name:f.name,rights:f.rights,license:f.license}:{family,license:['sans-serif','Georgia','monospace'].includes(family)?'Font di sistema, non allegato':'SIL Open Font License 1.1'};}), assets: usedAssets(p, allAssets).map(a => ({ id: a.id, name: a.name, rights: a.rights ?? 'unknown', license: a.license ?? '' })) });
  }
  const workspace: StudioData = { version: 1, brands: [brand], assets: allAssets, projects, activeBrandId: brand.id };
  files['workspace-modificabile.json'] = strToU8(JSON.stringify(workspace));
  files['manifest.json'] = strToU8(JSON.stringify({ brand: brand.name, exportedAt: new Date().toISOString(), mode, projects: manifest }, null, 2));
  files['piano-contenuti.csv'] = strToU8('\uFEFF' + [['Progetto', 'Formato', 'Data prevista', 'Caption', 'Versione'], ...projects.map(p => [p.name, p.format, p.scheduledFor, p.caption, creativeFingerprint(p)])].map(row => row.map(csvCell).join(',')).join('\r\n'));
  files['LEGGIMI.txt'] = strToU8(`RE: Flaxel Studio — ${brand.name}\n${mode === 'delivery' ? 'Pacchetto consegna' : 'BOZZE PER REVISIONE, non pubblicare'}\nApri index.html per vedere i contenuti. PNG a risoluzione originale; TXT con caption; CSV per il calendario; JSON per riprendere il lavoro nello Studio.\nLe approvazioni locali sono verbali inseriti dall’operatore, non firme o identità verificate. Le date non programmano la pubblicazione. Nessun annuncio viene caricato automaticamente su Meta o Google.\n`);
  files['index.html'] = strToU8(`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(brand.name)} · ${mode === 'delivery' ? 'Consegna' : 'Revisione'}</title><style>body{margin:0;background:#f3f1ec;color:#282d30;font:16px system-ui}main{max-width:1120px;margin:auto;padding:40px 24px}h1{font:48px Georgia}article{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;margin:40px 0;padding:24px;background:white;border-radius:20px}img{width:100%;max-height:700px;object-fit:contain}p{line-height:1.65;overflow-wrap:anywhere}small{color:#6d637b}@media(max-width:650px){article{grid-template-columns:1fr}h1{font-size:34px}}</style><main><small>RE: FLAXEL / ${mode === 'delivery' ? 'CONSEGNA CLIENTE' : 'BOZZE DA APPROVARE'}</small><h1>${escape(brand.name)}</h1><p>${mode === 'delivery' ? 'Grafiche e caption pronte per il caricamento manuale nei canali concordati.' : 'Controlla testi, prezzi e immagini. Invia il riscontro indicando nome e versione del contenuto.'}</p>${items.join('')}</main></html>`);
  if (Object.values(files).reduce((sum, f) => sum + f.byteLength, 0) > 100 * 1024 * 1024) throw new Error('Il pacchetto supera 100 MB. Seleziona meno contenuti.');
  const archive = zipSync(files, { level: 4 }); downloadFile(new Blob([new Uint8Array(archive)], { type: 'application/zip' }), `${slug(brand.name)}-${mode}-${new Date().toISOString().slice(0, 10)}.zip`);
}
