// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useState } from 'react';
import { Monitor, Layers3, Database, ArrowRight, Check, Braces, ShieldCheck, Gauge, Search, LockKeyhole, FileCheck2, MousePointer2, Globe2, Code2, Server, Smartphone } from 'lucide-react';
const layers=[
 {id:'interface',label:tr("L’interfaccia"),eyebrow:tr("01 / QUELLO CHE LE PERSONE VEDONO"),title:tr("Bello da guardare. Semplice da usare."),text:tr("Gerarchie chiare, pagine leggibili e un percorso che accompagna al contatto o all’acquisto. Il layout si adatta allo schermo."),points:[tr("Progettazione per computer e telefono."),tr("Immagini ottimizzate e caricamento progressivo."),tr("Controlli su navigazione, tastiera e moduli.")],nodes:[tr("Identità"),tr("Interfaccia"),tr("Persone")]},
 {id:'structure',label:tr("La struttura"),eyebrow:tr("02 / QUELLO CHE FA LA DIFFERENZA"),title:tr("Ogni pagina ha un posto. E un motivo."),text:tr("Organizziamo servizi, contenuti e collegamenti. Metadati, struttura semantica e sitemap preparano il sito a essere trovato e compreso."),points:[tr("Struttura SEO di base, senza promesse di primo posto."),tr("Moduli e richieste verificati prima del lancio."),tr("Dominio e connessione HTTPS configurati.")],nodes:[tr("Contenuti"),tr("Pagine"),tr("Contatto")]},
 {id:'data',label:tr("I dati"),eyebrow:tr("03 / SOLO QUANDO SERVONO DAVVERO"),title:tr("Una base solida per le funzioni giuste."),text:tr("Blog, cataloghi e account richiedono contenuti persistenti e accessi. Una semplice vetrina può restare leggera, senza un database dedicato."),points:[tr("Database nei piani editoriali e di vendita."),tr("Accessi e permessi definiti per l’ambito scelto."),tr("Processi aziendali complessi: progetto software dedicato.")],nodes:[tr("Interfaccia"),tr("Servizi"),'Database']},
] as const;
const layerIcons=[Monitor,Layers3,Database];
export function WebsiteEngineering(){
 const [active,setActive]=useState(0);const layer=layers[active];
 return <section className="sw-engineering" id="come-lo-costruiamo"><div className="rf-wrap"><div className="sw-section-heading"><div><p className="rf-eyebrow">{tr("IL DESIGN SI VEDE. IL RESTO SI SENTE.")}</p><h2>{tr("Dietro una bella pagina,")}<br/><em>{tr("c’è un buon progetto.")}</em></h2></div><p>{tr("Una struttura comprensibile.")}<br/>{tr("Funzioni scelte con criterio.")}<br/>{tr("La tecnologia al servizio di chi la usa.")}</p></div><div className="sw-engineering-layout"><div className="sw-layer-selector" role="group" aria-label={tr("Esplora come costruiamo un sito")}>{layers.map((item,i)=>{const Icon=layerIcons[i];return <button type="button" key={item.id} aria-pressed={active===i} onClick={()=>setActive(i)}><span>0{i+1}</span><Icon size={21} strokeWidth={1.4}/><strong>{item.label}</strong><ArrowRight size={17}/></button>;})}</div><div className="sw-layer-panel"><p>{layer.eyebrow}</p><h3>{layer.title}</h3><p>{layer.text}</p><div className="sw-layer-diagram" aria-label={tr("Schema illustrativo della struttura")}>{layer.nodes.map((node,i)=><div key={node}><span>{i===0?<Braces size={28}/>:i===1?<Layers3 size={28}/>:active===2?<Database size={28}/>:<MousePointer2 size={28}/>}</span><strong>{node}</strong>{i<2&&<ArrowRight size={18}/>}</div>)}</div><ul>{layer.points.map(point=><li key={point}><Check size={15}/>{point}</li>)}</ul><small>{tr("Schema illustrativo: la struttura effettiva viene scelta sul tuo progetto.")}</small></div></div></div></section>;
}
export function WebsiteAtmosphere(){
 const icons=[Code2,Globe2,Braces,MousePointer2,Layers3,Database,Smartphone,Server];
 return <div className="sw-atmosphere" aria-hidden="true">{icons.map((Icon,i)=><span className={'sw-orbit-icon sw-orbit-icon-'+i} key={i}><Icon strokeWidth={1.1}/></span>)}</div>;
}
export const websiteTrust=[
 {icon:FileCheck2,title:tr("Prima ci capiamo."),text:tr("Obiettivi, pagine, funzioni, tempi e costi sono scritti nella proposta. Sai cosa stiamo costruendo.")},
 {icon:MousePointer2,title:tr("Lo vedi prima di lanciarlo."),text:tr("Condividiamo struttura e anteprima. Ti confronti con noi e approvi il lavoro concordato.")},
 {icon:ShieldCheck,title:tr("Controlliamo i passaggi."),text:tr("Verifichiamo navigazione, moduli e visualizzazione sui dispositivi prima della pubblicazione.")},
 {icon:Server,title:tr("Il dopo è già chiaro."),text:tr("Accessi, gestione tecnica, servizi esterni e assistenza sono spiegati prima dell’avvio.")},
];
