import { useState } from 'react';
import { Monitor, Layers3, Database, ArrowRight, Check, Braces, ShieldCheck, Gauge, Search, LockKeyhole, FileCheck2, MousePointer2, Globe2, Code2, Server, Smartphone } from 'lucide-react';
const layers=[
 {id:'interface',label:'L’interfaccia',eyebrow:'01 / QUELLO CHE LE PERSONE VEDONO',title:'Bello da guardare. Semplice da usare.',text:'Gerarchie chiare, pagine leggibili e un percorso che accompagna al contatto o all’acquisto. Il layout si adatta allo schermo.',points:['Progettazione per computer e telefono.','Immagini ottimizzate e caricamento progressivo.','Controlli su navigazione, tastiera e moduli.'],nodes:['Identità','Interfaccia','Persone']},
 {id:'structure',label:'La struttura',eyebrow:'02 / QUELLO CHE FA LA DIFFERENZA',title:'Ogni pagina ha un posto. E un motivo.',text:'Organizziamo servizi, contenuti e collegamenti. Metadati, struttura semantica e sitemap preparano il sito a essere trovato e compreso.',points:['Struttura SEO di base, senza promesse di primo posto.','Moduli e richieste verificati prima del lancio.','Dominio e connessione HTTPS configurati.'],nodes:['Contenuti','Pagine','Contatto']},
 {id:'data',label:'I dati',eyebrow:'03 / SOLO QUANDO SERVONO DAVVERO',title:'Una base solida per le funzioni giuste.',text:'Blog, cataloghi e account richiedono contenuti persistenti e accessi. Una semplice vetrina può restare leggera, senza un database dedicato.',points:['Database nei piani editoriali e di vendita.','Accessi e permessi definiti per l’ambito scelto.','Processi aziendali complessi: progetto software dedicato.'],nodes:['Interfaccia','Servizi','Database']},
] as const;
const layerIcons=[Monitor,Layers3,Database];
export function WebsiteEngineering(){
 const [active,setActive]=useState(0);const layer=layers[active];
 return <section className="sw-engineering" id="come-lo-costruiamo"><div className="rf-wrap"><div className="sw-section-heading"><div><p className="rf-eyebrow">IL DESIGN SI VEDE. IL RESTO SI SENTE.</p><h2>Dietro una bella pagina,<br/><em>c’è un buon progetto.</em></h2></div><p>Una struttura comprensibile.<br/>Funzioni scelte con criterio.<br/>La tecnologia al servizio di chi la usa.</p></div><div className="sw-engineering-layout"><div className="sw-layer-selector" role="group" aria-label="Esplora come costruiamo un sito">{layers.map((item,i)=>{const Icon=layerIcons[i];return <button type="button" key={item.id} aria-pressed={active===i} onClick={()=>setActive(i)}><span>0{i+1}</span><Icon size={21} strokeWidth={1.4}/><strong>{item.label}</strong><ArrowRight size={17}/></button>;})}</div><div className="sw-layer-panel"><p>{layer.eyebrow}</p><h3>{layer.title}</h3><p>{layer.text}</p><div className="sw-layer-diagram" aria-label="Schema illustrativo della struttura">{layer.nodes.map((node,i)=><div key={node}><span>{i===0?<Braces size={28}/>:i===1?<Layers3 size={28}/>:active===2?<Database size={28}/>:<MousePointer2 size={28}/>}</span><strong>{node}</strong>{i<2&&<ArrowRight size={18}/>}</div>)}</div><ul>{layer.points.map(point=><li key={point}><Check size={15}/>{point}</li>)}</ul><small>Schema illustrativo: la struttura effettiva viene scelta sul tuo progetto.</small></div></div></div></section>;
}
export function WebsiteAtmosphere(){
 const icons=[Code2,Globe2,Braces,MousePointer2,Layers3,Database,Smartphone,Server];
 return <div className="sw-atmosphere" aria-hidden="true">{icons.map((Icon,i)=><span className={'sw-orbit-icon sw-orbit-icon-'+i} key={i}><Icon strokeWidth={1.1}/></span>)}</div>;
}
export const websiteTrust=[
 {icon:FileCheck2,title:'Prima ci capiamo.',text:'Obiettivi, pagine, funzioni, tempi e costi sono scritti nella proposta. Sai cosa stiamo costruendo.'},
 {icon:MousePointer2,title:'Lo vedi prima di lanciarlo.',text:'Condividiamo struttura e anteprima. Ti confronti con noi e approvi il lavoro concordato.'},
 {icon:ShieldCheck,title:'Controlliamo i passaggi.',text:'Verifichiamo navigazione, moduli e visualizzazione sui dispositivi prima della pubblicazione.'},
 {icon:Server,title:'Il dopo è già chiaro.',text:'Accessi, gestione tecnica, servizi esterni e assistenza sono spiegati prima dell’avvio.'},
];
