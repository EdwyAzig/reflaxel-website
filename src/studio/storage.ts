// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { get, set } from 'idb-keyval';
import { type StudioData, type Asset, type Brand } from './types';
import { createProject, uid } from './engine';

const KEY = 'reflaxel-creative-studio-v1';
export function seedData(): StudioData {
  const brands: Brand[] = [{ id: uid(), name: 'RE: Flaxel', industry: tr("Studio creativo"), accent: '#b8afe0', background: '#f5f2ed', ink: '#2c2e33', font: 'sans-serif', logo: '', description: tr("Diamo forma alla tua prossima bella idea."), cta: tr("Parliamone insieme"), hashtags: '#reflaxel #design #marketing #creatività' }];
  const assets: Asset[] = [
    { id: uid(), brandId: brands[0].id, name: tr("Le idee si fanno sentire."), src: '/images/marketing/marketing-atelier.webp', kind: 'image', description: tr("Strategia, contenuti e un carattere tutto tuo."), price: '', color: '#b6a4cf' },
    { id: uid(), brandId: brands[0].id, name: tr("La pausa più bella."), src: '/images/marketing/campaign-cafe.webp', kind: 'image', description: tr("Il tuo piccolo rituale quotidiano."), price: '', color: '#d6a7b0' },
    { id: uid(), brandId: brands[0].id, name: tr("Piccoli, bei rituali."), src: '/images/marketing/campaign-beauty.webp', kind: 'image', description: tr("Un momento da dedicare a te."), price: '', color: '#bea4d0' },
  ];
  return { version: 1, brands, assets, projects: [], activeBrandId: brands[0].id };
}
export async function loadStudio(): Promise<StudioData> { const saved = await get<unknown>(KEY); return saved === undefined ? seedData() : validateBackup(saved); }
let saveQueue = Promise.resolve();
export function saveStudio(data: StudioData) { const pending = saveQueue.catch(() => {}).then(() => set(KEY, data)); saveQueue = pending; return pending; }
const hex = (v: unknown) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v);
const str = (v: unknown, limit = 20000) => typeof v === 'string' && v.length <= limit;
const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 100000;
export function safeImage(v: unknown): v is string { return typeof v === 'string' && (v === '' || /^data:image\/(png|jpeg|webp);base64,[A-Za-z\d+/=]+$/.test(v) || /^\/images\/marketing\/[\w-]+\.webp$/.test(v)); }
/** Reject incompatible or unsafe input before it can replace a saved workspace. */
export function validateBackup(value: unknown): StudioData {
  const fail = () => { throw new Error(tr("Backup non valido o incompatibile. Il tuo studio non è stato modificato.")); };
  if (!value || typeof value !== 'object') return fail();
  const d = value as StudioData;
  if (d.version !== 1 || !Array.isArray(d.brands) || !d.brands.length || d.brands.length > 100 || !Array.isArray(d.assets) || d.assets.length > 5000 || !Array.isArray(d.projects) || d.projects.length > 5000) return fail();
  const ids = new Set<string>();
  for (const b of d.brands) {
    if (!b || !str(b.id, 100) || ids.has(b.id) || !str(b.name, 100) || !b.name.trim() || !str(b.industry, 150) || !hex(b.accent) || !hex(b.background) || !hex(b.ink) || !['sans-serif', 'Georgia', 'monospace'].includes(b.font) || !safeImage(b.logo) || !str(b.description) || !str(b.cta, 100) || !str(b.hashtags)) return fail();
    ids.add(b.id);
  }
  if (!ids.has(d.activeBrandId)) return fail();
  const entityIds = new Set<string>();
  for (const a of d.assets) {
    if (!a || !str(a.id, 100) || entityIds.has(a.id) || !ids.has(a.brandId) || !str(a.name, 100) || !safeImage(a.src) || !a.src || !['image', 'product', 'background'].includes(a.kind) || !str(a.description) || !str(a.price, 100) || (a.color && !hex(a.color))) return fail();
    entityIds.add(a.id);
  }
  for (const p of d.projects) {
    if (!p || !str(p.id, 100) || entityIds.has(p.id) || !ids.has(p.brandId) || !str(p.name, 100) || !['portrait', 'square', 'story', 'landscape'].includes(p.format) || !['editorial', 'soft', 'royal', 'neon', 'bold', 'minimal'].includes(p.style) || !['split', 'cover', 'framed', 'floating'].includes(p.layout) || !['rounded', 'solid', 'glass', 'neon'].includes(p.card) || !hex(p.background) || !hex(p.ink) || !hex(p.accent) || !str(p.title) || !str(p.description) || !str(p.cta, 100) || !str(p.price, 100) || !safeImage(p.image) || !str(p.caption) || !str(p.scheduledFor, 30) || (p.scheduledFor && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(p.scheduledFor)) || !str(p.updatedAt, 40) || !Number.isFinite(Date.parse(p.updatedAt)) || !['draft', 'review', 'ready'].includes(p.status) || typeof p.favorite !== 'boolean' || typeof p.template !== 'boolean' || !Array.isArray(p.layers) || p.layers.length > 100) return fail();
    entityIds.add(p.id);
    const layerIds = new Set<string>();
    for (const l of p.layers) {
      if (!l || !str(l.id, 100) || layerIds.has(l.id) || !str(l.role, 100) || !str(l.name, 100) || !['text', 'image', 'rect', 'ellipse'].includes(l.type) || ![l.x, l.y, l.width, l.height, l.rotation, l.opacity].every(finite) || l.width <= 0 || l.height <= 0 || l.opacity < 0 || l.opacity > 1 || !hex(l.fill) || typeof l.hidden !== 'boolean' || typeof l.locked !== 'boolean' || (l.text !== undefined && !str(l.text)) || (l.src !== undefined && !safeImage(l.src)) || (l.fontFamily !== undefined && !['sans-serif', 'Georgia', 'monospace'].includes(l.fontFamily)) || (l.fit !== undefined && !['cover', 'contain'].includes(l.fit))) return fail();
      for (const key of ['fontSize', 'fontWeight', 'radius', 'brightness', 'contrast', 'saturation'] as const) if (l[key] !== undefined && (!finite(l[key]) || l[key]! < 0)) return fail();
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
  return assets.map(a => {
    const p = createProject(brand, template.style, template.layout, template.format, a, template.card);
    const layers = template.layers.map(l => ({ ...l, ...(l.role === 'title' ? { text: a.name } : l.role === 'description' ? { text: a.description } : l.role === 'price' ? { text: a.price } : l.role === 'image' ? { src: a.src } : {}) }));
    if (a.price && !layers.some(l => l.role === 'price')) {
      const price = p.layers.find(l => l.role === 'price');
      if (price) layers.push({ ...price, fill: template.ink });
    }
    return { ...p, background: template.background, ink: template.ink, accent: template.accent, layers };
  });
}
