import type { Asset } from './types';
const scenes = [
  ['clean', 'Clean · luce di studio', '#e5e9ed', 'studio'],
  ['royal-marble', 'Royal · marmo e oro', '#252c29', 'royal'],
  ['royal-stone', 'Royal · pietra chiara', '#e3d9c8', 'royal'],
  ['editorial-paper', 'Editorial · carta naturale', '#eee8da', 'editorial'],
  ['neon', 'Neon · luci e prospettiva', '#191b36', 'neon'],
  ['soft', 'Soft · luce lilla', '#e4d9ec', 'soft'],
  ['bold', 'Commercial · geometrie solari', '#eeb572', 'commercial'],
  ['sand', 'Minimal · sabbia', '#e4dfd3', 'minimal'],
] as const;
export function sceneAssets(brandId: string): Asset[] {
  return scenes.map(([id, name, color, tag]) => ({ id: `studio-scene-${id}`, brandId, name, color, src: `/images/marketing/studio-bg-${id}.webp`, kind: 'background', description: 'Fondale modulare. Usa il prodotto come livello separato.', price: '', scope: 'global', rights: 'owned', license: 'Scena procedurale originale RE: Flaxel. Utilizzabile nelle composizioni commerciali dei clienti.', tags: ['scena', tag] }));
}
