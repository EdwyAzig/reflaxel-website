// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Monitor, Smartphone, ArrowUpRight, MousePointer2, ShoppingBag, Layers3 } from 'lucide-react';
import { websiteStyles, type WebsiteStyle } from '@/data/websiteOffers';
export function WebDesignPreview({style,onStyleChange,motionEnabled}:{style:WebsiteStyle;onStyleChange:(value:WebsiteStyle)=>void;motionEnabled:boolean}){
 const [mobile,setMobile]=useState(false);
 const scene=websiteStyles.find(item=>item.id===style)!;
 useEffect(()=>{
  if(!motionEnabled)return;
  const timer=window.setTimeout(()=>{
   if(!document.hidden){const index=websiteStyles.findIndex(item=>item.id===style);onStyleChange(websiteStyles[(index+1)%websiteStyles.length].id);}
  },5000);
  return()=>window.clearTimeout(timer);
 },[style,motionEnabled,onStyleChange]);
 return <div className="sw-design-lab">
  <div className="sw-lab-top"><span><Layers3 size={14}/>  {tr("CAMBIA PROSPETTIVA.")}</span><div role="group" aria-label={tr("Dispositivo dell’anteprima")}><button type="button" aria-pressed={!mobile} aria-label={tr("Anteprima su computer")} onClick={()=>setMobile(false)}><Monitor size={16}/></button><button type="button" aria-pressed={mobile} aria-label={tr("Anteprima su telefono")} onClick={()=>setMobile(true)}><Smartphone size={16}/></button></div></div>
  <div className="sw-preview-stage"><div className={'sw-preview-window '+(mobile?'sw-preview-mobile':'')}>
   <div className="sw-browser-bar"><span><i/><i/><i/></span><span>{tr("il-tuo-prossimo-sito.it")}</span><MousePointer2 size={12}/></div>
   <motion.div key={style} className={'sw-concept sw-concept-'+style} initial={motionEnabled?{opacity:.35,y:9}:false} animate={{opacity:1,y:0}} transition={{duration:motionEnabled?.25:0}}>
    <div className="sw-concept-nav"><strong>{scene.brand}</strong><span>{style==='shop'?tr("DESIGN, DA VIVERE."):tr("PROGETTI / STORIE / CONTATTI")}</span>{style==='shop'&&<ShoppingBag size={15}/>}</div>
    <div className="sw-concept-body"><div className="sw-concept-copy"><span>{style==='studio'?tr("ARCHITETTURA & VISIONI"):style==='craft'?tr("FATTO CON CURA, OGNI GIORNO."):tr("LA NUOVA SELEZIONE")}</span><h2>{scene.title}</h2><p>{scene.subtitle}</p><a href={localizeHref("#prezzi-siti")}>{tr("Progetta qualcosa di simile")} <ArrowUpRight size={13}/></a></div><div className="sw-concept-photo"><img src={scene.image} alt={scene.alt} width={1536} height={1024} fetchPriority={style==='studio'?'high':'auto'}/><span>{style==='studio'?tr("01 / ABITARE"):style==='craft'?tr("UN MATERIALE. MILLE POSSIBILITÀ."):tr("FORME / COLORI / DETTAGLI")}</span></div></div>
   </motion.div>
  </div><span className="sw-preview-note" aria-hidden="true">{tr("il tuo carattere,")}<br/>{tr("anche in pixel.")}</span></div>
  <div className="sw-style-picker" role="group" aria-label={tr("Scegli un settore per l’esempio")}>{websiteStyles.map((item,i)=><button type="button" key={item.id} aria-pressed={style===item.id} onClick={()=>onStyleChange(item.id)}><span>0{i+1}</span>{item.label}<span className="sw-style-dot"/></button>)}</div>
  <p className="sw-concept-caption">{tr("Concept illustrativi con fotografie create per questa pagina. Marchi d’esempio inventati; i progetti reali sono nel portfolio.")}</p>
 </div>;
}
