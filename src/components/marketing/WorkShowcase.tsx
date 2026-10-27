// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { projects } from '@/data/projects';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const featured = [projects[0], projects[1], projects[5], projects[3], projects[4], projects[2]];
export function WorkShowcase({ initial = 0, compact = false }: { initial?: number; compact?: boolean }) {
  const [active,setActive] = useState(initial);
  const [playing,setPlaying] = useState(true);
  const [interacting,setInteracting] = useState(false);
  const reduced = useReducedMotion();
  const x=useMotionValue(0), y=useMotionValue(0);
  const smoothX=useSpring(x,{stiffness:90,damping:25}),smoothY=useSpring(y,{stiffness:90,damping:25});
  const rotateY=useTransform(smoothX,[-1,1],[-4,4]),rotateX=useTransform(smoothY,[-1,1],[4,-4]);
  const project=featured[active];
  useEffect(()=>{
    if(!playing || interacting || reduced) return;
    const timer=window.setTimeout(()=>{if(!document.hidden)setActive(i=>(i+1)%featured.length);},5000);
    return ()=>window.clearTimeout(timer);
  },[active,playing,interacting,reduced]);
  const select=(i:number)=>setActive((i+featured.length)%featured.length);
  return <motion.div className={`rf-work-showcase ${compact?'rf-work-compact':''}`} onPointerMove={event=>{
    if(reduced || event.pointerType!=='mouse')return;
    const box=event.currentTarget.getBoundingClientRect();x.set((event.clientX-box.left)/box.width*2-1);y.set((event.clientY-box.top)/box.height*2-1);
  }} onPointerEnter={()=>setInteracting(true)} onPointerLeave={()=>{setInteracting(false);x.set(0);y.set(0);}} onFocusCapture={()=>setInteracting(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))setInteracting(false);}}>
    <motion.div className="rf-work-orbit" aria-hidden="true" animate={reduced?{}:{rotate:360}} transition={{duration:90,repeat:Infinity,ease:'linear'}} />
    <div className="rf-work-caption"><span>{tr("DAL NOSTRO STUDIO, AL MONDO.")}</span><span>{tr("SELEZIONE / 2026")}</span></div>
    <motion.div className="rf-work-stage" style={reduced?{}:{rotateX,rotateY,transformPerspective:1100}} initial={reduced?false:{opacity:0,y:45,rotate:-3}} animate={{opacity:1,y:0,rotate:0}} transition={{duration:1,ease:[.16,1,.3,1]}}>
      <div className="rf-work-browser"><span><i/><i/><i/></span><span>{new URL(project.url).hostname}</span><ArrowUpRight size={12}/></div>
      <a href={localizeHref(project.url)} target="_blank" rel="noopener noreferrer" className="rf-work-image-link" data-cursor="VISITA ↗" aria-label={(tr("Visita il progetto ") + (project.name) + tr(""))}>
        <AnimatePresence initial={false}><motion.img key={project.className} src={project.image} alt={(tr("Il sito ") + (project.name) + tr(", un progetto RE: Flaxel"))} width={1256} height={710} initial={reduced?false:{opacity:0,scale:1.035}} animate={{opacity:1,scale:1}} exit={{opacity:0}} transition={{duration:.8,ease:[.16,1,.3,1]}} /></AnimatePresence>
        <span className="rf-work-visit">{tr("Esplora il progetto")} <ArrowUpRight size={17}/></span>
      </a>
      <div className="rf-work-footer"><div aria-live="polite"><span>{project.category}</span><strong>{project.name}</strong></div><span className="rf-work-count">0{active+1}<i/>0{featured.length}</span></div>
    </motion.div>
    <div className="rf-work-underlay" aria-hidden="true"><img src={featured[(active+1)%featured.length].image} alt="" width={1256} height={710}/></div>
    <div className="rf-work-controls"><div className="rf-work-dots" role="group" aria-label={tr("Scegli un progetto")}>{featured.map((item,i)=><button type="button" key={item.name} aria-label={(tr("Mostra ") + (item.name) + tr(""))} aria-pressed={i===active} onClick={()=>select(i)}><span/></button>)}</div><div><button type="button" aria-label={tr("Progetto precedente")} onClick={()=>select(active-1)}><ArrowLeft size={16}/></button><button type="button" aria-label={tr("Progetto successivo")} onClick={()=>select(active+1)}><ArrowRight size={16}/></button>{!reduced&&<button type="button" onClick={()=>setPlaying(!playing)} aria-label={playing?tr("Metti in pausa i progetti"):tr("Riprendi i progetti")}>{playing?<Pause size={13}/>:<Play size={13}/>}</button>}</div></div>
    <span className="rf-work-stamp">{tr("FATTO")}<br/><em>{tr("su misura.")}</em><ArrowUpRight size={24}/></span>
  </motion.div>;
}
