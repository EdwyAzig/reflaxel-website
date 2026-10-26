import { useEffect, useId, useRef, useState, type CSSProperties, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, ImagePlus, ArrowDown, ChevronLeft, ChevronRight, RotateCcw, Shuffle, SlidersHorizontal, Heart } from 'lucide-react';
import { creativeScenes, creativePalettes, creativeStyles, creativeFormats, creativeActions, defaultCreativeBrief, type CreativeBrief, type CreativeScene } from '@/data/marketingCreative';
import { marketingRequestUrl } from '@/data/marketing';

export function CreativePlayground({brief,onChange,motionEnabled}:{brief:CreativeBrief;onChange:(value:CreativeBrief)=>void;motionEnabled:boolean}){
  const [step,setStep]=useState(0);
  const [photo,setPhoto]=useState<string>();const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const [burst,setBurst]=useState(0);const fileInput=useRef<HTMLInputElement>(null);const uploadId=useId();
  const scene=creativeScenes.find(item=>item.id===brief.scene)!;
  const palette=creativePalettes.find(item=>item.id===brief.palette)!;
  const action=creativeActions.find(item=>item.id===brief.action)!;
  const update=(changes:Partial<CreativeBrief>)=>{onChange({...brief,...changes});setBurst(value=>value+1);setNotice('Anteprima aggiornata.');};
  useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo);},[photo]);
  const selectScene=(id:CreativeScene)=>{const next=creativeScenes.find(item=>item.id===id)!;setPhoto(undefined);if(fileInput.current)fileInput.current.value='';update({scene:id,brand:brief.brand===scene.brand?next.brand:brief.brand,title:brief.title===scene.title?next.title:brief.title,customImage:false});setError('');};
  const upload=(event:ChangeEvent<HTMLInputElement>)=>{
    const file=event.target.files?.[0];if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){setError('Scegli un’immagine JPG, PNG o WebP fino a 8 MB.');event.target.value='';return;}
    setPhoto(URL.createObjectURL(file));setError('');update({customImage:true});
  };
  const surprise=()=>{const index=creativeScenes.findIndex(item=>item.id===brief.scene);const next=creativeScenes[(index+1)%creativeScenes.length];setPhoto(undefined);if(fileInput.current)fileInput.current.value='';onChange({...brief,scene:next.id,brand:next.brand,title:next.title,palette:creativePalettes[(creativePalettes.findIndex(item=>item.id===brief.palette)+1)%3].id,style:creativeStyles[(creativeStyles.findIndex(item=>item.id===brief.style)+1)%3].id,customImage:false});setBurst(value=>value+1);setNotice('Una nuova combinazione è pronta.');setError('');};
  const reset=()=>{onChange({...defaultCreativeBrief});setStep(0);setPhoto(undefined);if(fileInput.current)fileInput.current.value='';setError('');setNotice('Anteprima ripristinata.');setBurst(value=>value+1);};
  return <section className="mk-playground" id="creative-studio"><div className="rf-wrap">
    <div className="rf-section-heading"><div><p className="rf-eyebrow"><SlidersHorizontal size={13}/> UN PICCOLO ASSAGGIO DI QUELLO CHE POSSIAMO FARE.</p><h2>Come ti vuoi<br/><em>far vedere?</em></h2></div><p>Prova una direzione. Cambia idea. Riprova.<br/>Il bello è trovare qualcosa che ti somigli.</p></div>
    <div className="mk-lab-layout">
      <div className="mk-controls" id="creative-controls">
        <div className="mk-control-heading"><span>IL TUO MINI STUDIO</span><button type="button" onClick={reset}><RotateCcw size={14}/>Ripristina</button></div>
        <div className="mk-editor-steps" role="group" aria-label="Passaggi della personalizzazione">{['Attività','Stile','Messaggio'].map((label,index)=><button type="button" id={uploadId+'-step-'+index} key={label} aria-pressed={step===index} aria-controls={uploadId+'-panel'} onClick={()=>setStep(index)}><span>{index+1}</span>{label}</button>)}</div>
        <div className="mk-editor-panel" id={uploadId+'-panel'} role="region" aria-labelledby={uploadId+'-step-'+step}>
          {step===0&&<><p className="mk-panel-intro">Scegli un punto di partenza. Poi lo rendiamo tuo.</p><fieldset><legend>Da quale mondo partiamo?</legend><div className="mk-scene-options">{creativeScenes.map(item=><button key={item.id} type="button" aria-pressed={brief.scene===item.id} onClick={()=>selectScene(item.id)}><img src={item.image} alt="" width="80" height="80" loading="lazy"/><span>{item.label}</span></button>)}</div></fieldset>
          <div className="mk-upload"><label htmlFor={uploadId}><ImagePlus size={18}/>{photo?'Cambia la tua foto':'Oppure prova una tua foto'}<input ref={fileInput} id={uploadId} type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}/></label>{photo&&<button type="button" onClick={()=>{setPhoto(undefined);if(fileInput.current)fileInput.current.value='';update({customImage:false});}}>Torna al concept</button>}<p>JPG, PNG o WebP, fino a 8 MB. Resta nel tuo browser: non viene inviata con la richiesta.</p>{error&&<p role="alert">{error}</p>}</div></>}
          {step===1&&<><p className="mk-panel-intro">Colori, carattere e formato. Trova la combinazione giusta.</p><fieldset><legend>La tua palette</legend><div className="mk-palette-options">{creativePalettes.map(item=><button type="button" key={item.id} aria-pressed={brief.palette===item.id} onClick={()=>update({palette:item.id})}><i style={{background:item.color}}/><span>{item.label}</span></button>)}</div></fieldset><fieldset><legend>Il tuo carattere</legend><div className="mk-segmented">{creativeStyles.map(item=><button key={item.id} type="button" aria-pressed={brief.style===item.id} onClick={()=>update({style:item.id})}>{item.label}</button>)}</div></fieldset><fieldset><legend>Dove lo immagini?</legend><div className="mk-segmented">{creativeFormats.map(item=><button key={item.id} type="button" aria-pressed={brief.format===item.id} onClick={()=>update({format:item.id})}>{item.label}<small>{item.ratio}</small></button>)}</div></fieldset></>}
          {step===2&&<><p className="mk-panel-intro">Le parole sono tue. L’anteprima si aggiorna mentre scrivi.</p><div className="mk-copy-fields"><label htmlFor="creative-brand">Il nome della tua attività<input id="creative-brand" value={brief.brand} maxLength={28} onChange={event=>update({brand:event.target.value})} autoComplete="organization"/></label><label htmlFor="creative-title">Il tuo messaggio<textarea id="creative-title" aria-describedby={uploadId+'-count'} value={brief.title} rows={2} maxLength={60} onChange={event=>update({title:event.target.value})}/><small id={uploadId+'-count'}>{brief.title.length}/60</small></label></div><label className="mk-action-field" htmlFor="creative-action">L’invito finale<select id="creative-action" value={brief.action} onChange={event=>update({action:event.target.value as CreativeBrief['action']})}>{creativeActions.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label></>}
        </div>
        <div className="mk-editor-navigation"><button type="button" disabled={step===0} onClick={()=>setStep(value=>value-1)}><ChevronLeft size={16}/>Indietro</button><span>{step+1} / 3</span>{step<2?<button type="button" onClick={()=>setStep(value=>value+1)}>Continua<ChevronRight size={16}/></button>:<a href="#piani-social">Scegli il piano<ArrowDown size={15}/></a>}</div>
        <a className="mk-mobile-preview-link" href="#creative-preview">Guarda la tua anteprima <ArrowDown size={14}/></a><p className="sr-only" role="status">{notice}</p>
      </div>
      <div className="mk-preview-column" id="creative-preview" style={{'--mk-color':palette.color,'--mk-ink':palette.ink,'--mk-paper':palette.paper} as CSSProperties}>
        <a className="mk-mobile-edit-link" href="#creative-controls">↑ Torna alle personalizzazioni</a><div className="mk-preview-top"><span><i/>ANTEPRIMA, COME PIACE A TE.</span><button type="button" onClick={surprise}><Shuffle size={14}/>Sorprendimi</button></div>
        <div className="mk-preview-stage">
          <div className="mk-stage-lines" aria-hidden="true"/>
          <motion.div className={`mk-social-card mk-format-${brief.format} mk-style-${brief.style}`} animate={{rotate:brief.style==='pop'?-3:brief.style==='editoriale'?0:2}} transition={{duration:motionEnabled ? 0.4 : 0}} aria-label="Anteprima della direzione creativa" data-copy-length={brief.title.length>42?"long":"regular"}>
            <div className="mk-card-image"><img src={photo??scene.image} alt={photo?'La foto scelta per questa anteprima':scene.alt} width="1080" height="1080" onError={()=>{if(photo){setPhoto(undefined);update({customImage:false});setError('Non riusciamo a leggere questa immagine. Prova un altro file.');}}}/></div>
            <div className="mk-card-brand"><span>{brief.brand.trim().slice(0,1)||'R'}</span>{brief.brand.trim()||'La tua attività'}</div>
            <div className="mk-card-copy"><span className="mk-card-kicker">PICCOLE COSE. FATTE BENE.</span><h3>{brief.title.trim()||'Il tuo prossimo messaggio, qui.'}</h3><span className="mk-card-action">{action.label}<ArrowUpRight size={15}/></span></div>
            <div className="mk-card-signature">CREATIVE CONCEPT / RE: FLAXEL<Heart size={12}/></div>
          </motion.div>
          {motionEnabled&&<div className="mk-burst" key={burst} aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i} style={{'--i':i} as CSSProperties}/>)}</div>}
          <span className="mk-preview-note">un’idea,<br/>la tua.</span>
        </div>
        <p className="mk-concept-label">Concept illustrativo con immagini generate per questa pagina. I marchi d’esempio sono inventati.</p>
        <div className="mk-preview-bottom"><div><span>TI CI VEDI?</span><p>Portiamo questa direzione<br/>nel tuo prossimo progetto.</p></div><Link to={marketingRequestUrl({months:6,creative:brief})} className="rf-button rf-button-dark">Partiamo da qui<ArrowUpRight size={17}/></Link></div>
        <a className="mk-to-plans" href="#piani-social">Scegli anche quanti contenuti vuoi al mese ↓</a>
        <Link className="mk-to-plans" to="/studio">Apri Creative Studio · progetti, Brand Kit ed esportazione ↗</Link>
      </div>
    </div>
  </div></section>;
}
