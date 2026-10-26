import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Expand, X, ZoomIn, ZoomOut } from 'lucide-react';
import { projects } from '@/data/projects';
export function WebsitePortfolio({motionEnabled}:{motionEnabled:boolean}){
 const [active,setActive]=useState(1);const [expanded,setExpanded]=useState(false);const [zoomed,setZoomed]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);const project=projects[active];
 const close=useCallback(()=>{setExpanded(false);setZoomed(false);},[]);
 useEffect(()=>{if(expanded&&!dialog.current?.open)dialog.current?.showModal();else if(!expanded&&dialog.current?.open)dialog.current.close();},[expanded]);
 const change=(direction:number)=>setActive(index=>(index+direction+projects.length)%projects.length);
 return <section className="sw-portfolio" id="progetti"><div className="rf-wrap">
  <div className="sw-section-heading"><div><p className="rf-eyebrow">DAL CONCEPT AL SITO APERTO NEL BROWSER.</p><h2>Qui il web<br/><em>prende forma.</em></h2></div><p>Attività diverse, personalità diverse.<br/>Scegli un progetto e guardalo da vicino.</p></div>
  <div className="sw-project-browser"><div className="sw-project-toolbar"><span><i/><i/><i/></span><span>{new URL(project.url).hostname}</span><button type="button" onClick={()=>setExpanded(true)} aria-label={'Ingrandisci '+project.name}><Expand size={17}/><span>Ingrandisci</span></button></div>
   <button type="button" className="sw-project-picture" onClick={()=>setExpanded(true)} aria-label={'Guarda la schermata di '+project.name}><AnimatePresence mode="wait" initial={false}><motion.img key={project.className} src={project.image} alt={'Schermata del sito '+project.name} width={1256} height={710} loading="lazy" initial={motionEnabled?{opacity:.2}:false} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:motionEnabled?.2:0}}/></AnimatePresence><span><Expand size={15}/> Guarda più da vicino</span></button>
  </div>
  <div className="sw-project-caption"><div><p>{project.category} <span>/ 0{active+1}</span></p><h3>{project.name}</h3><span>{project.sector}</span></div><p>{project.description}</p><a href={project.url} target="_blank" rel="noopener noreferrer">Visita il sito<ArrowUpRight size={18}/></a></div>
  <div className="sw-project-picker"><div className="sw-project-thumbnails" role="group" aria-label="Progetti del portfolio">{projects.map((item,i)=><button type="button" key={item.className} aria-pressed={active===i} onClick={()=>setActive(i)}><img src={item.image} alt="" width={240} height={136} loading="lazy"/><span>{item.name}</span></button>)}</div><div className="sw-project-arrows"><button type="button" aria-label="Progetto precedente" onClick={()=>change(-1)}><ArrowLeft size={19}/></button><span>0{active+1} / 0{projects.length}</span><button type="button" aria-label="Progetto successivo" onClick={()=>change(1)}><ArrowRight size={19}/></button></div></div>
  <dialog ref={dialog} className="sw-project-dialog" aria-label={'Anteprima di '+project.name} onCancel={close} onClose={close} onClick={event=>{if(event.target===event.currentTarget)close();}}><div><header><span>{project.name} / anteprima del sito</span><div><button type="button" aria-pressed={zoomed} onClick={()=>setZoomed(value=>!value)}>{zoomed?<ZoomOut size={18}/>:<ZoomIn size={18}/>}<span>{zoomed?'Vista completa':'Dimensione reale'}</span></button><button type="button" aria-label="Chiudi anteprima del progetto" onClick={close}><X size={22}/></button></div></header><div className={'sw-modal-media '+(zoomed?'is-zoomed':'')}><img src={project.image} alt={'Schermata completa del sito '+project.name} width={1256} height={710}/></div><footer><span>Schermata di presentazione del progetto.</span><a href={project.url} target="_blank" rel="noopener noreferrer">Apri il sito<ArrowUpRight size={15}/></a></footer></div></dialog>
 </div></section>;
}
