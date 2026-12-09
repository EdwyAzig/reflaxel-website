import {useEffect,useRef,useState} from 'react';
import {Check,X} from 'lucide-react';
import {translate as tr} from '@/i18n/core';
import type {Canvas} from 'fabric';
import {formats,type Brand,type Project} from './types';
/** Quick Design shares the Pro scene, normalized document and export engine. */
export function TransformStudio({project,brand,apply,close}:{project:Project;brand?:Brand;apply:(p:Project)=>void;close:()=>void}){
 const element=useRef<HTMLCanvasElement>(null),dialog=useRef<HTMLDialogElement>(null),canvas=useRef<Canvas|null>(null),scene=useRef<typeof import('./fabricScene')|null>(null);
 const[ready,setReady]=useState(false),[error,setError]=useState('');
 useEffect(()=>{dialog.current?.showModal();let alive=true;(async()=>{const m=await import('./fabricScene');if(!alive||!element.current)return;scene.current=m;const dimensions=formats[project.format],zoom=Math.min(700/dimensions.width,600/dimensions.height),c=new m.Canvas(element.current,{width:dimensions.width*zoom,height:dimensions.height*zoom,preserveObjectStacking:true});canvas.current=c;c.setZoom(zoom);await m.populateScene(c,project,brand,()=>alive);if(alive){c.requestRenderAll();setReady(true);}})().catch(e=>{if(alive)setError(e.message||tr('Editor non disponibile.'));});return()=>{alive=false;void canvas.current?.dispose();canvas.current=null;};},[project.id]);
 const commit=()=>{if(!canvas.current||!scene.current)return;apply(scene.current.projectFromScene(canvas.current,project));close();};
 return <dialog className="cs-dialog cs-transform-dialog" ref={dialog} onCancel={e=>{e.preventDefault();close();}}><div className="cs-dialog-heading"><h2>{tr('Trasformazioni libere')}</h2><button className="cs-icon-button" aria-label={tr('Chiudi finestra')} onClick={close}><X size={20}/></button></div><p className="cs-help">{tr('Trascina gli oggetti, ridimensionali dagli angoli e usa la maniglia per ruotarli. Le modifiche si applicano ai livelli del progetto.')}</p><div className="cs-transform-stage"><canvas ref={element}/></div>{error&&<p className="cs-form-error" role="alert">{error}</p>}{!ready&&!error&&<p role="status">{tr('Apro gli strumenti grafici…')}</p>}<div className="cs-inline cs-wrap"><button className="cs-button" onClick={close}>{tr('Annulla')}</button><button className="cs-button cs-primary" disabled={!ready} onClick={commit}><Check size={16}/>{tr('Applica trasformazioni')}</button></div></dialog>;
}
