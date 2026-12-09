// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { get, set } from 'idb-keyval';
import { type StudioData, type Asset, type Brand } from './types';
import { createProject, uid } from './engine';
import { sceneAssets } from './scenes';
import { allowedFont, safeFontSource } from './fontCatalog';

const KEY = 'reflaxel-creative-studio-v1';
export function seedData(): StudioData {
  const brands: Brand[] = [{ id: uid(), name: 'RE: Flaxel', industry: tr("Studio creativo"), accent: '#b8afe0', background: '#f5f2ed', ink: '#2c2e33', font: 'sans-serif', logo: '', description: tr("Diamo forma alla tua prossima bella idea."), cta: tr("Parliamone insieme"), hashtags: '#reflaxel #design #marketing #creatività' }];
  const assets: Asset[] = [
    { id: uid(), brandId: brands[0].id, name: tr("Le idee si fanno sentire."), src: '/images/marketing/marketing-atelier.webp', kind: 'image', description: tr("Strategia, contenuti e un carattere tutto tuo."), price: '', color: '#b6a4cf' },
    { id: uid(), brandId: brands[0].id, name: tr("La pausa più bella."), src: '/images/marketing/campaign-cafe.webp', kind: 'image', description: tr("Il tuo piccolo rituale quotidiano."), price: '', color: '#d6a7b0' },
    { id: uid(), brandId: brands[0].id, name: tr("Piccoli, bei rituali."), src: '/images/marketing/campaign-beauty.webp', kind: 'image', description: tr("Un momento da dedicare a te."), price: '', color: '#bea4d0' },
  ];
  return { version: 1, brands, assets: [...assets.map(a => ({ ...a, rights: 'illustrative' as const, scope: 'global' as const, license: 'Concept illustrativo RE: Flaxel. Sostituire con materiale del cliente per la consegna.', tags: ['concept'] })), ...sceneAssets(brands[0].id)], projects: [], activeBrandId: brands[0].id };
}
export async function loadStudio(): Promise<StudioData> { const saved = await get<unknown>(KEY); if (saved === undefined) return seedData(); const data = validateBackup(saved), missing = sceneAssets(data.brands[0].id).filter(a => !data.assets.some(existing => existing.id === a.id || existing.scope === 'global' && existing.src === a.src)); return missing.length ? { ...data, assets: [...data.assets, ...missing.slice(0, Math.max(0, 5000 - data.assets.length))] } : data; }
let saveQueue = Promise.resolve();
export function saveStudio(data: StudioData) {
  const pending = saveQueue.catch(() => {}).then(async () => {
    if (import.meta.env.DEV) {
      const previous = await get<StudioData>(KEY);
      const { creativeFingerprint, brandFingerprint } = await import('./workflow');
      const changed = data.brands.filter(b => { const old = previous?.brands.find(v => v.id === b.id); return old && brandFingerprint(old) !== brandFingerprint(b); }).map(b => b.id);
      const byId = new Map(data.projects.map(p => [p.id, p]));
      const changedProjects = (previous?.projects ?? []).filter(p => { const next = byId.get(p.id); return !next || p.updatedAt !== next.updatedAt && creativeFingerprint(p) !== creativeFingerprint(next); }).map(p => p.id);
      await set(KEY, data);
      if (changed.length || changedProjects.length) { const bridge = await import('@/marketing-workspace/studioBridge'); if (changed.length) await bridge.invalidateChangedBrands(changed); if (changedProjects.length) await bridge.invalidateChangedProjects(changedProjects); }
    } else await set(KEY, data);
  });
  saveQueue = pending; return pending;
}
const hex = (v: unknown) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const str = (v: unknown, limit = 20000) => typeof v === 'string' && v.length <= limit;
const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 100000;
const industries=['construction','showroom','saas','beauty'];
export function safeImage(v: unknown): v is string { return typeof v === 'string' && (v === '' || /^data:image\/(png|jpeg|webp);base64,[A-Za-z\d+/=]+$/.test(v) || /^\/images\/marketing\/[\w-]+\.webp$/.test(v)); }
/** Reject incompatible or unsafe input before it can replace a saved workspace. */
export function validateBackup(value: unknown): StudioData {
  const fail = () => { throw new Error(tr("Backup non valido o incompatibile. Il tuo studio non è stato modificato.")); };
  if (!value || typeof value !== 'object') return fail();
  const d = value as StudioData;
  if (d.version !== 1 || !Array.isArray(d.brands) || !d.brands.length || d.brands.length > 100 || !Array.isArray(d.assets) || d.assets.length > 5000 || !Array.isArray(d.projects) || d.projects.length > 5000) return fail();
  const ids = new Set<string>();
  for (const b of d.brands) {
    if (!b || !str(b.id, 100) || ids.has(b.id) || !str(b.name, 100) || !b.name.trim() || !str(b.industry, 150) || !hex(b.accent) || !hex(b.background) || !hex(b.ink) || !safeImage(b.logo) || !str(b.description) || !str(b.cta, 100) || !str(b.hashtags)) return fail();
    if(b.fonts!==undefined&&(!Array.isArray(b.fonts)||b.fonts.length>20||new Set(b.fonts.map(f=>f?.id)).size!==b.fonts.length||!b.fonts.every(f=>f&&str(f.id,100)&&/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(f.id)&&f.family==='brand-font-'+f.id&&str(f.name,100)&&f.name.trim()&&safeFontSource(f.src)&&['font/woff2','font/ttf','font/otf'].includes(f.mime)&&f.src.startsWith('data:'+f.mime+';')&&['owned','licensed'].includes(f.rights)&&str(f.license,2000)&&f.license.trim())))return fail();
    if(!allowedFont(b.font,b.fonts?.map(f=>f.family)))return fail();
    if(b.industryPack!==undefined&&!industries.includes(b.industryPack))return fail();
    for(const field of ['personality','audience'] as const)if(b[field]!==undefined&&!str(b[field],2000))return fail();
    ids.add(b.id);
    for (const field of ['email', 'contact', 'guidelines'] as const) if (b[field] !== undefined && !str(b[field], field === 'guidelines' ? 4000 : field === 'email' ? 320 : 200)) return fail();
    if (b.preferredStyle !== undefined && !['editorial', 'soft', 'royal', 'neon', 'bold', 'minimal'].includes(b.preferredStyle)) return fail();
    if (b.copyBlocks !== undefined && (!Array.isArray(b.copyBlocks) || b.copyBlocks.length > 100 || new Set(b.copyBlocks.map(c => c?.id)).size !== b.copyBlocks.length || !b.copyBlocks.every(c => c && str(c.id, 100) && str(c.name, 100) && c.name.trim() && str(c.text, 12000) && ['headline','body','cta','hashtags'].includes(c.kind)))) return fail();
  }
  if (!ids.has(d.activeBrandId)) return fail();
  if(d.inspiration!==undefined&&(!Array.isArray(d.inspiration)||d.inspiration.length>1000||new Set(d.inspiration.map(n=>n?.id)).size!==d.inspiration.length||!d.inspiration.every(n=>{if(!n||!str(n.id,100)||!ids.has(n.brandId)||!str(n.title,100)||!n.title.trim()||!str(n.note,4000)||!str(n.url,2000)||!industries.includes(n.industry)||n.style!==undefined&&!['editorial','soft','royal','neon','bold','minimal'].includes(n.style)||!['awareness','leads','sales','trust'].includes(n.objective)||!str(n.createdAt,40)||!Number.isFinite(Date.parse(n.createdAt)))return false;try{return new URL(n.url).protocol==='https:';}catch{return false;}})))return fail();
  const entityIds = new Set<string>();
  for (const a of d.assets) {
    if (!a || !str(a.id, 100) || entityIds.has(a.id) || !ids.has(a.brandId) || !str(a.name, 100) || !safeImage(a.src) || !a.src || !['image', 'product', 'background'].includes(a.kind) || !str(a.description) || !str(a.price, 100) || (a.color && !hex(a.color))) return fail();
    entityIds.add(a.id);
    if (a.scope !== undefined && !['company', 'global'].includes(a.scope) || a.rights !== undefined && !['owned', 'licensed', 'illustrative', 'unknown'].includes(a.rights) || a.license !== undefined && !str(a.license, 2000) || a.originalId !== undefined && !str(a.originalId, 100) || a.tags !== undefined && (!Array.isArray(a.tags) || a.tags.length > 30 || !a.tags.every(t => str(t, 50)))) return fail();
  }
  for (const p of d.projects) {
    if (!p || !str(p.id, 100) || entityIds.has(p.id) || !ids.has(p.brandId) || !str(p.name, 100) || !['portrait', 'square', 'story', 'landscape'].includes(p.format) || !['editorial', 'soft', 'royal', 'neon', 'bold', 'minimal'].includes(p.style) || !['split', 'cover', 'framed', 'floating'].includes(p.layout) || !['rounded', 'solid', 'glass', 'neon'].includes(p.card) || !hex(p.background) || !hex(p.ink) || !hex(p.accent) || !str(p.title) || !str(p.description) || !str(p.cta, 100) || !str(p.price, 100) || !safeImage(p.image) || !str(p.caption) || !str(p.scheduledFor, 30) || (p.scheduledFor && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(p.scheduledFor)) || !str(p.updatedAt, 40) || !Number.isFinite(Date.parse(p.updatedAt)) || !['draft', 'review', 'ready'].includes(p.status) || typeof p.favorite !== 'boolean' || typeof p.template !== 'boolean' || !Array.isArray(p.layers) || p.layers.length > 100) return fail();
    entityIds.add(p.id);
    if(p.industryPack!==undefined&&!industries.includes(p.industryPack)||p.structureId!==undefined&&!str(p.structureId,100)||p.typography!==undefined&&!['impact','editorial','centered','vertical'].includes(p.typography))return fail();
    for(const field of ['creativeEvidence','offerValidity','testimonialConsent']as const)if(p[field]!==undefined&&!str(p[field],field==='offerValidity'?200:field==='testimonialConsent'?2000:4000))return fail();
    if(p.systemStyle&&(!finite(p.systemStyle.spacing)||p.systemStyle.spacing<0||p.systemStyle.spacing>200||!finite(p.systemStyle.radius)||p.systemStyle.radius<0||p.systemStyle.radius>500||!finite(p.systemStyle.shadow)||p.systemStyle.shadow<0||p.systemStyle.shadow>1||!['rounded','solid','glass','neon'].includes(p.systemStyle.card)))return fail();
    if(p.brief!==undefined&&!str(p.brief,4000))return fail();
    if (p.purpose !== undefined && !['product', 'offer', 'launch', 'testimonial'].includes(p.purpose)) return fail();
    if (p.fx && (!['clean', 'royal', 'editorial', 'neon'].includes(p.fx.preset) || ![p.fx.light, p.fx.shadow].every(v => finite(v) && v >= 0 && v <= 1) || typeof p.fx.pedestal !== 'boolean' || typeof p.fx.reflection !== 'boolean')) return fail();
    if (p.reviews !== undefined && (!Array.isArray(p.reviews) || p.reviews.length > 100 || !p.reviews.every(r => r && str(r.id, 100) && str(r.at, 40) && Number.isFinite(Date.parse(r.at)) && str(r.author, 200) && str(r.note, 4000) && ['approved', 'changes'].includes(r.decision) && /^[a-f\d]{32}$/.test(r.fingerprint)))) return fail();
    const layerIds = new Set<string>();
    for (const l of p.layers) {
      if (!l || !str(l.id, 100) || layerIds.has(l.id) || !str(l.role, 100) || !str(l.name, 100) || !['text', 'image', 'rect', 'ellipse','triangle','star','line'].includes(l.type) || ![l.x, l.y, l.width, l.height, l.rotation, l.opacity].every(finite) || l.width <= 0 || l.height <= 0 || l.opacity < 0 || l.opacity > 1 || !hex(l.fill) || typeof l.hidden !== 'boolean' || typeof l.locked !== 'boolean' || (l.text !== undefined && !str(l.text)) || (l.src !== undefined && !safeImage(l.src)) || (l.fontFamily !== undefined && !allowedFont(l.fontFamily,d.brands.find(b=>b.id===p.brandId)?.fonts?.map(f=>f.family))) || (l.fit !== undefined && !['cover', 'contain'].includes(l.fit))) return fail();
      if(l.clipShape!==undefined&&!['rect','ellipse'].includes(l.clipShape))return fail();
      if(l.crop&&(![l.crop.x,l.crop.y,l.crop.width,l.crop.height,l.crop.sourceWidth,l.crop.sourceHeight].every(finite)||l.crop.x<0||l.crop.y<0||l.crop.width<.01||l.crop.height<.01||l.crop.x+l.crop.width>1.000001||l.crop.y+l.crop.height>1.000001||l.crop.sourceWidth<1||l.crop.sourceHeight<1||l.crop.sourceWidth>20000||l.crop.sourceHeight>20000))return fail();
      for(const key of ['flipX','underline','linethrough']as const)if(l[key]!==undefined&&typeof l[key]!=='boolean')return fail();
      for(const key of ['scaleX','scaleY']as const)if(l[key]!==undefined&&(!finite(l[key])||l[key]!<=0||l[key]!>20))return fail();
      for(const key of ['skewX','skewY']as const)if(l[key]!==undefined&&(!finite(l[key])||Math.abs(l[key]!)>=90))return fail();
      if(l.lineHeight!==undefined&&(!finite(l.lineHeight)||l.lineHeight<.5||l.lineHeight>5)||l.charSpacing!==undefined&&!finite(l.charSpacing)||l.textAlign!==undefined&&!['left','center','right','justify'].includes(l.textAlign)||l.fontStyle!==undefined&&!['normal','italic'].includes(l.fontStyle)||l.stroke!==undefined&&!hex(l.stroke)||l.strokeWidth!==undefined&&(!finite(l.strokeWidth)||l.strokeWidth<0||l.strokeWidth>100)||l.groupId!==undefined&&(!str(l.groupId,100)||!l.groupId))return fail();
      for (const key of ['fontSize', 'fontWeight', 'radius', 'brightness', 'contrast', 'saturation', 'shadowBlur', 'shadowOpacity'] as const) if (l[key] !== undefined && (!finite(l[key]) || l[key]! < 0)) return fail();
      if (l.shadowColor !== undefined && !hex(l.shadowColor) || l.flipY !== undefined && typeof l.flipY !== 'boolean' || l.shadow !== undefined && typeof l.shadow !== 'boolean') return fail();
      layerIds.add(l.id);
    }
  }
  return d;
}

export async function readImage(file: File): Promise<{ src: string; color: string }> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) throw new Error(tr("Scegli un file JPG, PNG o WebP fino a 12 MB."));
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url; await image.decode();
    const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d')!; context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const sample = document.createElement('canvas'); sample.width = 64; sample.height = 64;
    const ctx = sample.getContext('2d')!; ctx.drawImage(image, 0, 0, 64, 64);
    const pixels = ctx.getImageData(0, 0, 64, 64).data, bins = new Map<string, { count: number; sum: number[] }>();
    // Quantized histogram, ignoring transparent pixels and near-white/black backgrounds.
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 160 || Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) < 24 || Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 235) continue;
      const key = [pixels[i], pixels[i + 1], pixels[i + 2]].map(c => c >> 5).join('-');
      const bin = bins.get(key) ?? { count: 0, sum: [0, 0, 0] }; bin.count++; for (let c = 0; c < 3; c++) bin.sum[c] += pixels[i + c]; bins.set(key, bin);
    }
    const dominant = [...bins.values()].sort((a, b) => b.count - a.count)[0];
    const color = dominant ? '#' + dominant.sum.map(c => Math.round(c / dominant.count).toString(16).padStart(2, '0')).join('') : '#999999';
    return { src: canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/webp', .9), color };
  } catch { throw new Error(tr("Non riesco a leggere questa immagine. Prova un altro file.")); }
  finally { URL.revokeObjectURL(url); }
}

export function downloadFile(blob: Blob, name: string) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000); }
export function downloadBackup(data: StudioData) { downloadFile(new Blob([JSON.stringify(data)], { type: 'application/json' }), `re-creative-studio-${new Date().toISOString().slice(0, 10)}.json`); }
export function productProjects(data: StudioData, templateId: string, assets: Asset[]) {
  const template = data.projects.find(p => p.id === templateId);
  if (!template) return [];
  const brand = data.brands.find(b => b.id === template.brandId)!;
  return assets.filter(a => a.brandId === brand.id || a.scope === 'global').map(a => {
    const p = createProject(brand, template.style, template.layout, template.format, a, template.card);
    const layers = template.layers.map(l => ({ ...l, ...(l.role === 'title' ? { text: a.name } : l.role === 'description' ? { text: a.description } : l.role === 'price' ? { text: a.price } : ['image', 'fx-reflection'].includes(l.role) ? { src: a.src,crop:undefined } : {}) }));
    if (a.price && !layers.some(l => l.role === 'price')) {
      const price = p.layers.find(l => l.role === 'price');
      if (price) layers.push({ ...price, fill: template.ink });
    }
    return { ...p, background: template.background, ink: template.ink, accent: template.accent, fx: template.fx, purpose: template.purpose, structureId:template.structureId,industryPack:template.industryPack,typography:template.typography,systemStyle:template.systemStyle,layers };
  });
}
