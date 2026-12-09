import type { Asset, Brand, Project, Purpose, ReviewRecord } from './types';
import { contrast, guardian, now, uid } from './engine';

export const purposes: { id: Purpose; label: string; hint: string }[] = [
  { id: 'product', label: 'Prodotto', hint: 'Un protagonista, un messaggio.' },
  { id: 'offer', label: 'Offerta', hint: 'Prezzo e vantaggio in evidenza.' },
  { id: 'launch', label: 'Novità', hint: 'Presenta il prossimo arrivo.' },
  { id: 'testimonial', label: 'Testimonianza', hint: 'Le parole dei tuoi clienti.' },
];
/** Stable representation of what the client actually reviews; flags and scheduling are not creative edits. */
export function creativeFingerprint(p: Project): string {
  const fields:unknown[]=[p.brandId,p.format,p.background,p.ink,p.accent,p.layers,p.caption];if(p.structureId||p.creativeEvidence||p.offerValidity||p.testimonialConsent)fields.push([p.structureId,p.creativeEvidence,p.offerValidity,p.testimonialConsent]);const source=JSON.stringify(fields);
  // Compact local revision marker, never used as an authorization token.
  return [2166136261, 2246822507, 3266489909, 668265263].map(seed => {
    let hash = seed; for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16).padStart(8, '0');
  }).join('');
}
export function brandFingerprint(b: Brand): string { return JSON.stringify([b.name, b.industry, b.accent, b.background, b.ink, b.font, b.logo, b.description, b.cta, b.hashtags, b.guidelines, b.preferredStyle, b.industryPack, b.personality, b.audience, b.fonts?.map(f=>[f.id,f.family,f.rights,f.license])]); }
export function currentReview(p: Project): ReviewRecord | undefined {
  return p.reviews?.filter(r => r.fingerprint === creativeFingerprint(p)).at(-1);
}
export function recordReview(p: Project, author: string, note: string, decision: ReviewRecord['decision']): Project {
  if (!author.trim() || note.trim().length < 5) throw new Error('Indica il revisore e un riscontro di almeno 5 caratteri.');
  return { ...p, status: decision === 'approved' ? 'ready' : 'draft', updatedAt: now(), reviews: [...(p.reviews ?? []), { id: uid(), at: now(), author: author.trim(), note: note.trim(), decision, fingerprint: creativeFingerprint(p) }].slice(-100) };
}
export function reviseProject(previous: Project, next: Project): Project {
  const changed = creativeFingerprint(previous) !== creativeFingerprint(next);
  return { ...next, status: changed && (previous.status === 'ready' || previous.status === 'review') ? 'draft' : next.status, updatedAt: new Date(Math.max(Date.now(), Date.parse(previous.updatedAt) + 1)).toISOString() };
}
export function usedAssets(p: Project, assets: Asset[]) {
  const sources = new Set([p.image, ...p.layers.filter(l => !l.hidden).map(l => l.src)]);
  return assets.filter(a => sources.has(a.src));
}
export function deliveryChecks(p: Project, assets: Asset[], brand: Brand) {
  const checks = guardian(p).filter(i => i.level === 'warning').map(i => i.title);
  if (!p.caption.trim()) checks.push('Aggiungi la caption al progetto.');
  if (p.status !== 'ready') checks.push('Porta il progetto nello stato Pronto dopo la revisione.');
  if (currentReview(p)?.decision !== 'approved') checks.push('Registra il riscontro sulla versione attuale.');
  for (const a of usedAssets(p, assets)) if (!['owned', 'licensed'].includes(a.rights ?? 'unknown') || a.rights === 'licensed' && !a.license?.trim()) checks.push(`Diritti da verificare: ${a.name}.`);
  const known = new Set(assets.map(a => a.src));
  if (p.layers.some(l => !l.hidden && l.type === 'image' && l.src && l.src !== brand.logo && !known.has(l.src))) checks.push('Un’immagine non è censita nella libreria: aggiungila con i diritti d’uso.');
  for(const family of new Set(p.layers.filter(l=>!l.hidden).map(l=>l.fontFamily)))if(family?.startsWith('brand-font-')){const font=brand.fonts?.find(f=>f.family===family);if(!font||!font.license.trim())checks.push('Verifica il font aziendale e la sua licenza.');}
  return checks;
}
export function rankBackgrounds(color: string, assets: Asset[]) {
  return assets.filter(a => a.kind === 'background' && a.color).map(a => ({ asset: a, contrast: contrast(color, a.color!) })).filter(a => a.contrast >= 1.8).sort((a, b) => b.contrast - a.contrast).slice(0, 6);
}
export function applyPurpose(p: Project, purpose: Purpose): Project {
  const next = { ...p, purpose, layers: p.layers.map(l => ({ ...l })) };
  const eyebrow = next.layers.find(l => l.role === 'eyebrow');
  if (eyebrow) eyebrow.text = purpose === 'offer' ? 'UN VANTAGGIO DA COGLIERE' : purpose === 'launch' ? 'APPENA ARRIVATO' : purpose === 'testimonial' ? 'LA PAROLA A CHI CI SCEGLIE' : eyebrow.text;
  if (purpose === 'offer') {
    const price = next.layers.find(l => l.role === 'price');
    if (price) { price.fontSize = Math.min(72, (price.fontSize ?? 40) * 1.3); price.fill = p.accent; }
  }
  if (purpose === 'testimonial') {
    const title = next.layers.find(l => l.role === 'title');
    if (title) { title.text = `“${p.title}”`; title.fontFamily = 'Georgia'; }
  }
  return next;
}
