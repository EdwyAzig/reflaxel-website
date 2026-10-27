// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { formats, type Asset, type Brand, type CardStyle, type DesignIssue, type Format, type Layer, type Layout, type Project, type Style } from './types';

export const styles: { id: Style; label: string; note: string; background: string; ink: string; accent: string }[] = [
  { id: 'editorial', label: tr("Editorial"), note: tr("Spazio alle tue idee."), background: '#f1eee7', ink: '#2b3230', accent: '#b8c4ad' },
  { id: 'soft', label: tr("Soft studio"), note: tr("Piccoli, bei rituali."), background: '#f3e6ef', ink: '#44334c', accent: '#c6b6e0' },
  { id: 'royal', label: tr("Royal"), note: tr("Una presenza preziosa."), background: '#202823', ink: '#fbf2dc', accent: '#dcc28b' },
  { id: 'neon', label: tr("Neon"), note: tr("Accendi il tuo messaggio."), background: '#191b32', ink: '#f5f2ff', accent: '#c6f48c' },
  { id: 'bold', label: tr("Bold"), note: tr("Fatti sentire."), background: '#f3aa85', ink: '#302321', accent: '#ffe9a0' },
  { id: 'minimal', label: tr("Minimal"), note: tr("Solo quello che conta."), background: '#faf9f5', ink: '#292d32', accent: '#c2bedc' },
];
export const layouts: { id: Layout; label: string }[] = [{ id: 'split', label: tr("Split") }, { id: 'cover', label: tr("Full photo") }, { id: 'framed', label: tr("Editorial frame") }, { id: 'floating', label: tr("Floating") }];
export const cards: { id: CardStyle; label: string }[] = [{ id: 'rounded', label: tr("Morbida") }, { id: 'solid', label: tr("Solida") }, { id: 'glass', label: tr("Velo") }, { id: 'neon', label: tr("Glow") }];
export const uid = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const fontFor = (style: Style, brand: Brand) => style === 'editorial' || style === 'royal' ? 'Georgia' as const : brand.font;

/** One editable scene graph for the gallery, customizer, saved templates and export. */
export function compose(project: Project, brand: Brand): Layer[] {
  const { width: w, height: h } = formats[project.format];
  const u = w / 1080, margin = 76 * u;
  const wide = w > h, story = project.format === 'story';
  const layer = (role: string, type: Layer['type'], x: number, y: number, width: number, height: number, extra: Partial<Layer> = {}): Layer => ({
    id: role, role, name: role, type, x, y, width, height, rotation: 0, opacity: 1, hidden: false, locked: false, fill: project.ink, ...extra,
  });
  const text = (role: string, name: string, content: string, x: number, y: number, width: number, height: number, size: number, extra: Partial<Layer> = {}) =>
    layer(role, 'text', x, y, width, height, { name, text: content, fontSize: size * u, fontWeight: 400, fontFamily: brand.font, ...extra });
  let image = { x: margin, y: h * .19, width: w - margin * 2, height: h * .47 };
  let copy = { x: margin, y: h * .70, width: w - margin * 2, height: h * .16 };
  if (project.layout === 'split') {
    image = wide ? { x: w * .51, y: margin, width: w * .45, height: h - margin * 2 } : { x: w * .37, y: h * .17, width: w * .56, height: h * .57 };
    copy = wide ? { x: margin, y: h * .29, width: w * .39, height: h * .38 } : { x: margin, y: h * .60, width: w * .78, height: h * .21 };
  }
  if (project.layout === 'cover') {
    image = { x: 0, y: 0, width: w, height: h };
    copy = { x: margin * 1.35, y: h * .62, width: w - margin * 2.7, height: h * .19 };
  }
  if (project.layout === 'floating') {
    image = { x: w * .29, y: h * .18, width: w * .63, height: h * .48 };
    copy = { x: margin, y: h * .66, width: w * .78, height: h * .19 };
  }
  const titleSize = (project.title.length > 42 ? 65 : project.title.length > 25 ? 79 : 98) * (wide ? .78 : 1) * (story ? 1.07 : 1);
  const result: Layer[] = [
    layer('halo', 'ellipse', w * .28, h * .12, w * .69, w * .69, { name: tr("Luce di scena"), fill: project.accent, opacity: .26, locked: true }),
  ];
  if (project.layout === 'floating') result.push(layer('pedestal', 'rect', w * .23, h * .57, w * .71, h * .09, { name: tr("Pedana"), fill: project.accent, radius: 12 * u, opacity: .65 }));
  result.push(layer('image', 'image', image.x, image.y, image.width, image.height, { name: tr("Fotografia"), src: project.image, radius: project.card === 'rounded' ? 110 * u : 5 * u, fit: 'cover', brightness: 1, contrast: 1, saturation: 1, shadow: project.card === 'neon' || project.layout === 'floating' }));
  if (project.layout === 'cover') result.push(layer('veil', 'rect', margin * .75, h * .55, w - margin * 1.5, h * .40, { name: tr("Card di leggibilità"), fill: project.background, radius: project.card === 'rounded' ? 46 * u : 0, opacity: project.card === 'glass' ? .92 : .98 }));
  result.push(text('brand', tr("Nome azienda"), brand.name.toUpperCase(), margin, h * .065, w * .72, 45 * u, 26, { fontWeight: 700, fill: project.layout === 'cover' ? '#ffffff' : project.ink }));
  if (brand.logo) result.push(layer('logo', 'image', w - margin - 100 * u, h * .046, 100 * u, 70 * u, { name: tr("Logo"), src: brand.logo, fit: 'contain' }));
  if (project.layout !== 'cover') result.push(text('eyebrow', tr("Sopratitolo"), project.style === 'royal' ? tr("THE ART OF EVERYDAY.") : tr("PICCOLE COSE. FATTE BENE."), margin, h * .14, w * .78, 34 * u, 19, { fontWeight: 700 }));
  result.push(text('title', tr("Titolo"), project.title, copy.x, copy.y, copy.width, copy.height, titleSize, { fontFamily: fontFor(project.style, brand), fontWeight: project.style === 'bold' || project.style === 'neon' ? 800 : 400 }));
  const descY = Math.min(h * .87, copy.y + copy.height + 8 * u);
  result.push(text('description', tr("Descrizione"), project.description, copy.x, descY, copy.width, h * .065, wide ? 21 : 25));
  if (project.price) result.push(text('price', tr("Prezzo"), project.price, w * .50, h * .49, w * .39, 76 * u, 48, { fontWeight: 700, fill: project.layout === 'cover' ? '#ffffff' : project.ink }));
  result.push(text('cta', tr("Invito all’azione"), project.cta + ' ↗', margin, h * .94, w - margin * 2, 42 * u, 23, { fontWeight: 700 }));
  // Templates start with text that fits. Manual edits remain free and Guardian checks them.
  return result.map(l => {
    if (l.type !== 'text' || !l.text) return l;
    let size = l.fontSize ?? 28;
    while (size > 18 && wrapText(l.text, l.width, size, l.fontFamily === 'Georgia').length * size * 1.12 > l.height) size--;
    return { ...l, fontSize: size };
  });
}

export function createProject(brand: Brand, style: Style, layout: Layout, format: Format, asset?: Asset, card: CardStyle = 'rounded'): Project {
  const palette = styles.find(s => s.id === style)!;
  const project: Project = {
    id: uid(), brandId: brand.id, name: asset?.name ?? tr("La tua prossima idea"), format, style, layout, card,
    background: palette.background, ink: palette.ink, accent: palette.accent,
    title: asset?.name ?? tr("Le idee belle si fanno sentire."), description: asset?.description || brand.description,
    cta: brand.cta, price: asset?.price ?? '', image: asset?.src ?? '/images/marketing/marketing-atelier.webp',
    layers: [], updatedAt: now(), favorite: false, template: false, caption: '', scheduledFor: '', status: 'draft',
  };
  project.layers = compose(project, brand);
  return project;
}

export function wrapText(text: string, width: number, fontSize: number, serif = false): string[] {
  // Conservative glyph budget; keeps long words and explicit line breaks within the editable box.
  const limit = Math.max(2, Math.floor(width / (fontSize * (serif ? .55 : .57))));
  return text.split('\n').flatMap(paragraph => {
    const words = paragraph.split(/\s+/).filter(Boolean), lines: string[] = [];
    let current = '';
    for (let word of words) {
      if (current && (current + ' ' + word).length > limit) { lines.push(current); current = ''; }
      while (word.length > limit) { if (current) { lines.push(current); current = ''; } lines.push(word.slice(0, limit)); word = word.slice(limit); }
      current = current ? current + ' ' + word : word;
    }
    lines.push(current);
    return lines;
  });
}

function rgb(hex: string) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255); }
function luminance(hex: string) { const [r, g, b] = rgb(hex).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }
export function contrast(a: string, b: string) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
export function readableInk(background: string) { return contrast('#24262b', background) > contrast('#ffffff', background) ? '#24262b' : '#ffffff'; }
export function guardian(project: Project): DesignIssue[] {
  const issues: DesignIssue[] = [], { width, height } = formats[project.format];
  for (const l of project.layers.filter(l => !l.hidden)) {
    if (l.role === 'halo') continue;
    if (l.x < 0 || l.y < 0 || l.x + l.width > width + 1 || l.y + l.height > height + 1) issues.push({ id: l.id + '-bounds', level: 'warning', title: (tr("") + (l.name) + tr(": fuori dall’area")), detail: tr("Parte dell’elemento verrà tagliata in esportazione."), layerId: l.id, fix: 'bounds' });
    if (l.type === 'text' && l.text) {
      const lines = wrapText(l.text, l.width, l.fontSize ?? 28, l.fontFamily === 'Georgia');
      if (lines.length * (l.fontSize ?? 28) * 1.12 > l.height) issues.push({ id: l.id + '-type', level: 'warning', title: (tr("") + (l.name) + tr(": testo troppo lungo")), detail: tr("Riduci il carattere o allarga la casella per mostrare tutto il testo."), layerId: l.id, fix: 'type' });
      if ((l.fontSize ?? 28) < 22 * width / 1080) issues.push({ id: l.id + '-small', level: 'tip', title: (tr("") + (l.name) + tr(": leggibilità")), detail: tr("Un carattere più grande sarà più leggibile su uno smartphone."), layerId: l.id });
      const under = project.layers.slice(0, project.layers.indexOf(l)).filter(a => !a.hidden && a.type === 'rect' && a.opacity >= .9 && a.x <= l.x && a.y <= l.y && a.x + a.width >= l.x + l.width && a.y + a.height >= l.y + l.height).at(-1);
      const onPhoto = project.layers.slice(0, project.layers.indexOf(l)).some(image => image.type === 'image' && !image.hidden && image.opacity > 0 && l.x < image.x + image.width && l.x + l.width > image.x && l.y < image.y + image.height && l.y + l.height > image.y && (!under || project.layers.indexOf(image) > project.layers.indexOf(under)));
      if (onPhoto) issues.push({ id: l.id + '-photo', level: 'tip', title: (tr("") + (l.name) + tr(": testo sulla foto")), detail: tr("Il contrasto varia con la fotografia. Controlla visivamente o aggiungi una card opaca."), layerId: l.id });
      else {
        const bg = under?.fill ?? project.background;
        const threshold = (l.fontSize ?? 28) >= 48 ? 3 : 4.5;
        if (contrast(l.fill, bg) < threshold) issues.push({ id: l.id + '-contrast', level: 'warning', title: (tr("") + (l.name) + tr(": poco contrasto")), detail: (tr("Rapporto ") + (contrast(l.fill, bg).toFixed(1)) + tr(":1. Obiettivo ") + (threshold) + tr(":1 sul fondo uniforme.")), layerId: l.id, fix: 'contrast' });
      }
      const safe = project.format === 'story' ? height * .12 : height * .035;
      if (l.y < safe || l.y + l.height > height - safe) issues.push({ id: l.id + '-safe', level: 'tip', title: (tr("") + (l.name) + tr(": margine social")), detail: tr("Avvicina il testo al centro: l’interfaccia social può coprire i bordi."), layerId: l.id });
    }
  }
  return issues;
}
export function fixIssue(project: Project, issue: DesignIssue): Project {
  const { width, height } = formats[project.format];
  return { ...project, layers: project.layers.map(l => {
    if (l.id !== issue.layerId) return l;
    if (issue.fix === 'contrast') {
      const bg = project.layers.filter(a => !a.hidden && a.type === 'rect' && a.opacity >= .9 && a.x <= l.x && a.y <= l.y && a.x + a.width >= l.x + l.width && a.y + a.height >= l.y + l.height).at(-1)?.fill ?? project.background;
      return { ...l, fill: readableInk(bg) };
    }
    if (issue.fix === 'bounds') return { ...l, width: Math.min(l.width, width), height: Math.min(l.height, height), x: Math.max(0, Math.min(l.x, width - Math.min(l.width, width))), y: Math.max(0, Math.min(l.y, height - Math.min(l.height, height))) };
    if (issue.fix === 'type') { let size = l.fontSize ?? 28; while (size > 12 && wrapText(l.text ?? '', l.width, size, l.fontFamily === 'Georgia').length * size * 1.12 > l.height) size -= 1; return { ...l, fontSize: size }; }
    return l;
  }) };
}
export function colourMatches(hex: string) {
  const [r, g, b] = rgb(hex), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let hue = d === 0 ? 0 : max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  hue = (hue + 360) % 360;
  const hsl = (h: number, s: number, l: number) => {
    const a = s * Math.min(l, 1 - l);
    const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  };
  return [{ label: tr("Complementare"), color: hsl((hue + 180) % 360, .35, .9) }, { label: tr("Monocromatico"), color: hsl(hue, .2, .92) }, { label: tr("Analogo"), color: hsl((hue + 35) % 360, .35, .88) }, { label: tr("Contrasto scuro"), color: hsl(hue, .22, .13) }];
}
