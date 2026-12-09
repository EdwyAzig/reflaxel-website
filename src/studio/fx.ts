import { formats, type Brand, type Layer, type ProductFX, type Project } from './types';
import { compose, styles } from './engine';
export const fxPresets = [
  { id: 'clean', label: 'Clean Studio', detail: 'Fondale neutro, ombra morbida.', style: 'minimal' },
  { id: 'royal', label: 'Royal', detail: 'Pedana, luce dorata e fondo profondo.', style: 'royal' },
  { id: 'editorial', label: 'Editorial', detail: 'Geometrie e tipografia in equilibrio.', style: 'editorial' },
  { id: 'neon', label: 'Neon', detail: 'Glow colorato e riflesso sul fondale.', style: 'neon' },
] as const;
export function applyFX(p: Project, fx: ProductFX, brand: Brand, reset = false): Project {
  const preset = fxPresets.find(v => v.id === fx.preset)!;
  const palette = styles.find(s => s.id === preset.style)!;
  let next: Project = reset ? { ...p, fx, style: preset.style, layout: 'floating', background: palette.background, ink: palette.ink, accent: palette.accent } : { ...p, fx };
  const { width: w, height: h } = formats[next.format];
  let layers = (reset ? compose(next, brand) : next.layers).filter(l => !['fx-reflection', 'fx-shadow', 'fx-pedestal'].includes(l.role)).map(l => ({ ...l }));
  if (reset) {
    const scene = fx.preset === 'royal' ? 'royal-marble' : fx.preset === 'editorial' ? 'editorial-paper' : fx.preset;
    layers.unshift({ id: 'backdrop', role: 'backdrop', name: 'Fondale di scena', type: 'image', src: `/images/marketing/studio-bg-${scene}.webp`, x: 0, y: 0, width: w, height: h, rotation: 0, opacity: 1, hidden: false, locked: false, fill: next.background, fit: 'cover' });
  }
  const product = layers.find(l => l.role === 'image');
  if (!product) return next;
  if (reset) { product.x = w * .29; product.y = h * .17; product.width = w * .63; product.height = h * .38; }
  product.fit = 'contain'; product.radius = 0; product.shadow = true;
  product.shadowBlur = fx.preset === 'neon' ? 36 : 18; product.shadowOpacity = fx.shadow;
  product.shadowColor = fx.preset === 'neon' ? next.accent : '#171820';
  layers = layers.filter(l => l.role !== 'pedestal');
  const halo = layers.find(l => l.role === 'halo'); if (halo) halo.opacity = fx.light;
  const base = (role: string, extra: Partial<Layer>): Layer => ({ id: role, role, name: role, type: 'ellipse', x: product.x, y: product.y + product.height - 20, width: product.width, height: 50, rotation: 0, opacity: fx.shadow * .5, hidden: false, locked: false, fill: '#171820', ...extra });
  const additions: Layer[] = [base('fx-shadow', { name: 'Ombra di appoggio', x: product.x + product.width * .1, width: product.width * .8, height: 30 })];
  if (fx.pedestal) additions.push(base('fx-pedestal', { name: 'Pedana modulare', type: 'rect', x: w * .23, y: product.y + product.height - 12, width: w * .71, height: h * .065, radius: 18, fill: next.accent, opacity: .72 }));
  if (fx.reflection) additions.push({ ...product, id: 'fx-reflection', role: 'fx-reflection', name: 'Riflesso prodotto', y: product.y + product.height, height: product.height * .24, flipY: true, opacity: .18, shadow: false, locked: false });
  const index = layers.findIndex(l => l.role === 'image'); layers.splice(index, 0, ...additions);
  next = { ...next, layers }; return next;
}
