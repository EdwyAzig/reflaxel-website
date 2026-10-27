// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
export type CreativeScene='cafe'|'beauty'|'studio';
export type CreativePalette='fragola'|'lilla'|'pistacchio';
export type CreativeStyle='soft'|'pop'|'editoriale';
export type CreativeFormat='post'|'story'|'ad';
export type CreativeAction='scopri'|'prenota'|'scrivici';
export interface CreativeBrief {
  scene:CreativeScene; palette:CreativePalette; style:CreativeStyle;
  format:CreativeFormat; action:CreativeAction; brand:string; title:string; customImage?:boolean;
}
export const creativeScenes=[
  {id:'cafe',label:tr("Café & food"),brand:tr("La tua pausa"),title:tr("La parte bella della giornata."),image:'/images/marketing/campaign-cafe.webp',alt:tr("Matcha alla fragola su un tavolino rosa, concept creativo")},
  {id:'beauty',label:tr("Beauty & cura"),brand:tr("Piccoli rituali"),title:tr("Un momento tutto per te."),image:'/images/marketing/campaign-beauty.webp',alt:tr("Prodotti beauty lilla e corallo, concept creativo")},
  {id:'studio',label:tr("Studio & servizi"),brand:tr("Il tuo studio"),title:tr("Le idee belle si fanno sentire."),image:'/images/marketing/marketing-atelier.webp',alt:tr("Megafono lilla con nastro corallo in un set da studio")},
] as const;
export const creativePalettes=[
  {id:'fragola',label:tr("Fragola"),color:'#efb7c3',ink:'#78233d',paper:'#fff0ed'},
  {id:'lilla',label:tr("Lilla"),color:'#c3b1e2',ink:'#44315e',paper:'#f1ecfa'},
  {id:'pistacchio',label:tr("Pistacchio"),color:'#d3dfaa',ink:'#374c32',paper:'#f1f5e6'},
] as const;
export const creativeStyles=[{id:'soft',label:tr("Morbido")},{id:'pop',label:tr("Pop")},{id:'editoriale',label:tr("Editoriale")}] as const;
export const creativeFormats=[{id:'post',label:tr("Post"),ratio:'4:5'},{id:'story',label:tr("Storia"),ratio:'9:16'},{id:'ad',label:tr("Annuncio"),ratio:'16:9'}] as const;
export const creativeActions=[{id:'scopri',label:tr("Scopri di più")},{id:'prenota',label:tr("Prenota il tuo momento")},{id:'scrivici',label:tr("Scrivici")}] as const;
export const defaultCreativeBrief:CreativeBrief={scene:'cafe',palette:'fragola',style:'soft',format:'post',action:'scopri',brand:tr("La tua pausa"),title:tr("La parte bella della giornata.")};
export function parseCreativeBrief(params:URLSearchParams):CreativeBrief|undefined {
  if(!params.has('creative_scene'))return;
  const scene=creativeScenes.find(item=>item.id===params.get('creative_scene'));
  if(!scene)return;
  return {
    scene:scene.id,
    palette:creativePalettes.find(item=>item.id===params.get('creative_palette'))?.id??'fragola',
    style:creativeStyles.find(item=>item.id===params.get('creative_style'))?.id??'soft',
    format:creativeFormats.find(item=>item.id===params.get('creative_format'))?.id??'post',
    action:creativeActions.find(item=>item.id===params.get('creative_action'))?.id??'scopri',
    brand:(params.get('creative_brand')??scene.brand).replace(/[\r\n]/g,' ').trim().slice(0,28)||scene.brand,
    title:(params.get('creative_title')??scene.title).replace(/[\r\n]/g,' ').trim().slice(0,60)||scene.title,
    customImage:params.get('creative_image')==='personal',
  };
}
export function creativeBriefSummary(brief:CreativeBrief){
  const scene=creativeScenes.find(item=>item.id===brief.scene)!;
  const palette=creativePalettes.find(item=>item.id===brief.palette)!;
  const style=creativeStyles.find(item=>item.id===brief.style)!;
  const format=creativeFormats.find(item=>item.id===brief.format)!;
  const action=creativeActions.find(item=>item.id===brief.action)!;
  return (tr("Direzione creativa: ") + (scene.label) + tr("; palette ") + (palette.label) + tr("; stile ") + (style.label) + tr("; formato ") + (format.label) + tr(" ") + (format.ratio) + tr("; brand «") + (brief.brand) + tr("»; titolo «") + (brief.title) + tr("»; invito «") + (action.label) + tr("»") + (brief.customImage?tr("; foto personale provata in anteprima, da fornire separatamente"):'') + tr(""));
}
