import { useState, type ReactNode } from 'react';
import {useSearchParams} from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {RebitesDepth,RebitesMotionToggle,RebitesProgress,useRebitesRotation} from '@/components/marketing/RebitesMotion';
import { Check, ChefHat, CirclePlay, ClipboardList, CreditCard, Gift, Globe2, LockKeyhole, MapPin, Palette, Smartphone, Store, UtensilsCrossed } from 'lucide-react';
import { Seo } from '@/components/Seo';
import {RebitesScreenshot,RebitesScreenshotProvider} from '@/components/marketing/RebitesScreenshots';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getLocale, translate as tr } from '@/i18n/core';
import { rebitesDemoPath, rebitesManagementUrl, rebitesTenantDomain } from '@/config/rebites';
import {RebitesTrialForm} from '@/components/marketing/RebitesTrialForm';
import {rebitesPlans,type RebitesPlanId} from '@/data/rebitesOffer';
import '@/styles/rebites.css';
import '@/styles/rebites-hero-clarity.css';

const views=[
  {id:'menu',label:'Il cliente',icon:Smartphone,image:'menu-desktop.webp',mobile:'configurator-mobile.webp',title:'Un menù che invita a scegliere.',copy:'Foto, varianti, ingredienti e abbinamenti. Il cliente compone il suo ordine dal telefono.',alt:'Menù cliente REBITES con prodotti, fotografie e categorie'},
  {id:'orders',label:'La cucina',icon:ChefHat,image:'orders-desktop.webp',mobile:'orders-mobile.webp',title:'Ogni comanda, al suo posto.',copy:'Nuovi, in preparazione e pronti. Quantità e note leggibili, anche dal telefono.',alt:'Coda REBITES con ordini nuovi, in preparazione e pronti'},
  {id:'catalog',label:'Il gestore',icon:Store,image:'catalog-desktop.webp',mobile:'menu-mobile.webp',title:'Il tuo locale. Le tue scelte.',copy:'Modifica prodotti, prezzi e disponibilità. Il sito usa lo stesso catalogo della gestione.',alt:'Gestione REBITES del catalogo, dei prezzi e della disponibilità'},
] as const;
const details=[
  {id:'menu',label:'Menù',icon:UtensilsCrossed,image:'catalog-desktop.webp',title:'Il menù cambia con te.',copy:'Parti dai prodotti, aggiungi le tue foto e scegli formati, extra e abbinamenti. Una bevanda esaurita si aggiorna anche nei menù combinati.',points:['Prodotti e menù componibili','Varianti, ingredienti e allergeni','Prezzi e disponibilità nello stesso posto']},
  {id:'orders',label:'Ordini',icon:ClipboardList,image:'orders-desktop.webp',title:'Dal primo ordine al ritiro.',copy:'Il cliente conferma dal sito del locale. La comanda arriva nella stessa gestione: accetti, prepari e segni pronta, con pagamento e preparazione tenuti separati.',points:['Coda compatta sul telefono','Note e richiami sugli ordini in attesa','Preparazione per quantità e confezionamento facoltativi']},
  {id:'identity',label:'Il locale',icon:Palette,image:'settings-desktop.webp',title:'Si riconosce che è tuo.',copy:'Nome, logo, colori, contatti e orari appartengono al tuo locale. La tua identità segue il cliente dal menù al ritiro.',points:['Logo, immagini e colore del locale','Turni, eccezioni e chiusure','Contatti e istruzioni per il ritiro']},
  {id:'payments',label:'Pagamenti',icon:CreditCard,image:'payments-desktop.webp',title:'Scegli come farti pagare.',copy:'Confronta i fornitori e configura il collegamento dalla gestione. Carta e wallet dipendono dal servizio scelto e dai metodi disponibili per il tuo account.',points:['Stripe, Mollie e PayPal predisposti','Differenze e requisiti visibili','Attivazione sul conto del locale da completare e collaudare']},
] as const;

function Reveal({children,className=''}:{children:ReactNode;className?:string}) {
  const reduced=useReducedMotion();
  return <motion.div className={className} initial={reduced?false:{y:18}} whileInView={{y:0}} viewport={{once:true,amount:.12}} transition={{duration:.65,ease:[.16,1,.3,1]}}>{children}</motion.div>;
}
export function RebitesMark(){return <span className="rb-wordmark"><UtensilsCrossed size={24} aria-hidden="true"/><span>{tr('RE')}<span>{tr('BITES')}</span></span></span>;}
function BrowserShot({image,alt,hero=false}:{image:string;alt:string;hero?:boolean}){return <div className={'rb-browser'+(hero?' is-hero':'')}><div className="rb-browser-chrome" aria-hidden="true"><i/><i/><i/><span>{tr('REBITES')} · {tr('Schermata della demo')}</span></div><RebitesScreenshot image={image} alt={alt} eager={hero}/></div>;}

const optionalCosts={
  "it": {
    "title": "Quanto costa partire, oltre al piano?",
    "intro": "0 € di nuovo hardware se hai già un dispositivo compatibile e una connessione Internet. Puoi usare il telefono, il tablet o il computer del locale.",
    "cards": [
      [
        "Tablet per la cucina",
        "130–195 € una tantum",
        "Circa 129–159 € per un tablet Wi‑Fi e 3–33 € per un supporto. Verifica alimentatore e cavo se non inclusi."
      ],
      [
        "TV o schermo aggiuntivo",
        "150–190 € con staffa",
        "Circa 240–280 € con montaggio professionale. Un eventuale dispositivo per aprire il gestionale sulla TV, cavi o lavori elettrici sono a parte. Verifica la compatibilità prima di acquistare."
      ],
      [
        "QR per il menù",
        "Stampa facoltativa",
        "Il QR può aprire il menù pubblico anche al banco o in vetrina. Esempio: 20 adesivi personalizzati a circa 23 € + IVA e spedizione. Gli ordini al tavolo sono ancora in arrivo."
      ]
    ],
    "payments": "Pagamenti online (facoltativi)",
    "paymentCopy": "Quando attivi il pagamento online, le tariffe del fornitore si aggiungono al piano ReBites. Esempio Stripe per una carta standard dello Spazio economico europeo: 1,5% + 0,25 € a pagamento riuscito. Su 8 € sono circa 0,37 €; 100 pagamenti online da 8 € fanno circa 37 €. Altre carte e configurazioni possono avere tariffe diverse. Al ritiro non si applica questa tariffa online; eventuali costi del tuo POS restano separati.",
    "link": "Tariffe Stripe",
    "note": "Stime di mercato, non un preventivo ReBites. Attrezzatura, stampa, spedizione e installazione si acquistano a parte; prezzi, disponibilità e IVA dipendono dal venditore."
  },
  "en": {
    "title": "What does it cost beyond the plan?",
    "intro": "€0 in new hardware if you already have a compatible device and internet access. You can use the shop’s phone, tablet or computer.",
    "cards": [
      [
        "Kitchen tablet",
        "€130–195 one-off",
        "Allow about €129–159 for a Wi-Fi tablet and €3–33 for a stand. Check whether a charger and cable are included."
      ],
      [
        "TV or extra screen",
        "€150–190 with a wall mount",
        "About €240–280 with professional installation. A device to run the dashboard on the TV, cables and electrical work may cost extra. Check compatibility before buying."
      ],
      [
        "Menu QR code",
        "Optional printing",
        "The QR can open the public menu at the counter or in the window. Example: 20 custom stickers at about €23 plus VAT and shipping. Table ordering is still coming."
      ]
    ],
    "payments": "Online payments (optional)",
    "paymentCopy": "If you enable online payments, provider fees are separate from the ReBites plan. Stripe example for a standard European Economic Area card: 1.5% + €0.25 per successful payment. That’s about €0.37 on €8, or €37 for 100 online payments of €8. Other cards and configurations can cost more or less. This online fee doesn’t apply at pickup; any fees on your own terminal are separate.",
    "link": "Stripe pricing",
    "note": "Market estimates, not a ReBites quote. Equipment, printing, shipping and installation are purchased separately; prices, availability and VAT depend on the seller."
  },
  "ro": {
    "title": "Cât costă să începi, pe lângă abonament?",
    "intro": "0 € pentru echipamente noi dacă ai deja un dispozitiv compatibil și acces la internet. Poți folosi telefonul, tableta sau calculatorul localului.",
    "cards": [
      [
        "Tabletă pentru bucătărie",
        "130–195 € o singură dată",
        "Aproximativ 129–159 € pentru o tabletă Wi-Fi și 3–33 € pentru un suport. Verifică dacă sunt incluse încărcătorul și cablul."
      ],
      [
        "Televizor sau ecran suplimentar",
        "150–190 € cu suport de perete",
        "Aproximativ 240–280 € cu montaj profesional. Un dispozitiv pentru afișarea panoului pe televizor, cablurile sau lucrările electrice pot costa suplimentar. Verifică compatibilitatea înainte să cumperi."
      ],
      [
        "Cod QR pentru meniu",
        "Imprimare opțională",
        "Codul QR poate deschide meniul public la tejghea sau în vitrină. Exemplu: 20 de autocolante personalizate, aproximativ 23 € plus TVA și livrare. Comenzile la masă nu sunt încă disponibile."
      ]
    ],
    "payments": "Plăți online (opționale)",
    "paymentCopy": "Dacă activezi plățile online, comisioanele furnizorului sunt separate de abonamentul ReBites. Exemplu Stripe pentru un card standard din Spațiul Economic European: 1,5% + 0,25 € per plată reușită. Aproximativ 0,37 € la 8 €, sau 37 € pentru 100 de plăți online de 8 €. Alte carduri sau configurații pot avea tarife diferite. Acest comision online nu se aplică la plata la ridicare; comisioanele terminalului tău se calculează separat.",
    "link": "Tarife Stripe",
    "note": "Estimări de piață, nu o ofertă ReBites. Echipamentele, imprimarea, livrarea și montajul se achiziționează separat; prețurile, disponibilitatea și TVA depind de vânzător."
  }
} as const;

function RebitesOptionalCosts(){
  const costs=optionalCosts[getLocale()];
  return <section className="rb-pricing rb-wrap" id="costi-opzionali" aria-labelledby="rb-optional-costs-title">
    <Reveal className="rb-section-heading">
      <h2 id="rb-optional-costs-title">{costs.title}</h2>
      <p>{costs.intro}</p>
    </Reveal>
    <div className="rb-flow-grid">
      {costs.cards.map(([title,price,description])=><Reveal key={title}>
        <h3>{title}</h3>
        <p><strong>{price}</strong></p>
        <p>{description}</p>
      </Reveal>)}
    </div>
    <Reveal className="rb-section-heading">
      <h3>{costs.payments}</h3>
      <p>{costs.paymentCopy}</p>
      <a className="rb-how-link" href="https://stripe.com/it/payments/pricing">{costs.link}</a>
    </Reveal>
    <p className="rb-pricing-terms">{costs.note}</p>
  </section>;
}

export function RebitesPage(){
  const [paused,setPaused]=useState(false),[imageOpen,setImageOpen]=useState(false);
  const reduced=useReducedMotion(),motionEnabled=!paused&&!imageOpen&&!reduced;
  const hero=useRebitesRotation(views.length,7000,paused||imageOpen);
  const daily=useRebitesRotation(details.length,8000,paused||imageOpen);
  const view=hero.active,detail=daily.active,setView=hero.select,setDetail=daily.select;
  const [offerPlan,setOfferPlan]=useState<RebitesPlanId>('lil-bites');
  const [params]=useSearchParams();
  const selected=views[view],feature=details[detail],demoHref=rebitesDemoPath(params.get('invito'));
  return <RebitesScreenshotProvider onOpenChange={setImageOpen}><div className={"rb-page"+(!motionEnabled?" rb-motion-off":"")}>
    <Seo title="REBITES — Menù, ordini e cucina collegati | RE: Flaxel" description="Il sito del tuo locale e la gestione degli ordini nello stesso flusso. Scopri REBITES, guarda le schermate del prodotto e prova la demo." path="/rebites" imagePath="/rebites/rebites-social.png"/>
    <div className="rb-product-bar rb-wrap"><a href="/rebites" aria-label="REBITES"><RebitesMark/></a><a href={rebitesManagementUrl} className="rb-login-link"><LockKeyhole size={17}/>{tr('Accedi al gestionale')}</a></div>
    <div className="rb-hero-demo" {...hero.interaction}><section className="rb-hero rb-wrap">
      <div className="rb-hero-copy"><span className="rb-eyebrow">{tr('PER KEBAB, PIZZERIE E FAST FOOD')}</span><h1>{tr('Il tuo menù.')}<br/>{tr('Gli ordini.')}<br/><em>{tr('Tutto collegato.')}</em></h1><p>{tr('Un sito con il tuo marchio. Gli ordini direttamente nella tua gestione. E più spazio per fare quello che sai fare meglio.')}</p><div className="rb-actions"><a className="rb-button rb-secondary" href={demoHref}><CirclePlay size={21}/>{tr('Prova la demo')}</a><a className="rb-button rb-primary" href="#prova-locale">{tr('Voglio provarlo nel mio locale')}</a></div><a className="rb-how-link" href="#come-funziona">{tr('Guarda come funziona')}</a><span className="rb-quiet">{tr('Prova libera. Dati di esempio. Nessun pagamento reale.')}</span></div>
      <div className="rb-hero-stage" ref={hero.ref}><div className="rb-stage-orbit" aria-hidden="true"/><div className="rb-stage-label"><UtensilsCrossed size={17}/><span>{tr('DAL TELEFONO ALLA CUCINA')}</span></div><RebitesDepth enabled={false} className="rb-hero-depth"><div className="rb-hero-media"><AnimatePresence initial={false} mode="wait"><motion.div className="rb-hero-slide" key={selected.id} initial={reduced?false:{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduced?0:.2}}><BrowserShot image={selected.image} alt={selected.alt} hero/><div className="rb-phone"><RebitesScreenshot image={selected.mobile} alt="Vista REBITES sul telefono" width={390} height={844} eager/></div></motion.div></AnimatePresence></div></RebitesDepth><div className="rb-stage-stamp"><Check size={19}/><span>{tr('Un solo flusso.')}<br/><strong>{tr('Il tuo locale.')}</strong></span></div></div>
    </section>
    <section className="rb-proof rb-wrap" aria-label={tr('Esplora le viste del prodotto')}><div className="rb-view-tabs" role="tablist" aria-label={tr('Viste REBITES')}>{views.map((item,index)=><button key={item.id} id={'rb-view-'+item.id} type="button" role="tab" aria-selected={view===index} aria-controls="rb-view-panel" onClick={()=>setView(index)} onKeyDown={event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?views.length-1:(view+(event.key==='ArrowRight'?1:-1)+views.length)%views.length;setView(next);document.getElementById('rb-view-'+views[next].id)?.focus();}}} tabIndex={view===index?0:-1}><item.icon size={22}/>{tr(item.label)}{view===index&&<RebitesProgress key={hero.revision} running={hero.running} seconds={7}/>}</button>)}</div><div id="rb-view-panel" role="tabpanel" aria-labelledby={'rb-view-'+selected.id}><div className="rb-copy-stack">{views.map((item,index)=><motion.div key={item.id} aria-hidden={view!==index} initial={false} animate={{opacity:view===index?1:0,y:reduced?0:view===index?0:8}} transition={{duration:reduced?0:.4}}><h2>{tr(item.title)}</h2><p>{tr(item.copy)}</p></motion.div>)}</div></div><p className="rb-caption">{tr('Schermate autentiche del prodotto. Locale e ordini dimostrativi.')}<br/><span className="rb-shot-hint">{tr('Tocca una schermata per ingrandirla.')}</span></p><RebitesMotionToggle paused={paused} onToggle={()=>setPaused(value=>!value)}/></section></div>
    <section className="rb-flow" id="come-funziona"><div className="rb-wrap"><Reveal className="rb-section-heading"><span className="rb-eyebrow">{tr('DUE LATI. LO STESSO ORDINE.')}</span><h2>{tr('Il cliente sceglie.')}<br/><em>{tr('La cucina sa cosa fare.')}</em></h2><p>{tr('Il sito del locale e il gestionale leggono gli stessi dati. Non ricopi gli ordini da un posto all’altro.')}</p></Reveal><div className="rb-flow-grid"><Reveal><div className="rb-flow-icon"><Smartphone/></div><h3>{tr('Si parte dal tuo menù.')}</h3><p>{tr('Il cliente apre il link, sceglie i prodotti e personalizza il suo ordine.')}</p></Reveal><Reveal><div className="rb-flow-icon"><ClipboardList/></div><h3>{tr('La comanda arriva.')}</h3><p>{tr('Prodotti, quantità, ingredienti e note compaiono nella tua coda ordini.')}</p></Reveal><Reveal><div className="rb-flow-icon"><ChefHat/></div><h3>{tr('Prepari e aggiorni.')}</h3><p>{tr('Tu lavori dalla gestione. Il cliente ritrova lo stato del suo ordine.')}</p></Reveal></div><div className="rb-mobile-pair"><RebitesScreenshot image="configurator-mobile.webp" alt="Ingredienti e personalizzazione dal telefono" width={390} height={844}/><div className="rb-flow-connection" aria-hidden="true"><span/><Check/><span/></div><RebitesScreenshot image="orders-mobile.webp" alt="Comande leggibili dal telefono della cucina" width={390} height={844}/></div></div></section>
    <section className="rb-features rb-wrap" id="funzioni"><Reveal className="rb-section-heading"><span className="rb-eyebrow">{tr('IL LAVORO DI OGNI GIORNO, FATTO MEGLIO')}</span><h2>{tr('Meno cose sparse.')}<br/><em>{tr('Più controllo, davvero.')}</em></h2></Reveal><div className="rb-feature-layout" ref={daily.ref} {...daily.interaction}><div className="rb-feature-picker"><div className="rb-feature-tabs" role="tablist" aria-label={tr('Funzioni REBITES')}>{details.map((item,index)=><button type="button" key={item.id} id={'rb-feature-'+item.id} role="tab" aria-selected={detail===index} aria-controls="rb-feature-panel" onClick={()=>setDetail(index)} tabIndex={detail===index?0:-1} onKeyDown={event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?details.length-1:(detail+(event.key==='ArrowRight'?1:-1)+details.length)%details.length;setDetail(next);document.getElementById('rb-feature-'+details[next].id)?.focus();}}}><item.icon size={22}/>{tr(item.label)}{detail===index&&<RebitesProgress key={daily.revision} running={daily.running} seconds={8}/>}</button>)}</div><div id="rb-feature-panel" role="tabpanel" aria-labelledby={'rb-feature-'+feature.id}><div className="rb-copy-stack">{details.map((item,index)=><motion.div key={item.id} aria-hidden={detail!==index} initial={false} animate={{opacity:detail===index?1:0,y:reduced?0:detail===index?0:10}} transition={{duration:reduced?0:.45}}><h3>{tr(item.title)}</h3><p>{tr(item.copy)}</p><ul>{item.points.map(point=><li key={point}><Check size={17}/>{tr(point)}</li>)}</ul></motion.div>)}</div></div><RebitesMotionToggle paused={paused} onToggle={()=>setPaused(value=>!value)}/></div><RebitesDepth enabled={motionEnabled} className="rb-feature-depth"><div className="rb-feature-media"><AnimatePresence initial={false}><motion.div key={feature.id} initial={reduced?false:{opacity:0,y:12,rotateX:2}} animate={{opacity:1,y:0,rotateX:0}} exit={{opacity:0}} transition={{duration:reduced?0:.7,ease:[.16,1,.3,1]}}><BrowserShot image={feature.image} alt={feature.title}/></motion.div></AnimatePresence></div></RebitesDepth></div><div className="rb-client-strip"><Gift size={36}/><div><h3>{tr('Un buon motivo per tornare.')}</h3><p>{tr('Profilo, ordini passati, preferiti, promozioni e punti fedeltà: il gestore sceglie cosa attivare. Gli inviti ai locali hanno regole e verifiche separate.')}</p></div><a href={rebitesDemoPath(params.get('invito'),true)} className="rb-button rb-secondary">{tr('Scopri la collaborazione')}</a></div></section>
    <section className="rb-domain"><div className="rb-wrap rb-domain-grid"><Reveal><span className="rb-eyebrow">{tr('IL TUO NOME. IL TUO INDIRIZZO.')}</span><h2>{tr('Il menù è tuo.')}<br/><em>{tr('Anche il link.')}</em></h2><p>{tr('Ogni locale ha il proprio sito. Condividi il link sui social, nella scheda Google Maps e con chi viene a mangiare da te.')}</p><ul><li><Globe2 size={21}/>{tr('Un indirizzo dedicato al tuo locale')}</li><li><MapPin size={21}/>{tr('Il link da aggiungere a Google Maps')}</li><li><LockKeyhole size={21}/>{tr('Gestione riservata, separata dal menù')}</li></ul></Reveal><Reveal className="rb-domain-visual"><div className="rb-address"><LockKeyhole size={15}/><span><b>{tr('nomeazienda')}</b>{'.'+rebitesTenantDomain}</span></div><RebitesScreenshot image="menu-mobile.webp" alt="Il menù pubblico del locale sul telefono" width={390} height={844}/><span className="rb-domain-note">{tr('Esempio di indirizzo assegnato all’attivazione.')}</span></Reveal></div></section>
    <section className="rb-pricing rb-wrap" id="prezzi"><Reveal className="rb-section-heading"><span className="rb-eyebrow">{tr('UN PIANO PER IL TUO LOCALE')}</span><h2>{tr('Parti dall’asporto.')}<br/><em>{tr('La sala è il prossimo passo.')}</em></h2><p>{tr('Due proposte, una differenza chiara: ordini da portare via, oppure anche al tavolo quando il servizio sarà disponibile.')}</p></Reveal><div className="rb-plan-grid">{rebitesPlans.map(plan=><article className={'rb-plan-card '+(plan.id==='lil-bites'?'is-takeaway':'is-dine-in')} key={plan.id} aria-labelledby={'rb-plan-'+plan.id}><header><span className="rb-plan-kind">{tr(plan.id==='lil-bites'?'Asporto':'Asporto + sala')}</span><h3 id={'rb-plan-'+plan.id}>{plan.name}</h3><p>{tr(plan.id==='lil-bites'?'Ricevi ordini d’asporto dal sito del tuo locale.':'Tutto Lil Bites, più gli ordini al tavolo in arrivo.')}</p></header><div className="rb-plan-price"><strong>{plan.monthlyCents/100} €</strong><span>/{tr('mese')}</span></div><p className="rb-plan-setup"><b>{plan.setupCents/100} €</b> {tr('di attivazione una tantum')}</p><ul>{(plan.id==='lil-bites'?['Sito con il nome e il menù del locale','Ordini d’asporto e orari di ritiro','Comande in cucina e stato dell’ordine','Gestione di prodotti, prezzi e disponibilità']:['Tutto quello che include Lil Bites']).map(point=><li key={point}><Check size={18}/><span>{tr(point)}</span></li>)}{plan.tableOrders==='planned'&&<><li className="rb-plan-upcoming"><UtensilsCrossed size={18}/><span>{tr('Ordini al tavolo')}<small>{tr('In arrivo')}</small></span></li><li className="rb-plan-upcoming"><Smartphone size={18}/><span>{tr('Menù dal QR del tavolo')}<small>{tr('In arrivo')}</small></span></li></>}</ul>{plan.tableOrders==='planned'&&<p className="rb-plan-note">{tr('Il servizio al tavolo non è ancora disponibile. La demo attuale mostra l’asporto.')}</p>}<a className={'rb-button '+(plan.id==='lil-bites'?'rb-primary':'rb-secondary')} href="#prova-locale" onClick={()=>setOfferPlan(plan.id)}>{tr(plan.id==='lil-bites'?'Voglio provare Lil Bites':'Mi interessa ReBites')}</a></article>)}</div><p className="rb-pricing-terms">{tr('Inclusioni, IVA e condizioni vengono specificate nella proposta. Nessun addebito da questa pagina.')}</p></section>
    <RebitesOptionalCosts/>
    <RebitesTrialForm plan={offerPlan} onPlan={setOfferPlan}/>
    <section className="rb-access rb-wrap" id="accesso"><div><span className="rb-eyebrow">{tr('HAI GIÀ REBITES?')}</span><h2>{tr('Bentornato al lavoro.')}</h2><p>{tr('Accedi a REBITES per gestire il tuo locale.')}</p></div><div className="rb-access-entry"><a href={rebitesManagementUrl} className="rb-button rb-dark"><LockKeyhole size={19}/>{tr('Accedi al gestionale')}</a><small>{rebitesTenantDomain}</small></div></section>
    <section className="rb-closing"><div className="rb-wrap"><RebitesMark/><h2>{tr('Prima di decidere,')}<br/><em>{tr('mettici le mani.')}</em></h2><p>{tr('Fai un ordine di prova. Guardalo in cucina. Cambia il menù. Poi ricomincia.')}</p><a className="rb-button rb-primary" href={demoHref}><CirclePlay size={22}/>{tr('Entra nella demo')}</a><small>{tr('La demo si ripristina. Il tuo prossimo locale comincia da qui.')}</small></div></section>
  </div></RebitesScreenshotProvider>;
}
