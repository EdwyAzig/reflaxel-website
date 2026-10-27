// i18n: explicit source copy
import { translate as tr, getIntlLocale } from '@/i18n/core';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, ArrowLeft, Check, ChevronDown, RotateCcw, MessageCircle, UsersRound, Heart, HandHelping, Store, Camera, Megaphone, Target, ChartNoAxesCombined, Wallet, Calculator, CircleHelp, Paintbrush } from 'lucide-react';
import type { CreativeBrief } from '@/data/marketingCreative';
import { contentPlans, contentPrice, marketingRequestUrl, modelAdResults, type MarketingSelection, type MarketingTerm } from '@/data/marketing';
import { MarketingCommitmentSummary } from './MarketingCommitmentSummary';
import { marketingMinimumMonths, investmentGoals, investmentSectors, investmentBudgets, marketingBundles, recommendMarketing, bundleTotal, type InvestmentGoal, type InvestmentSector, type InvestmentBudget } from '@/data/marketingInvestment';
const money=(value:number)=>new Intl.NumberFormat(getIntlLocale(),{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(value);
const preciseMoney=(value:number)=>new Intl.NumberFormat(getIntlLocale(),{style:'currency',currency:'EUR',maximumFractionDigits:2}).format(value);
const figure=(value:number)=>new Intl.NumberFormat(getIntlLocale(),{maximumFractionDigits:1}).format(value);
const goalIcons=[UsersRound,Heart,Megaphone,HandHelping];
const sectorIcons=[Paintbrush,Store,Heart,Store,UsersRound,MessageCircle];
const steps=[tr("Il tuo obiettivo"),tr("La tua attività"),tr("Il tuo investimento")];
export function MarketingInvestment({creative,motionEnabled}:{creative:CreativeBrief;motionEnabled:boolean}){
 const [step,setStep]=useState(0);
 const [goal,setGoal]=useState<InvestmentGoal>();
 const [sector,setSector]=useState<InvestmentSector>();
 const [spending,setSpending]=useState<InvestmentBudget>();
 const [months,setMonths]=useState<MarketingTerm>(6);
 const title=useRef<HTMLHeadingElement>(null);const panel=useRef<HTMLDivElement>(null);const interacted=useRef(false);
 useEffect(()=>{if(!interacted.current)return;title.current?.focus({preventScroll:true});panel.current?.scrollIntoView({behavior:motionEnabled?'smooth':'auto',block:'start'});},[step,motionEnabled]);
 const go=(next:number)=>{interacted.current=true;setStep(next);};
 const reset=()=>{setGoal(undefined);setSector(undefined);setSpending(undefined);setMonths(6);go(0);};
 const ready=step===0?!!goal:step===1?!!sector:!!spending;
 const recommendation=goal&&spending?recommendMarketing(goal,spending):undefined;
 const bundle=recommendation?.kind==='bundle'?marketingBundles.find(item=>item.id===recommendation.bundle):undefined;
 const social=contentPlans[0];const socialPrice=contentPrice(social,months);
 const total=bundle?bundleTotal(bundle):recommendation?.kind==='social'?socialPrice:undefined;
 const selection:MarketingSelection={months:bundle?marketingMinimumMonths:months,creative,goal,sector,spending,bundle:bundle?.id,plan:recommendation?.kind==='social'?social.id:undefined,channel:bundle?'meta':undefined,budget:bundle?.media};
 const contact=marketingRequestUrl(selection);
 const chosenGoal=investmentGoals.find(item=>item.id===goal);
 const chosenSector=investmentSectors.find(item=>item.id===sector);
 const chosenBudget=investmentBudgets.find(item=>item.id===spending);
 const titles=[tr("Cosa vorresti ottenere?"),tr("Di cosa ti occupi?"),tr("Quanto vorresti investire?")];
 return <section className="mk-investment" id="simula-investimento" aria-labelledby="investment-heading">
  <div className="rf-wrap">
   <div className="rf-section-heading mk-investment-heading"><div><p className="rf-eyebrow"><Calculator size={14}/>  {tr("FACCIAMO DUE CONTI, INSIEME.")}</p><h2 id="investment-heading">{tr("Simula il tuo")}<br/><em>{tr("investimento.")}</em></h2></div><p>{tr("Il marketing può essere complicato.")}<br/>{tr("Sceglierlo non dovrebbe esserlo.")}<br/><strong>{tr("Tre domande. Un piano da cui partire.")}</strong></p></div>
   <div className="mk-investment-panel" ref={panel}>
    <div className="mk-investment-top"><span><span className="mk-live-dot"/>  {tr("IL TUO PROSSIMO PASSO")}</span><button type="button" onClick={reset}><RotateCcw size={15}/>{tr("Ricomincia")}</button></div>
    <ol className="mk-investment-progress" aria-label={tr("Passaggi del simulatore")}>{steps.map((label,index)=><li key={label} className={index<step?'is-done':index===step?'is-current':''} aria-current={step===index?'step':undefined}><button type="button" disabled={index>step} onClick={()=>go(index)}><span>{index<step?<Check size={15}/>:index+1}</span><span>{label}</span></button></li>)}</ol>
    <p className="mk-term-intro">{tr("Prezzi al mese, con impegno minimo di")} {marketingMinimumMonths}  {tr("mesi. I piani solo social permettono di scegliere tra 3 e 6 mesi.")}</p>
    {step<3?<div className="mk-investment-questions">
     <motion.div className="mk-investment-question" key={step} initial={motionEnabled?{opacity:0,y:12}:false} animate={{opacity:1,y:0}} transition={{duration:.25}}>
      <p className="mk-question-count">{tr("DOMANDA")} {step+1}  {tr("DI 3")}</p><h3 ref={title} tabIndex={-1}>{titles[step]}</h3>
      <p className="mk-question-help">{step===0?tr("Scegli la cosa più importante per la tua attività."):step===1?tr("Ci aiuta a dare una direzione al tuo piano."):tr("Al mese, complessivamente: il nostro lavoro e la pubblicità.")}</p>
      <div className={'mk-answer-grid '+(step===1?'mk-sector-grid':'')} role="group" aria-label={titles[step]}>
       {step===0&&investmentGoals.map((item,index)=>{const Icon=goalIcons[index];return <button type="button" key={item.id} className="mk-answer" aria-pressed={goal===item.id} onClick={()=>setGoal(item.id)}><Icon size={23} strokeWidth={1.5}/><span><strong>{item.label}</strong><small>{item.description}</small></span><span className="mk-answer-check">{goal===item.id&&<Check size={15}/>}</span></button>;})}
       {step===1&&investmentSectors.map((item,index)=>{const Icon=sectorIcons[index];return <button type="button" key={item.id} className="mk-answer" aria-pressed={sector===item.id} onClick={()=>setSector(item.id)}><Icon size={22} strokeWidth={1.5}/><strong>{item.label}</strong><span className="mk-answer-check">{sector===item.id&&<Check size={15}/>}</span></button>;})}
       {step===2&&investmentBudgets.map(item=><button type="button" key={item.id} className="mk-answer" aria-pressed={spending===item.id} onClick={()=>setSpending(item.id)}>{item.id==='unsure'?<CircleHelp size={23} strokeWidth={1.5}/>:<Wallet size={23} strokeWidth={1.5}/>}<span><strong>{item.label}</strong><small>{item.description}</small></span><span className="mk-answer-check">{spending===item.id&&<Check size={15}/>}</span></button>)}
      </div>
      <div className="mk-investment-actions"><button type="button" className="mk-investment-back" disabled={step===0} onClick={()=>go(step-1)}><ArrowLeft size={17}/>{tr("Indietro")}</button><button type="button" className="rf-button rf-button-dark" disabled={!ready} onClick={()=>go(step+1)}>{step===2?tr("Mostrami il piano"):tr("Continua")}<ArrowRight size={18}/></button></div>
      <p className="mk-selection-hint" role="status">{ready?tr("Puoi continuare. La scelta si può cambiare in qualsiasi momento."):tr("Scegli una risposta per continuare.")}</p>
     </motion.div>
     <aside className="mk-investment-aside"><div className="mk-planning-photo"><img src="/images/marketing/marketing-planning.webp" alt={tr("Calcolatrice rosa e campioni di colore su un tavolo, concept per pianificare il marketing")} width="1536" height="1024" loading="lazy"/><span>{tr("un piano,")}<br/>{tr("a misura tua.")}</span></div><div className="mk-aside-note"><span><Heart size={18}/></span><div><h4>{tr("Qui si parte dalle tue possibilità.")}</h4><p>{tr("Nessun pagamento. Nessun dato personale richiesto per vedere il piano. Solo un punto di partenza da valutare insieme.")}</p></div></div><p className="mk-photo-caption">{tr("Immagine di concept creata per RE: Flaxel.")}</p></aside>
    </div>:<div className="mk-investment-result">
     <div className="mk-proposal-intro"><span className="mk-proposal-stamp"><Check size={17}/>  {tr("ECCO DA DOVE PARTIRE")}</span><h3 ref={title} tabIndex={-1}>{bundle?<>{bundle.name}.<br/><em>{tr("Il tuo prossimo passo.")}</em></>:recommendation?.kind==='social'?<>{tr("Facciamo parlare")}<br/><em>{tr("i tuoi social.")}</em></>:<>{tr("Un progetto tuo.")}<br/><em>{tr("Lo costruiamo insieme.")}</em></>}</h3>{total!==undefined&&<p className="mk-result-quickprice"><strong>{money(total)}</strong><span>{tr("al mese · impegno")} {bundle?marketingMinimumMonths:months}  {tr("mesi")}</span></p>}<div className="mk-proposal-chips"><span>{chosenGoal?.label}</span><span>{chosenSector?.label}</span><span>{chosenBudget?.label}</span></div><p>{bundle?.description??(recommendation?.kind==='social'?tr("Se vuoi curare i social, puoi partire dai contenuti. La pubblicità resta una scelta da fare quando ti serve."):tr("Per questo investimento scegliamo insieme attività, canali e obiettivi. Prima ascoltiamo cosa ti serve, poi definiamo i costi."))}</p>
      <p className="mk-sector-idea">{chosenSector?.idea}</p><h4>{tr("Cosa facciamo per te")}</h4>
      <ul className="mk-proposal-includes">{(bundle?.includes??(recommendation?.kind==='social'?[tr("Da 4 a 6 contenuti al mese per Facebook e Instagram."),tr("Testi, impaginazione e calendario condiviso."),tr("Fino a 1 video breve con montaggio semplice, compreso nei contenuti."),tr("Un giro di revisioni, pubblicazione e riepilogo mensile.")]:[tr("Una conversazione sul tuo obiettivo e sulla tua attività."),tr("Una proposta con canali, attività e costi separati."),tr("Un piano da approvare prima di iniziare.")])).map(item=><li key={item}><Check size={17}/><span>{item}</span></li>)}</ul>
      {recommendation?.kind==='social'&&<div className="mk-social-term" role="group" aria-label={tr("Durata del piano social proposto")}><button type="button" aria-pressed={months===3} onClick={()=>setMonths(3)}>{tr("3 mesi · 200 €/mese")}</button><button type="button" aria-pressed={months===6} onClick={()=>setMonths(6)}>{tr("6 mesi · 180 €/mese")}</button></div>}
      <p className="mk-proposal-scope">{bundle?.scope??(recommendation?.kind==='social'?tr("Materiali forniti da te. Impegno ")+months+tr(" mesi, totale servizi ")+socialPrice*months+tr(" €. Pubblicità non inclusa."):tr("Durata, materiali e investimenti saranno indicati nel preventivo."))}</p>
      <button type="button" className="mk-revise" onClick={()=>go(0)}>{tr("Rivedi le tue risposte")} <ArrowLeft size={15}/></button>
     </div>
     <aside className="mk-investment-receipt" aria-label={tr("Riepilogo dei costi")}><p className="rf-eyebrow">{tr("IL TUO INVESTIMENTO MENSILE")}</p>{total!==undefined?<p className="mk-receipt-total"><strong>{money(total)}</strong><span>{tr("/mese")}</span></p>:<h4>{tr("Su misura.")}</h4>}<p>{bundle?tr("Contenuti e pubblicità, nello stesso piano."):recommendation?.kind==='social'?tr("Piano contenuti Presenza."):tr("Un preventivo costruito sul tuo progetto.")}</p>
      {total!==undefined&&<dl><div><dt>{tr("Il nostro lavoro")}</dt><dd>{money(bundle?.management??socialPrice)}</dd></div><div><dt>{tr("Pubblicità su Facebook e Instagram")}</dt><dd>{bundle?money(bundle.media):tr("Non prevista")}</dd></div><div className="mk-receipt-sum"><dt>{tr("Totale al mese")}</dt><dd>{money(total)}</dd></div></dl>}
      <MarketingCommitmentSummary selection={selection}/><p className="mk-receipt-note">{bundle?tr("La pubblicità si paga direttamente a Meta. Social e gestione della campagna sono già compresi nel nostro lavoro."):tr("Ti mostriamo le singole voci prima di iniziare.")}</p>
      <Link className="rf-button rf-button-dark" to={contact}>{tr("Mi interessa, parliamone")}<ArrowUpRight size={18}/></Link>
      <small>{tr("Proposta indicativa, senza impegno. Nessun acquisto da questa pagina.")}</small>
      {bundle&&<div className="mk-receipt-next"><MessageCircle size={19}/><p>{tr("Ci racconti la tua attività. Confermiamo zona, materiali ed eventuale attivazione. Il percorso parte da 3 mesi, con pagamento mensile.")}</p></div>}
     </aside>
     <p className="mk-investment-conditions">{tr("Eventuale IVA secondo il regime applicabile; oneri della piattaforma da verificare nell’account. Shooting, landing, montaggi complessi e gestione quotidiana dei messaggi da quotare a parte. Misuriamo le richieste durante la campagna; il numero di clienti non è garantito.")}</p>
     {bundle&&<InvestmentNumbers key={bundle.id} budget={bundle.media} total={bundleTotal(bundle)}/>}
     <details className="mk-bundle-comparison"><summary>{tr("Vuoi confrontare gli altri pacchetti?")}<ChevronDown size={18}/></summary><div className="mk-bundle-grid">{marketingBundles.map(item=><article key={item.id} className={bundle?.id===item.id?'is-current':''}><p>{item.name}</p><h4>{money(bundleTotal(item))}<small>{tr("/mese")}</small></h4><span>{item.contents}  {tr("contenuti + una campagna locale")}</span><p>{tr("Impegno")} {marketingMinimumMonths}  {tr("mesi · totale previsto")} {money(bundleTotal(item)*marketingMinimumMonths)}</p><p>{money(item.management)}  {tr("lavoro +")} {money(item.media)}  {tr("pubblicità")}</p><button type="button" onClick={()=>{setGoal(goal==='social'?'both':goal);setSpending(item.id==='inizia'?'350':item.id==='cresci'?'600':'900');setMonths(6);}}>{bundle?.id===item.id?tr("È il piano mostrato"):tr("Prova questo piano")}<ArrowRight size={16}/></button></article>)}</div><p>{tr("Pacchetti combinati con ambito definito, alternativi ai servizi singoli. Il piano Inizia è un pilota ridotto.")}</p></details>
    </div>}
    <div className="mk-human-help"><MessageCircle size={20}/><p>{tr("Preferisci parlarne con noi?")}<span>{tr("Ti aiutiamo a scegliere, anche senza completare le domande.")}</span></p><Link to={marketingRequestUrl({months:6,creative})}>{tr("Richiedi informazioni")}<ArrowUpRight size={17}/></Link></div>
   </div>
  </div>
 </section>;
}

function InvestmentNumbers({budget,total}:{budget:number;total:number}){
 const [cpl,setCpl]=useState('40');const [reachable,setReachable]=useState('60');const [closeRate,setClose]=useState('20');const [margin,setMargin]=useState('600');
 const read=(value:string,fallback:number,min:number,max:number)=>value.trim()!==''&&Number.isFinite(Number(value))?Math.min(max,Math.max(min,Number(value))):fallback;
 const cost=read(cpl,40,1,1000);const reach=read(reachable,60,0,100);const close=read(closeRate,20,0,100);const profit=read(margin,600,0,1000000);
 const scenarios=[{name:tr("Prudente"),factor:1.5},{name:tr("Intermedio"),factor:1},{name:tr("Favorevole"),factor:.625}].map(item=>({...item,cost:cost*item.factor,...modelAdResults({budget,cpl:cost*item.factor,reachable:reach,closeRate:close,margin:profit,total})}));
 const range=(key:'contacts'|'conversations'|'customers')=>figure(scenarios[0][key])+' – '+figure(scenarios[2][key]);
 return <details className="mk-investment-numbers"><summary><span><Calculator size={22}/><span><strong>{tr("Vuoi vedere anche i numeri?")}</strong><small>{tr("Apri una simulazione e cambia le ipotesi.")}</small></span></span><ChevronDown size={20}/></summary><div className="mk-numbers-content"><p className="mk-numbers-intro">{tr("Un esempio matematico per capire come si collegano richieste, conversazioni e costi. I valori iniziali sono ipotesi illustrative: puoi sostituirli con i dati delle tue campagne.")}</p><div className="mk-numbers-inputs"><label>{tr("Quanto costa ricevere una richiesta? (€)")}<input type="number" min={1} max={1000} value={cpl} onChange={event=>setCpl(event.target.value)} onBlur={()=>setCpl(String(cost))}/></label><label>{tr("Quanti contatti riusciamo a ricontattare? (%)")}<input type="number" min={0} max={100} value={reachable} onChange={event=>setReachable(event.target.value)} onBlur={()=>setReachable(String(reach))}/></label><label>{tr("Quante conversazioni diventano clienti? (%)")}<input type="number" min={0} max={100} value={closeRate} onChange={event=>setClose(event.target.value)} onBlur={()=>setClose(String(close))}/></label><label>{tr("Quanto ti resta per ogni nuovo cliente? (€)")}<input type="number" min={0} max={1000000} step={50} value={margin} onChange={event=>setMargin(event.target.value)} onBlur={()=>setMargin(String(profit))}/><small>{tr("Margine dopo i costi del lavoro, prima del marketing.")}</small></label></div><div className="mk-number-ranges" aria-live="polite"><div><span>{tr("Richieste teoriche")}</span><strong>{range('contacts')}</strong></div><div><span>{tr("Conversazioni teoriche")}</span><strong>{range('conversations')}</strong></div><div><span>{tr("Clienti teorici")}</span><strong>{range('customers')}</strong></div></div><p className="mk-numbers-context">{tr("Intervalli tra lo scenario prudente e quello favorevole, ottenuti variando il costo per richiesta. Le frazioni sono valori attesi matematici: non persone effettive o vendite promesse.")}</p><div className="mk-scenario-grid">{scenarios.map(item=><article key={item.name}><h4>{item.name}</h4><p>{preciseMoney(item.cost)}  {tr("per richiesta ipotizzata")}</p><dl><div><dt>{tr("Richieste")}</dt><dd>{figure(item.contacts)}</dd></div><div><dt>{tr("Conversazioni")}</dt><dd>{figure(item.conversations)}</dd></div><div><dt>{tr("Clienti teorici")}</dt><dd>{figure(item.customers)}</dd></div><div><dt>{tr("Margine meno marketing")}</dt><dd>{preciseMoney(item.balance)}</dd></div></dl></article>)}</div><p className="mk-numbers-context">{tr("Richieste = pubblicità ÷ costo per richiesta. Conversazioni = richieste × ricontattabilità; clienti = conversazioni × chiusura. Il saldo sottrae tutti i")} {money(total)}  {tr("mensili al margine ipotizzato, non al fatturato. Sono esclusi gli altri costi aziendali. Le conversazioni possono avvenire per telefono o messaggio.")}</p><button type="button" className="mk-revise" onClick={()=>{setCpl('40');setReachable('60');setClose('20');setMargin('600');}}>{tr("Ripristina le ipotesi")}<RotateCcw size={15}/></button></div></details>;
}
export function MarketingAtmosphere(){
 const icons=[Megaphone,Target,Camera,MessageCircle,ChartNoAxesCombined,Heart,UsersRound,Paintbrush,Megaphone,Camera,Target,Heart];
 return <div className="mk-atmosphere" aria-hidden="true">{icons.map((Icon,i)=><span key={i} className={'mk-background-icon mk-background-icon-'+i}><Icon strokeWidth={1.1}/></span>)}<svg className="mk-background-route" viewBox="0 0 1200 1500" preserveAspectRatio="none"><path d="M-20 40 C400 0 1400 240 1100 480 S-200 600 80 900 S1300 1200 1240 1450" fill="none"/></svg></div>;
}
