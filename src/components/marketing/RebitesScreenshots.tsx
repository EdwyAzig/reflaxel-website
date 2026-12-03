import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {ExternalLink,X,ZoomIn,ZoomOut} from 'lucide-react';
import {translate as tr} from '@/i18n/core';
type Screenshot={image:string;alt:string;width:number;height:number};
const OpenScreenshot=createContext<(image:Screenshot)=>void>(()=>{});
export function RebitesScreenshot({image,alt,width=1440,height=940,eager=false}:{image:string;alt:string;width?:number;height?:number;eager?:boolean}){
  const open=useContext(OpenScreenshot);
  return <button type="button" className="rb-shot-button" aria-label={tr('Ingrandisci la schermata')+': '+tr(alt)} onClick={()=>open({image,alt,width,height})}><img src={'/rebites/screens/'+image} alt={tr(alt)} width={width} height={height} loading={eager?'eager':'lazy'} decoding="async"/></button>;
}
function ScreenshotDialog({image,onClose}:{image:Screenshot;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),[zoom,setZoom]=useState(false);
  useEffect(()=>{
    const element=dialog.current;if(!element)return;
    const previous=document.activeElement as HTMLElement|null;
    const overflow=document.documentElement.style.overflow;
    document.documentElement.style.overflow='hidden';element.showModal();
    return()=>{element.close();document.documentElement.style.overflow=overflow;previous?.focus();};
  },[]);
  const source='/rebites/screens/'+image.image;
  return <dialog ref={dialog} className={'rb-image-dialog'+(zoom?' is-zoomed':'')} aria-labelledby="rb-image-title" onCancel={event=>{event.preventDefault();onClose();}} onClick={event=>{if(event.target===event.currentTarget)onClose();}}><header><h2 id="rb-image-title">{tr(image.alt)}</h2><button type="button" aria-label={tr('Chiudi immagine')} onClick={onClose} autoFocus><X size={23}/></button></header><div><img src={source} alt={tr(image.alt)} width={image.width} height={image.height}/></div><footer><button type="button" onClick={()=>setZoom(!zoom)} aria-pressed={zoom}>{zoom?<ZoomOut size={18}/>:<ZoomIn size={18}/>} {zoom?tr('Adatta allo schermo'):tr('Dimensione originale')}</button><a href={source} target="_blank" rel="noopener noreferrer"><ExternalLink size={17}/>{tr('Apri immagine')}</a><span>{tr('Schermata demo · nessun dato reale')}</span></footer></dialog>;
}
export function RebitesScreenshotProvider({children,onOpenChange}:{children:ReactNode;onOpenChange?:(open:boolean)=>void}){
  const [selected,setSelected]=useState<Screenshot|null>(null);
  useEffect(()=>{onOpenChange?.(selected!==null);},[selected,onOpenChange]);
  return <OpenScreenshot.Provider value={setSelected}>{children}{selected&&<ScreenshotDialog image={selected} onClose={()=>setSelected(null)}/>}</OpenScreenshot.Provider>;
}
