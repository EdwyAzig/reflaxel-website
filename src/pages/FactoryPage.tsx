// i18n: explicit source copy
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, ArrowRight, Factory, Tablet, Monitor, BellRing, Check, CheckCheck, PackageCheck, Layers, Boxes, ClipboardCheck, LockKeyhole, RotateCcw, CircleHelp, Wrench, ScanLine, FileCheck2, Network, Settings2, ShieldCheck, ChevronDown } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { translate as tr } from '@/i18n/core';
import { FactoryShowroom, type FactoryPreview } from '@/components/factory/FactoryShowroom';
import { FactoryConfigurator } from '@/components/factory/FactoryConfigurator';
import { initialFactorySelection, factoryAddons } from '@/data/factoryPricing';
import '@/styles/factory-sales.css';
import '@/styles/factory.css';

const factoryTitle = 'Fabbriche connesse: reparti, tablet e produzione — RE: Flaxel';
const factoryDescription = 'Un sistema su misura per collegare i reparti della tua fabbrica: tablet operativi, avanzamento commesse, controlli qualità e segnalazioni al responsabile.';
const contactPath = '/?service=factory#contatti';
function FactoryOverview({ state }: { state: FactoryPreview }) {
  const count=state.done.filter(Boolean).length;
  const icons=[Boxes,Layers,ClipboardCheck,PackageCheck];
  return <div className="fx-overview">
    <div className="fx-window-bar"><span className="fx-window-dots" aria-hidden="true"><i/><i/><i/></span><span>RE: FLAXEL / {tr('PRODUZIONE')}</span><span className="fx-example-tag">{tr('Esempio')}</span></div>
    <div className="fx-overview-inner"><div className="fx-overview-heading"><div><small>{tr('IL PUNTO DI VISTA DEL RESPONSABILE')}</small><h2>{tr('Tutta la fabbrica.')}<br/><em>{tr('A colpo d’occhio.')}</em></h2></div><Factory size={35} strokeWidth={1.2}/></div>
      <div className="fx-order-line"><span><i/>{tr('Commessa')} <strong>24-018</strong></span><span>{tr('Lotto di esempio · 12 unità')}</span></div>
      <div className="fx-production-map" aria-label={tr('Anteprima dei reparti')}>{state.names.slice(0,4).map((name,index)=>{const Icon=icons[index];return <div key={index} className={'fx-map-node '+(state.done[index]?'is-done':'')}><Icon size={22} strokeWidth={1.3}/><span>{name}</span><small>{state.done[index]?tr('Completato'):tr('Da lavorare')}</small><i aria-hidden="true">{state.done[index]?<Check size={10}/>:null}</i></div>;})}</div>
      {state.names.length>4&&<p className="fx-more-departments">+{state.names.length-4} {tr('reparti nel laboratorio')}</p>}
      <div className="fx-overview-bottom"><div><span>{tr('Avanzamento commessa')}</span><strong>{count} / {state.names.length}</strong><div className="fx-progress"><i style={{width:(count/state.names.length*100)+'%'}}/></div></div><span className={state.alert?'fx-board-alert':'fx-board-calm'}>{state.alert?<BellRing size={16}/>:<ShieldCheck size={16}/>} {state.alert?tr('Intervento richiesto'):tr('Informazioni condivise')}</span></div>
    </div><div className="fx-tablet-tag"><Tablet size={18}/><span>{tr('Un tablet per reparto.')}<strong>{tr('Un solo sistema per tutti.')}</strong></span><span className="fx-connected-dot"/></div>
  </div>;
}

const benefits = [
  { icon: Tablet, title: tr('Il tablet sa in quale reparto si trova.'), text: tr('Mostra le attività della postazione, le priorità e le informazioni che servono a chi sta lavorando. Interfacce semplici, con pulsanti chiari.') },
  { icon: Network, title: tr('Un passaggio aggiorna anche gli altri.'), text: tr('L’avanzamento di un componente diventa visibile ai reparti collegati. Tempi di attesa, prerequisiti e blocchi hanno un motivo leggibile.') },
  { icon: ScanLine, title: tr('La commessa viaggia con i suoi dati.'), text: tr('Istruzioni, misure, finiture, allegati e controlli in una scheda digitale. Se utile, un codice QR aiuta a richiamarla dalla postazione.') },
  { icon: BellRing, title: tr('Le segnalazioni restano tracciate.'), text: tr('Materiale mancante, dubbio o richiesta di manutenzione: reparto, priorità, responsabile e stato dell’intervento nello stesso flusso.') },
];
const faqs = [
  { q: tr('È un gestionale standard per qualsiasi fabbrica?'), a: tr('No. Partiamo dai reparti, dalle commesse e dai passaggi della tua fabbrica. Nomi, attività, controlli e dipendenze vengono definiti sul vostro processo, senza imporre una sequenza uguale per tutti.') },
  { q: tr('Automatizzate anche i macchinari?'), a: tr('Il progetto riguarda il flusso digitale tra persone, reparti e responsabili. Il collegamento diretto o il controllo dei macchinari non rientra nell’offerta attuale.') },
  { q: tr('Dobbiamo comprare un tablet per ogni operatore?'), a: tr('Non necessariamente. In base al lavoro si può prevedere una postazione condivisa per reparto oppure più dispositivi. Valutiamo insieme hardware, rete, accessi e utilizzo in ambiente produttivo; la fornitura dei dispositivi viene definita nel preventivo.') },
  { q: tr('Possiamo partire da un solo reparto?'), a: tr('Sì. Un progetto pilota su un reparto o una linea permette di verificare il flusso con chi lo usa ogni giorno, prima di estenderlo al resto dello stabilimento.') },
  { q: tr('Si collega al software che usiamo già?'), a: tr('Valutiamo quali dati scambiare e con quali strumenti: API, file o altre modalità disponibili. Compatibilità, costi e responsabilità si definiscono dopo l’analisi dei sistemi esistenti.') },
  { q: tr('Quanto costa e quanto tempo serve?'), a: tr('Il configuratore mostra i canoni proposti per reparto e il costo delle postazioni. L’attivazione software è separata. Tempi, integrazioni, assistenza e perimetro definitivo vengono confermati dopo l’analisi della fabbrica.') },
];

export function FactoryPage() {
  const [storedSelection,setSelection]=useState(initialFactorySelection);
  const selection=useMemo(()=>({...initialFactorySelection(),...storedSelection,plan:'factory' as const,addons:(storedSelection.addons??[]).filter(id=>factoryAddons.some(item=>item.id===id))}),[storedSelection]);
  const [preview,setPreview]=useState<FactoryPreview>({names:[tr('Magazzino'),tr('Produzione'),tr('Controllo qualità'),tr('Logistica')],done:[false,false,false,false],alert:false});
  return <div className="rf-site fx-page"><Seo title={factoryTitle} description={factoryDescription} path="/fabbriche"/>
    <section className="rf-wrap fx-hero"><div className="fx-hero-copy"><span className="rf-eyebrow"><Factory size={15}/>{tr('RE: FLAXEL / SISTEMI PER LA PRODUZIONE')}</span><span className="fx-hero-label">{tr('Dall’ufficio all’ultimo reparto.')}</span><h1>{tr('La tua fabbrica.')}<br/>{tr('Un unico')}<br/><em>{tr('flusso di lavoro.')}</em></h1><p className="rf-hero-description">{tr('Ogni reparto sa cosa fare. Tu sai a che punto è. Colleghiamo persone, commesse e tablet in un sistema progettato intorno alla tua produzione.')}</p><div className="rf-hero-actions"><a className="rf-button rf-button-dark" href="#prova-reparti">{tr('Prova il flusso dei reparti')}<ArrowDown size={17}/></a><a className="rf-text-link" href="#configura-fabbrica">{tr('Configura e scopri i prezzi')}<ArrowDown size={15}/></a><Link className="rf-text-link" to={contactPath}>{tr('Parliamo della tua fabbrica')}<ArrowUpRight size={17}/></Link></div><p className="fx-hero-footnote"><Settings2 size={16}/>{tr('Su misura per il tuo stabilimento. Si può partire da un reparto.')}</p></div><FactoryOverview state={preview}/></section>
    <div className="fx-principles"><div className="rf-wrap"><span><Tablet size={17}/>{tr('Un tablet per reparto')}</span><span><Network size={17}/>{tr('Una commessa condivisa')}</span><span><Monitor size={17}/>{tr('Una vista per chi coordina')}</span></div></div>
    <FactoryShowroom selection={selection} onPlan={plan=>setSelection(value=>({...value,plan}))} onPreview={setPreview}/>
    <section className="rf-wrap fx-benefits"><ScrollReveal><div className="fx-section-heading"><div><span className="rf-eyebrow">{tr('02 / MENO RINCORSE, PIÙ CHIAREZZA')}</span><h2>{tr('Il lavoro si muove.')}<br/><em>{tr('Le informazioni anche.')}</em></h2></div><p>{tr('Togliamo i passaggi inutili tra un reparto e l’altro: cercare la scheda, chiedere se un pezzo è pronto, ricopiare un aggiornamento. Il dato resta dove serve, insieme alla commessa.')}</p></div></ScrollReveal><div className="fx-benefit-grid">{benefits.map((item,index)=><ScrollReveal key={item.title} delay={index*.06}><article><span>{String(index+1).padStart(2,'0')}</span><item.icon size={30} strokeWidth={1.2}/><h3>{item.title}</h3><p>{item.text}</p></article></ScrollReveal>)}</div></section>
    <section className="fx-custom"><div className="rf-wrap"><ScrollReveal><div className="fx-section-heading"><div><span className="rf-eyebrow">{tr('03 / PRIMA CAPIAMO. POI COSTRUIAMO.')}</span><h2>{tr('Non cambi fabbrica')}<br/><em>{tr('per adattarti al software.')}</em></h2></div><p>{tr('Progettiamo il software per il modo in cui lavorate. Dalla prima analisi all’avvio in reparto, coinvolgiamo chi coordina e chi userà il tablet ogni giorno.')}</p></div></ScrollReveal><ol className="fx-project-steps">{[
      [tr('Guardiamo il lavoro reale'),tr('Mappiamo reparti, documenti, attese e responsabilità. Scegliamo il primo problema da risolvere.')],
      [tr('Disegniamo il vostro flusso'),tr('Definiamo schede, stati, accessi, prerequisiti e avvisi. Ti mostriamo come funzionerà prima dello sviluppo completo.')],
      [tr('Partiamo con un pilota'),tr('Proviamo una linea o un reparto, raccogliamo il feedback degli operatori e sistemiamo i passaggi che rallentano.')],
      [tr('Estendiamo, con criterio'),tr('Colleghiamo gli altri reparti e le integrazioni concordate. Formazione, assistenza e gestione si definiscono nel progetto.')],
    ].map(([heading,text],index)=><li key={heading}><ScrollReveal delay={index*.06}><span>{String(index+1).padStart(2,'0')}</span><h3>{heading}</h3><p>{text}</p></ScrollReveal></li>)}</ol><div className="fx-quote-line"><ShieldCheck size={25}/><p><strong>{tr('Un progetto definito, prima di partire.')}</strong><span>{tr('Analisi, sviluppo, postazioni, integrazioni e gestione: nel preventivo distinguiamo ciò che serve davvero. I canoni proposti sono nel configuratore; attivazione e personalizzazioni si definiscono sul tuo progetto.')}</span></p><Link to={contactPath}>{tr('Richiedi un confronto')}<ArrowUpRight size={18}/></Link></div></div></section>
    <FactoryConfigurator selection={selection} onChange={setSelection}/><section className="rf-wrap fx-faq"><div><span className="rf-eyebrow">{tr('PRIMA DI ENTRARE IN PRODUZIONE')}</span><h2>{tr('Le domande')}<br/><em>{tr('giuste, subito.')}</em></h2><p>{tr('Il primo passo è capire dove si perde tempo. Il resto lo progettiamo insieme.')}</p></div><div>{faqs.map(item=><details key={item.q}><summary>{item.q}<ChevronDown size={18}/></summary><p>{item.a}</p></details>)}</div></section>
    <section className="fx-closing"><div className="rf-wrap"><div><span className="rf-eyebrow">{tr('COMINCIAMO DA UN REPARTO.')}</span><h2>{tr('Dove si ferma')}<br/><em>{tr('il lavoro, oggi?')}</em></h2><p>{tr('Raccontaci il passaggio che vi fa perdere più tempo. Da lì possiamo cominciare a costruire un flusso migliore.')}</p></div><div><Link to={contactPath} className="rf-button rf-button-cream">{tr('Raccontaci la tua produzione')}<ArrowUpRight size={18}/></Link><Link to="/software" className="rf-text-link">{tr('Scopri anche il gestionale aziendale')}<ArrowRight size={16}/></Link></div></div></section>
  </div>;
}
