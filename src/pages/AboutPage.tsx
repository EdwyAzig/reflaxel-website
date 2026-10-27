// i18n: explicit source copy
import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Code2, Heart, Megaphone, Monitor, MoveUpRight, Users, BookOpen, Handshake, Home, Sprout, Pause, Play, Plus } from 'lucide-react';
import { Seo } from '@/components/Seo';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { translate as tr } from '@/i18n/core';
import '@/styles/about.css';

const title = 'Il nostro scopo e le persone — RE: Flaxel';
const description = 'Siamo Rachel e Flavio, cugini e cofondatori di RE: Flaxel. Marketing, siti web e software, con una visione di crescita che mette al centro le persone.';

const founders = [
  {
    name: 'Rachel', width: 1254, height: 1254, image: '/images/team/rachel-anime-hd.webp', theme: 'rachel', icon: Megaphone,
    role: tr('Cofondatrice · Marketing e strategia'),
    line: tr('Prima le persone. Poi il messaggio giusto.'),
    experience: tr('Dall’Inghilterra al tuo prossimo cliente.'),
    paragraphs: [
      tr('Rachel ha studiato in Inghilterra e ha lavorato per circa due anni in TK Maxx. Un’esperienza sul campo che le ha insegnato a osservare ciò che spesso passa inosservato: come le persone scelgono, cosa si aspettano da un’attività e cosa le fa fermare, fidarsi e acquistare.'),
      tr('Dalla disposizione dei prodotti alla presentazione di un’offerta, ha imparato quanto ogni dettaglio possa influenzare l’esperienza del cliente. Oggi porta questa sensibilità nel marketing: posizionamento, contenuti e strategie costruiti intorno a persone reali.'),
      tr('Ha già affiancato diverse aziende nella loro comunicazione, trasformando l’ascolto del pubblico in scelte creative e commerciali mirate. Il suo approccio unisce cura, strategia e attenzione a ciò che funziona per ogni singola attività.'),
    ],
    skills: [tr('Strategia di marketing'), tr('Comportamento del cliente'), tr('Contenuti e posizionamento')],
    href: '/marketing', cta: tr('Il marketing, a modo nostro'),
  },
  {
    name: 'Flavio', width: 736, height: 1057, image: '/images/team/flavio-anime.webp', theme: 'flavio', icon: Code2,
    role: tr('Cofondatore · Software e siti web'),
    line: tr('Capire il lavoro. Poi farlo funzionare meglio.'),
    experience: tr('Dalla produzione ai sistemi digitali.'),
    paragraphs: [
      tr('Flavio ha lavorato per due anni nella produzione e successivamente in uno showroom. Ha conosciuto da vicino la vendita, il rapporto con clienti e fornitori e tutti quei passaggi operativi che possono rendere una giornata semplice oppure complicarla.'),
      tr('Da questa esperienza è nato un gestionale per l’azienda: uno strumento costruito sui problemi reali, che ha permesso di ridurre le attività manuali fino a tre ore al giorno e di organizzare meglio informazioni, vendite e lavoro quotidiano.'),
      tr('Oggi sviluppa software e siti web con lo stesso metodo: capire prima come lavora un’attività, poi costruire ciò che le serve davvero. Tecnologia chiara, processi collegati e meno tempo perso tra un passaggio e l’altro.'),
    ],
    skills: [tr('Sviluppo software'), tr('Siti web ed e-commerce'), tr('Processi e automazioni')],
    href: '/software', cta: tr('La tecnologia, dalla parte di chi lavora'),
  },
];

const roadmap = [
  { icon: Heart, title: tr('Cominciare da vicino'), text: tr('Avviare piccole iniziative di sostegno e volontariato, ascoltando i bisogni delle persone e del territorio.') },
  { icon: BookOpen, title: tr('Aprire una possibilità'), text: tr('Creare opportunità di formazione e inserimento lavorativo all’interno delle nostre attività.') },
  { icon: Handshake, title: tr('Allargare la rete'), text: tr('Coinvolgere altre aziende per costruire insieme nuovi percorsi professionali e opportunità concrete.') },
  { icon: Home, title: tr('Dare spazio a un nuovo inizio'), text: tr('Contribuire a soluzioni abitative dignitose e stabili e a percorsi verso l’autonomia per persone e famiglie in difficoltà.') },
  { icon: Sprout, title: tr('Costruire appartenenza'), text: tr('Nel lungo periodo, contribuire a comunità dove persone e famiglie possano trovare stabilità, educazione e appartenenza.') },
];

function FounderPortrait({ founder, index }: { founder: typeof founders[number]; index: number }) {
  const reduced = useReducedMotion();
  return <motion.figure className={`rf-founder-print rf-founder-print--${founder.theme}`}
    animate={reduced ? undefined : { y: [0, index ? -8 : 8, 0] }}
    transition={{ duration: 6.5 + index, repeat: Infinity, ease: 'easeInOut' }}
    whileHover={reduced ? undefined : { rotate: 0, scale: 1.025 }}>
    <div className="rf-founder-print-image"><img src={founder.image} alt={tr('Avatar illustrato di')+' '+founder.name} width={founder.width} height={founder.height} fetchPriority="high" /></div>
    <figcaption><strong>{founder.name}</strong><founder.icon size={21} strokeWidth={1.4} /><span>{founder.role}</span></figcaption>
  </motion.figure>;
}

const visionStages = [
  { label: tr('Il lavoro di oggi'), icon: Code2, title: tr('Costruiamo qualcosa che serve.'), text: tr('Siti, marketing e software che aiutano le attività a lavorare meglio. È da qui che cominciamo.'), note: tr('COMPETENZE → VALORE') },
  { label: tr('La crescita'), icon: Sprout, title: tr('Crescere ci dà più possibilità.'), text: tr('Più solidità, nuove competenze e una rete di aziende. Le basi per trasformare la nostra visione in iniziative concrete.'), note: tr('VALORE → POSSIBILITÀ') },
  { label: tr('Le opportunità per gli altri'), icon: Heart, title: tr('Una seconda possibilità, per davvero.'), text: tr('Nel tempo: formazione, lavoro e percorsi verso una casa e l’autonomia. Per aiutare chi è in difficoltà a ricominciare.'), note: tr('POSSIBILITÀ → NUOVI INIZI') },
];

function VisionStory() {
  const reduced = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const visible = useInView(container, { amount: .3 });
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const stage = visionStages[active];
  const Icon = stage.icon;
  useEffect(() => {
    if (reduced || paused || !visible) return;
    const timer = window.setTimeout(() => { if (!document.hidden) setActive(value => (value + 1) % visionStages.length); }, 6000);
    return () => window.clearTimeout(timer);
  }, [active, paused, reduced, visible]);
  return <div ref={container} className="rf-vision-story">
    <div className="rf-vision-stage-tabs" aria-label={tr('Il percorso della nostra visione')}>
      {visionStages.map((item,index)=><button type="button" key={item.label} aria-pressed={active===index} onClick={()=>{setActive(index);setPaused(true);}}><span>{String(index+1).padStart(2,'0')}</span>{item.label}<i aria-hidden="true"/></button>)}
    </div>
    <div className="rf-vision-stage">
      <div className="rf-vision-diagram" aria-hidden="true">
        <svg className="rf-vision-path" viewBox="0 0 400 160"><path d="M45 112C105 112 100 42 195 42S280 112 355 112"/><motion.path d="M45 112C105 112 100 42 195 42S280 112 355 112" initial={{pathLength:0}} animate={{pathLength: visible ? [0.15,.57,1][active] : 0}} transition={{duration:reduced?0:1.5,ease:'easeInOut'}}/></svg>
        {visionStages.map((item,index)=><motion.span key={item.label} className={`rf-vision-node rf-vision-node--${index} ${active===index?'is-active':''}`} animate={reduced?undefined:{scale:active===index?1.15:1,y:active===index?-4:0}} transition={{type:'spring',stiffness:150,damping:14}}><item.icon size={26} strokeWidth={1.3}/></motion.span>)}
        <span className="rf-vision-diagram-note">{stage.note}</span>
      </div>
      <div className="rf-vision-stage-copy"><AnimatePresence mode="wait" initial={false}><motion.div key={active} initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:-8}} transition={{duration:.25}}><span className="rf-vision-stage-count"><Icon size={14}/>{String(active+1).padStart(2,'0')} / 03</span><h3>{stage.title}</h3><p>{stage.text}</p></motion.div></AnimatePresence></div>
    </div>
    <div className="rf-vision-stage-footer"><p>{tr('Questa è la direzione. Le iniziative sociali sono ancora da costruire.')}</p>{!reduced&&<button type="button" onClick={()=>setPaused(!paused)} aria-label={paused?tr('Riprendi il racconto animato'):tr('Metti in pausa il racconto animato')}>{paused?<Play size={13}/>:<Pause size={13}/>}<span>{paused?tr('Riprendi'):tr('Pausa')}</span></button>}</div>
  </div>;
}

export function AboutPage() {
  return <div className="rf-site rf-about">
    <Seo title={title} description={description} path="/chi-siamo" />
    <section className="rf-wrap rf-about-hero" aria-labelledby="about-title">
      <div className="rf-about-intro">
        <span className="rf-eyebrow"><span className="rf-status-dot" />{tr('LE PERSONE, PRIMA DI TUTTO.')}</span>
        <div className="rf-about-family"><Users size={15} />{tr('Rachel + Flavio. Cugini e cofondatori.')}</div>
        <h1 id="about-title">{tr('Due cugini.')}<br />{tr('Un’idea di')}<br /><em>{tr('futuro, insieme.')}</em></h1>
        <p className="rf-hero-description">{tr('Una mente per il marketing, una per la tecnologia. La stessa voglia di costruire qualcosa che faccia bene alle attività. E, nel tempo, alle persone.')}</p>
        <div className="rf-hero-actions"><a className="rf-button rf-button-dark" href="#team">{tr('Piacere, siamo noi')}<ArrowDown size={17} /></a><a className="rf-text-link" href="#visione">{tr('Quello in cui crediamo')}<ArrowUpRight size={17} /></a></div>
      </div>
      <div className="rf-about-portraits">
        <div className="rf-about-orbit" aria-hidden="true" /><div className="rf-about-orbit rf-about-orbit--two" aria-hidden="true" />
        {founders.map((founder, index) => <FounderPortrait key={founder.name} founder={founder} index={index} />)}
        <span className="rf-about-note">{tr('Una famiglia. Due prospettive.')}<svg viewBox="0 0 90 42" aria-hidden="true"><path d="M4 6Q75 1 76 34m-9-8 9 9 9-11" /></svg></span>
        <span className="rf-about-plus" aria-hidden="true">+</span>
        <span className="rf-about-photo-caption">RE: FLAXEL / {tr('IL NOSTRO PUNTO DI PARTENZA')}</span>
      </div>
    </section>

    <nav className="rf-wrap rf-about-index" aria-label={tr('In questa pagina')}>
      <a href="#lavoro"><span>01</span>{tr('Il nostro lavoro')}<ArrowDown size={15} /></a>
      <a href="#team"><span>↗</span>{tr('Le persone')}<ArrowDown size={15} /></a>
      <a href="#visione"><span>02</span>{tr('La nostra visione')}<ArrowDown size={15} /></a>
      <a href="#impegno"><span>03</span>{tr('Il futuro che immaginiamo')}<ArrowDown size={15} /></a>
    </nav>

    <section id="lavoro" className="rf-wrap rf-about-work">
      <ScrollReveal><span className="rf-eyebrow">{tr('01 / COSA FACCIAMO')}</span><div className="rf-about-section-head"><h2>{tr('Il nostro lavoro.')}<br /><em>{tr('Far crescere il tuo.')}</em></h2><p>{tr('Sviluppiamo software, siti web e sistemi digitali per aiutare le aziende a lavorare meglio. Con il marketing li portiamo alle persone giuste. Ogni pezzo ha più valore quando lavora insieme agli altri.')}</p></div></ScrollReveal>
      <div className="rf-about-service-row">
        {[{icon: Monitor, title: tr('Una presenza che ti rappresenta'), label: tr('Siti web'), href:'/siti-web'}, {icon: Megaphone, title: tr('Un messaggio che trova le persone'), label: 'Marketing', href:'/marketing'}, {icon: Code2, title: tr('Un sistema che semplifica il lavoro'), label:'Software', href:'/software'}].map((item,index)=><ScrollReveal key={item.href} delay={index*.08}><Link to={item.href}><item.icon size={27} strokeWidth={1.3}/><span>{item.label}</span><h3>{item.title}</h3><ArrowUpRight size={23}/></Link></ScrollReveal>)}
      </div>
    </section>

    <section id="team" className="rf-about-team">
      <div className="rf-wrap">
        <ScrollReveal><div className="rf-about-section-head"><div><span className="rf-eyebrow">{tr('DIETRO IL NOME, NOI.')}</span><h2>{tr('La fiducia comincia')}<br /><em>{tr('da chi c’è dall’altra parte.')}</em></h2></div><div className="rf-about-team-intro"><p>{tr('Siamo cugini, prima ancora che soci. Ci uniscono un legame di famiglia, competenze diverse e l’idea che un buon progetto cominci ascoltando davvero.')}</p><small>{tr('Persone vere. Avatar illustrati.')}</small></div></div></ScrollReveal>
        <div className="rf-founder-bios">{founders.map(founder=><ScrollReveal key={founder.name}><article className={`rf-founder-bio rf-founder-bio--${founder.theme}`}>
          <div className="rf-founder-bio-visual"><span className="rf-founder-monogram" aria-hidden="true">{founder.name.charAt(0)}.</span><img src={founder.image} alt={tr('Avatar illustrato di')+' '+founder.name} width={founder.width} height={founder.height} loading="lazy" /><div><founder.icon size={20}/><span>{founder.experience}</span></div></div>
          <div className="rf-founder-bio-copy"><span className="rf-eyebrow">{founder.role}</span><h3>{founder.name}<span>.</span></h3><p className="rf-founder-line">{founder.line}</p>{founder.paragraphs.map(p=><p key={p}>{p}</p>)}<ul className="rf-founder-skills">{founder.skills.map(skill=><li key={skill}>{skill}</li>)}</ul><Link to={founder.href} className="rf-text-link">{founder.cta}<ArrowUpRight size={16}/></Link></div>
        </article></ScrollReveal>)}</div>
        <p className="rf-about-case-note">{tr('Il risparmio di tempo descritto riguarda il progetto realizzato da Flavio in quella specifica azienda; i risultati dipendono dai processi di partenza e dalla soluzione adottata.')}</p>
      </div>
    </section>

    <section id="visione" className="rf-about-vision">
      <div className="rf-wrap"><ScrollReveal><span className="rf-eyebrow">{tr('02 / PERCHÉ CRESCIAMO')}</span><p className="rf-about-vision-brand">{'RE: FLAXEL | EDO INDUSTRIES'}</p><h2>{tr('Non vogliamo soltanto')}<br />{tr('costruire il nostro futuro.')}<br /><em>{tr('Vogliamo aiutare gli altri')}<br />{tr('a ricostruire il proprio.')}</em></h2><p className="rf-about-vision-signoff">{tr('Innovazione, crescita e responsabilità. Un’impresa con uno scopo che va oltre il business.')}</p></ScrollReveal>
        <ScrollReveal><VisionStory/></ScrollReveal>
        <div className="rf-vision-roots"><Heart size={19} strokeWidth={1.4}/><p>{tr('Le nostre radici sono cristiane. La dignità, il servizio e l’amore verso il prossimo sono per tutti, senza distinzioni.')}</p></div>
        <details className="rf-vision-details"><summary>{tr('Leggi la visione completa')}<Plus size={19} aria-hidden="true"/></summary><div className="rf-about-vision-story"><div><h3>{tr('Crescere per costruire')}<br /><em>{tr('un futuro migliore.')}</em></h3><div className="rf-about-values"><Heart size={25} strokeWidth={1.2}/><p>{tr('Amore verso il prossimo. Responsabilità. Servizio. Dignità umana.')}</p></div></div><div className="rf-about-prose">
          <p>{tr('Crediamo che il successo di un’azienda non si misuri soltanto dai risultati economici, ma anche dal valore che riesce a lasciare nella vita delle persone.')}</p>
          <p>{tr('RE: Flaxel nasce per costruire, innovare e crescere. Vogliamo che una parte del valore generato dal nostro lavoro possa, nel tempo, trasformarsi in nuove opportunità per chi ne ha più bisogno.')}</p>
          <p>{tr('Il nostro sogno è contribuire a un futuro in cui sempre meno persone siano costrette a vivere per strada, senza una casa, un lavoro o qualcuno disposto a offrire loro una seconda possibilità.')}</p>
          <p><strong>{tr('Aiutare a ricominciare, ritrovare la propria indipendenza e costruire il proprio futuro.')}</strong></p>
          <p>{tr('Questa visione affonda le radici nei nostri valori cristiani: amore verso il prossimo, responsabilità, servizio e rispetto della dignità umana. Vogliamo tradurli in azioni concrete, a beneficio di tutti, senza distinzioni.')}</p>
          <p>{tr('Un progetto così richiede tempo, risorse, esperienza e collaborazione. Siamo soltanto all’inizio: ogni cliente, ogni lavoro completato e ogni traguardo potranno aiutarci ad avvicinarci a questa direzione.')}</p>
        </div></div></details>
      </div>
    </section>

    <section id="impegno" className="rf-wrap rf-about-roadmap">
      <ScrollReveal><div className="rf-about-section-head"><div><span className="rf-eyebrow">{tr('03 / DOVE VOGLIAMO ARRIVARE')}</span><h2>{tr('Un passo alla volta.')}<br /><em>{tr('Con una direzione chiara.')}</em></h2></div><p>{tr('Il nostro impegno per il futuro: una roadmap di lungo periodo, non risultati già raggiunti. Le iniziative prenderanno forma con la crescita dell’azienda, le risorse disponibili e le collaborazioni che costruiremo.')}</p></div></ScrollReveal>
      <ol className="rf-about-roadmap-list">{roadmap.map((step,index)=><li key={step.title}><ScrollReveal><div className="rf-about-step"><span className="rf-about-step-number">{String(index+1).padStart(2,'0')}</span><span className="rf-about-step-icon"><step.icon size={24} strokeWidth={1.3}/></span><h3>{step.title}</h3><p>{step.text}</p><MoveUpRight size={20} aria-hidden="true"/></div></ScrollReveal></li>)}</ol>
      <div className="rf-about-promise"><Sprout size={26} strokeWidth={1.3}/><div><strong>{tr('Una direzione, con trasparenza.')}</strong><p>{tr('Questi sono obiettivi che intendiamo sviluppare nel tempo. Non sono iniziative già attive e non è prevista una quota fissa di ogni acquisto destinata a donazioni. Quando nasceranno progetti concreti, ne racconteremo modalità, risorse e progressi.')}</p></div></div>
    </section>

    <section className="rf-about-outro"><div className="rf-wrap"><ScrollReveal><span className="rf-eyebrow">{tr('IL PROSSIMO PEZZO DI STORIA')}</span><h2>{tr('Il tuo progetto.')}<br /><em>{tr('La nostra prossima cosa bella.')}</em></h2><p>{tr('Cominciamo da ciò che vuoi costruire. Ci mettiamo ascolto, idee e le competenze di entrambi.')}</p><Link to="/#contatti" className="rf-button rf-button-dark">{tr('Parliamone insieme')}<ArrowUpRight size={18}/></Link></ScrollReveal><p className="rf-about-last-word">{tr('Il vero successo sarà anche ciò che altri potranno ricostruire nella propria vita.')}</p></div></section>
  </div>;
}
