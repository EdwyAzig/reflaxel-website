import { formats, type Brand, type Layer, type Project } from './types';
import { uid } from './engine';
import { layerBounds } from './geometry';
export { layerBounds } from './geometry';

export function selectedIds(project: Project, ids: string[]) { const groups = new Set(project.layers.filter(l => ids.includes(l.id) && l.groupId).map(l => l.groupId)); return project.layers.filter(l => ids.includes(l.id) || l.groupId && groups.has(l.groupId)).map(l => l.id); }
function movable(p:Project,ids:string[]){const lockedGroups=new Set(p.layers.filter(l=>l.locked&&l.groupId).map(l=>l.groupId));return new Set(selectedIds(p,ids).filter(id=>{const l=p.layers.find(v=>v.id===id)!;return!l.locked&&!lockedGroups.has(l.groupId);}));}
export function nudge(project: Project, ids: string[], dx: number, dy: number): Project { const selected=movable(project,ids); return { ...project, layers: project.layers.map(l => selected.has(l.id) ? { ...l, x: l.x + dx, y: l.y + dy } : l) }; }
export function groupLayers(project: Project, ids: string[], ungroup = false): Project { const selected=movable(project,ids),groupId=ungroup?undefined:uid();if(!ungroup&&selected.size<2)return project;const layers=project.layers.map(l=>selected.has(l.id)?{...l,groupId}:l);if(ungroup)return{...project,layers};const last=layers.reduce((last,l,i)=>selected.has(l.id)?i:last,-1);return{...project,layers:[...layers.filter((l,i)=>i<last&&!selected.has(l.id)),...layers.filter(l=>selected.has(l.id)),...layers.slice(last+1)]}; }
function units(p:Project){const used=new Set<string>();return p.layers.flatMap(l=>{const key=l.groupId??l.id;if(used.has(key))return[];used.add(key);return[l.groupId?p.layers.filter(v=>v.groupId===l.groupId):[l]];});}
export function moveLayersTo(p:Project,ids:string[],target?:string,above=true):Project{const wanted=movable(p,ids),blocks=units(p),moving=blocks.filter(b=>b.some(l=>wanted.has(l.id))),rest=blocks.filter(b=>!b.some(l=>wanted.has(l.id)));if(!moving.length||target&&moving.some(b=>b.some(l=>l.id===target)))return p;let index=target?rest.findIndex(b=>b.some(l=>l.id===target))+(above?1:0):above?rest.length:0;if(index<0)return p;rest.splice(index,0,...moving);return{...p,layers:rest.flat()};}
export function reorderLayers(p:Project,ids:string[],delta:number):Project{const selection=new Set(selectedIds(p,ids)),blocks=units(p),chosen=(block:Layer[])=>block.some(l=>selection.has(l.id));if(delta>0){for(let i=blocks.length-2;i>=0;i--)if(chosen(blocks[i])&&!chosen(blocks[i+1]))[blocks[i],blocks[i+1]]=[blocks[i+1],blocks[i]];}else for(let i=1;i<blocks.length;i++)if(chosen(blocks[i])&&!chosen(blocks[i-1]))[blocks[i],blocks[i-1]]=[blocks[i-1],blocks[i]];return{...p,layers:blocks.flat()};}
export function alignLayers(p: Project, ids: string[], mode: 'left'|'center'|'right'|'top'|'middle'|'bottom'|'horizontal'|'vertical', artboard = false): Project {
  const set=movable(p,ids),entries=units(p).filter(layers=>layers.some(l=>set.has(l.id))&&!layers.every(l=>l.hidden)).map(layers=>{const all=layers.map(layerBounds),x=Math.min(...all.map(b=>b.x)),y=Math.min(...all.map(b=>b.y)),right=Math.max(...all.map(b=>b.right)),bottom=Math.max(...all.map(b=>b.bottom));return{layers,b:{x,y,right,bottom,width:right-x,height:bottom-y,cx:(x+right)/2,cy:(y+bottom)/2}};});if(!entries.length)return p;const size=formats[p.format];
  const bounds = artboard || entries.length === 1 ? { x: 0, y: 0, right: size.width, bottom: size.height } : { x: Math.min(...entries.map(v => v.b.x)), y: Math.min(...entries.map(v => v.b.y)), right: Math.max(...entries.map(v => v.b.right)), bottom: Math.max(...entries.map(v => v.b.bottom)) };
  const changes = new Map<string, Partial<Layer>>();
  if (mode === 'horizontal' || mode === 'vertical') {
    if (entries.length < 3) return p; const horizontal = mode === 'horizontal'; entries.sort((a,b) => horizontal ? a.b.x - b.b.x : a.b.y - b.b.y);
    const first = entries[0].b, last = entries.at(-1)!.b, total = entries.reduce((sum,e) => sum + (horizontal ? e.b.width : e.b.height), 0), gap = ((horizontal ? last.right - first.x : last.bottom - first.y) - total) / (entries.length - 1);
    let cursor = horizontal ? first.x : first.y; for (const {layers,b} of entries) {for(const l of layers)changes.set(l.id, horizontal ? { x: l.x + cursor - b.x } : { y: l.y + cursor - b.y }); cursor += (horizontal ? b.width : b.height) + gap; }
  } else for (const {layers,b} of entries)for(const l of layers) changes.set(l.id, ['left','center','right'].includes(mode) ? { x: l.x + (mode === 'left' ? bounds.x - b.x : mode === 'right' ? bounds.right - b.right : (bounds.x + bounds.right)/2 - b.cx) } : { y: l.y + (mode === 'top' ? bounds.y - b.y : mode === 'bottom' ? bounds.bottom - b.bottom : (bounds.y + bounds.bottom)/2 - b.cy) });
  return { ...p, layers: p.layers.map(l => changes.has(l.id) ? { ...l, ...changes.get(l.id) } : l) };
}
export function duplicateLayers(p: Project, ids: string[], offset = 20): { project: Project; ids: string[] } {
  const selected = new Set(selectedIds(p, ids)), groups = new Map<string,string>();
  const copies = p.layers.filter(l => selected.has(l.id)).map(l => { if (l.groupId && !groups.has(l.groupId)) groups.set(l.groupId, uid()); return { ...l, id: uid(), role: 'custom', name: l.name + ' · copia', x: l.x + offset, y: l.y + offset, groupId: l.groupId ? groups.get(l.groupId) : undefined, locked: false }; });
  return { project: { ...p, layers: [...p.layers, ...copies].slice(0,100) }, ids: copies.map(l => l.id) };
}
export function syncContent(p: Project, layers: Layer[]): Project {
  const next = { ...p, layers }; for (const l of layers) { if (l.role === 'title') next.title = l.text ?? ''; if (l.role === 'description') next.description = l.text ?? ''; if (l.role === 'price') next.price = l.text ?? ''; if (l.role === 'cta') next.cta = (l.text ?? '').replace(/ ↗$/, ''); if (l.role === 'image') next.image = l.src ?? ''; } return next;
}
export function newLayer(type: Layer['type'], p: Project, b: Brand, src = ''): Layer {
  const {width,height} = formats[p.format]; return { id: uid(), role: 'custom', name: type === 'text' ? 'Nuovo testo' : type === 'image' ? 'Immagine' : type==='triangle'?'Triangolo':type==='star'?'Stella':type==='line'?'Linea':'Forma', type, x: width*.12, y: height*.25, width: type === 'text' ? width*.7 : width*.4, height: type==='line'?5:type === 'text' ? 140 : height*.3, rotation: 0, opacity: 1, hidden: false, locked: false, fill: type === 'text' ? p.ink : p.accent, fontSize: 64, fontFamily: b.font, fontWeight: 500, text: type === 'text' ? 'Scrivi il tuo messaggio' : undefined, src: type === 'image' ? src : undefined, fit: 'contain', radius: type==='line'?0:20 };
}
export const textPresets = [
  { id: 'commercial', name: 'Bold Commercial', fontFamily: 'Bebas Neue', fontSize: 110, fontWeight: 400, charSpacing: 30, lineHeight: .98 },
  { id: 'luxury', name: 'Luxury Editorial', fontFamily: 'Cormorant Garamond', fontSize: 96, fontWeight: 500, charSpacing: 0, lineHeight: 1.08, fontStyle: 'italic' },
  { id: 'neon', name: 'Neon / Futuristic', fontFamily: 'Space Grotesk', fontSize: 84, fontWeight: 700, charSpacing: 20, lineHeight: 1.05, shadow: true, shadowBlur: 22, shadowOpacity: .8 },
  { id: 'minimal', name: 'Minimal / Elegant', fontFamily: 'DM Sans', fontSize: 62, fontWeight: 400, charSpacing: 10, lineHeight: 1.25 },
  { id: 'editorial', name: 'Magazine Display', fontFamily: 'Playfair Display', fontSize: 92, fontWeight: 700, charSpacing: -20, lineHeight: 1.05 },
] satisfies (Partial<Layer> & {id:string;name:string})[];
export function applyTextPreset(p: Project, ids: string[], presetId: string): Project { const preset = textPresets.find(v => v.id === presetId); if (!preset) return p; const {id, name,...style} = preset; return { ...p, layers: p.layers.map(l => ids.includes(l.id) && l.type === 'text' && !l.locked ? { ...l, fill:presetId==='neon'?p.accent:p.ink, fontStyle: 'normal', shadow: false, strokeWidth: 0, ...style, shadowColor: p.accent } : l) }; }
export function applySystemStyle(p: Project, values: Partial<NonNullable<Project['systemStyle']>>): Project {
  const style = { spacing: 16, radius: 24, card: p.card, shadow: .32, ...p.systemStyle, ...values };
  const layers = p.layers.map(l => {
    if (l.locked) return l;
    const card = l.type === 'rect' && /card|veil|panel|badge|cta|pedestal/.test(l.role);
    const delta=style.spacing-(p.systemStyle?.spacing??16),slot=/^industry-card-text-\d+$/.test(l.role)&&p.layers.some(c=>c.role===l.role.replace('-text',''));
    return { ...l, ...(slot?{x:l.x+delta,y:l.y+delta,width:Math.max(10,l.width-2*delta),height:Math.max(10,l.height-2*delta)}:{}), ...(card ? { radius: style.card === 'solid' ? 0 : style.radius, opacity: style.card === 'glass' ? .84 : 1, shadow: style.card === 'neon', shadowOpacity: style.shadow, shadowColor: p.accent, shadowBlur: 18 } : {}), ...(l.shadow ? { shadowOpacity: style.shadow } : {}) };
  });
  return { ...p, card: style.card, systemStyle: style, layers };
}

export function resizeProject(p:Project,format:Project['format']):Project{
 const before=formats[p.format],after=formats[format],scale=Math.min(after.width/before.width,after.height/before.height),dx=(after.width-before.width*scale)/2,dy=(after.height-before.height*scale)/2;
 return {...p,format,layers:p.layers.map(l=>l.role==='backdrop'?{...l,x:0,y:0,width:after.width,height:after.height}:{...l,x:l.x*scale+dx,y:l.y*scale+dy,width:l.width*scale,height:l.height*scale,...(l.fontSize!==undefined?{fontSize:l.fontSize*scale}:{}),...(l.radius!==undefined?{radius:l.radius*scale}:{}),...(l.strokeWidth!==undefined?{strokeWidth:l.strokeWidth*scale}:{}),...(l.shadowBlur!==undefined?{shadowBlur:l.shadowBlur*scale}:{})})};
}
export function starPoints(width:number,height:number){const points=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?.43:1;return{x:width/2+Math.cos(a)*width/2*r,y:height/2+Math.sin(a)*height/2*r};});const minX=Math.min(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxX=Math.max(...points.map(p=>p.x)),maxY=Math.max(...points.map(p=>p.y));return points.map(p=>({x:(p.x-minX)/(maxX-minX)*width,y:(p.y-minY)/(maxY-minY)*height}));}
export function sessionChange(before:Project,after:Project):string{
 if(before.format!==after.format)return 'Cambio formato';if(before.layers.length<after.layers.length)return 'Aggiunta elementi';if(before.layers.length>after.layers.length)return 'Eliminazione elementi';if(before.layers.some((l,i)=>l.text!==after.layers[i]?.text))return 'Modifica testo';if(before.layers.some((l,i)=>l.crop!==after.layers[i]?.crop))return 'Ritaglio immagine';if(before.layers.some((l,i)=>l.x!==after.layers[i]?.x||l.y!==after.layers[i]?.y||l.rotation!==after.layers[i]?.rotation))return 'Posizionamento';return 'Modifica progetto';
}
