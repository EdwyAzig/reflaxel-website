// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeEuro,
  Check,
  Megaphone,
  Settings2,
  Sparkles,
  Target,
} from 'lucide-react';
import { Seo } from '@/components/Seo';
import { ServiceLinks } from '@/components/marketing/ServiceLinks';
import { ProjectCta } from '@/components/marketing/ProjectCta';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const blueprint = [
  {
    number: '01', icon: Target, title: tr("Mettiamo a fuoco l’idea"),
    text: tr("Per chi è, quale problema risolve e perché dovrebbe essere scelta. Togliamo il rumore e troviamo il cuore del progetto."),
    output: tr("Posizionamento · offerta · priorità"),
  },
  {
    number: '02', icon: BadgeEuro, title: tr("Facciamo parlare i numeri"),
    text: tr("Stimiamo costi, ricavi, risorse e tempi. Decidiamo cosa serve subito e cosa può arrivare dopo, senza costruire tutto al buio."),
    output: tr("Budget · fasi · sostenibilità"),
  },
  {
    number: '03', icon: Settings2, title: tr("Costruiamo il sistema"),
    text: tr("Brand, sito, prenotazioni, pagamenti, gestionale e automazioni: realizziamo i pezzi e li facciamo lavorare insieme."),
    output: tr("Identità · tecnologia · operatività"),
  },
  {
    number: '04', icon: Megaphone, title: tr("Lo portiamo sul mercato"),
    text: tr("Prepariamo il lancio, raccontiamo l’offerta e misuriamo cosa succede. Poi miglioriamo il progetto mentre cresce."),
    output: tr("Lancio · marketing · crescita"),
  },
] as const;

const ideaLabStages = [
  {
    eyebrow: tr("01 / L’INTUIZIONE"),
    title: tr("Una frase ancora tutta da costruire."),
    lead: tr("«Vorrei far scoprire la Liguria in Vespa.»"),
    text: tr("Non partiamo dal logo o dal sito. Prima capiamo cosa c’è davvero dentro quell’idea, per chi può avere valore e perché dovrebbe esistere."),
  },
  {
    eyebrow: tr("02 / L’OFFERTA"),
    title: tr("L’idea diventa qualcosa che si può scegliere."),
    lead: tr("Non solo noleggio. Una giornata già immaginata."),
    text: tr("Costruiamo prodotti comprensibili: una Vespa essenziale, un giro con tappe e sapori, oppure un’esperienza completa. Ogni opzione ha un valore preciso."),
  },
  {
    eyebrow: tr("03 / L’ESPERIENZA"),
    title: tr("Vediamo il progetto con gli occhi del cliente."),
    lead: tr("Scopre. Compone. Prenota. Parte."),
    text: tr("Disegniamo il percorso prima della tecnologia: cosa vede una persona, cosa sceglie, quali dubbi ha e cosa deve succedere perché dica sì."),
  },
  {
    eyebrow: tr("04 / IL SISTEMA"),
    title: tr("Dietro la magia, tutto deve funzionare."),
    lead: tr("Sito, prenotazioni, pagamenti e gestione parlano tra loro."),
    text: tr("Trasformiamo l’esperienza in un sistema operativo: disponibilità dei mezzi, pacchetti, assistenza, contenuti GPS, automazioni e campagne."),
  },
  {
    eyebrow: tr("05 / I NUMERI"),
    title: tr("Solo ora decidiamo da dove conviene partire."),
    lead: tr("Prezzo, costi, margine e investimento iniziale."),
    text: tr("Facciamo i conti, dividiamo il progetto in fasi e costruiamo prima ciò che serve per validarlo. Il preventivo nasce dal piano, non da una lista casuale di servizi."),
  },
] as const;

function BlueprintDeck() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const item = blueprint[active];
  const Icon = item.icon;
  const choose = (index: number) => setActive((index + blueprint.length) % blueprint.length);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) setActive(current => (current + 1) % blueprint.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [active, reduced]);

  return (
    <div className="rf-blueprint-mobile">
      <div className="rf-blueprint-mobile-nav" role="tablist" aria-label={tr("Le quattro fasi del progetto")}>
        {blueprint.map((phase, index) => (
          <button key={phase.number} type="button" role="tab" aria-selected={active === index} onClick={() => choose(index)}>
            <span>{phase.number}</span><i />
          </button>
        ))}
      </div>
      <div className="rf-blueprint-mobile-stack">
          <motion.article
            key={item.number}
            role="tabpanel"
            initial={reduced ? false : { opacity: .35, x: 28, rotate: 1.5 }}
            animate={{ opacity: 1, x: 0, rotate: 0 }}
            exit={reduced ? {} : { opacity: 0, x: -20, rotate: -1 }}
            transition={{ duration: reduced ? 0 : .38, ease: [.16, 1, .3, 1] }}
          >
            <div className="rf-blueprint-mobile-top"><span>{tr("FASE")} {item.number} / 04</span><Icon size={28} strokeWidth={1.4} /></div>
            <h3>{item.title}</h3><p>{item.text}</p><small>{item.output}</small>
          </motion.article>
      </div>
      <div className="rf-blueprint-mobile-controls">
        <button type="button" onClick={() => choose(active - 1)} aria-label={tr("Fase precedente")}><ArrowLeft size={17} /></button>
        <span><strong>{String(active + 1).padStart(2, '0')}</strong> / 04</span>
        <button type="button" onClick={() => choose(active + 1)} aria-label={tr("Fase successiva")}><ArrowRight size={17} /></button>
      </div>
    </div>
  );
}

function IdeaLab() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const stage = ideaLabStages[active];
  const next = () => setActive(current => (current + 1) % ideaLabStages.length);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) setActive(current => (current + 1) % ideaLabStages.length);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [active, reduced]);

  return (
    <section className="rf-idea-lab" aria-labelledby="idea-lab-title">
      <div className="rf-wrap">
        <div className="rf-idea-lab-heading">
          <div>
            <p className="rf-eyebrow">{tr("APRIAMO UN’IDEA / ESEMPIO ILLUSTRATIVO")}</p>
            <h2 id="idea-lab-title">{tr("Guarda cosa succede")}<br />{tr("quando dici:")} <em>{tr("«ho un’idea».")}</em></h2>
          </div>
          <p>{tr("Usiamo il progetto Vespa solo come esempio. Tocca le fasi: vedrai una frase ancora confusa trasformarsi in un’attività che può essere progettata, prezzata e lanciata.")}</p>
        </div>

        <div className="rf-idea-lab-shell">
          <div className="rf-idea-lab-visual">
            <motion.img
              src="/images/ideas/vespa-liguria-concept.webp"
              alt={tr("Esempio illustrativo di un’esperienza in Vespa sulla costa ligure")}
              width="1920"
              height="1152"
              loading="lazy"
              animate={reduced ? {} : { scale: 1.03 + active * .012, x: active % 2 ? -5 : 0 }}
              transition={{ duration: .8, ease: [.16, 1, .3, 1] }}
            />
            <div className="rf-idea-lab-shade" />
            <span className="rf-idea-lab-badge">{tr("ESEMPIO, NON UN PROGETTO REALE")}</span>
            <AnimatePresence mode="wait">
              <motion.div
                className="rf-idea-lab-caption"
                key={active}
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? {} : { opacity: 0, y: -10 }}
              >
                <small>{String(active + 1).padStart(2, '0')} / 05</small>
                <strong>{active === 0 ? tr("Da qui può nascere tutto.") : stage.lead}</strong>
              </motion.div>
            </AnimatePresence>
            <div className={`rf-idea-lab-orbit rf-idea-lab-orbit-${active + 1}`} aria-hidden="true"><i /><i /><i /></div>
          </div>

          <div className="rf-idea-lab-workbench">
            <div className="rf-idea-lab-tabs" role="tablist" aria-label={tr("Come trasformiamo un’idea")}>
              {ideaLabStages.map((item, index) => (
                <button key={item.eyebrow} type="button" role="tab" aria-selected={active === index} onClick={() => setActive(index)}>
                  <span>{String(index + 1).padStart(2, '0')}</span><i /><b>{[tr("Idea"), tr("Offerta"), tr("Esperienza"), tr("Sistema"), tr("Numeri")][index]}</b>
                </button>
              ))}
            </div>

              <motion.div
                className="rf-idea-lab-panel"
                key={stage.eyebrow}
                role="tabpanel"
                initial={reduced ? false : { opacity: .35, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? {} : { opacity: 0, x: -18 }}
                transition={{ duration: reduced ? 0 : .38, ease: [.16, 1, .3, 1] }}
              >
                <span>{stage.eyebrow}</span>
                <h3>{stage.title}</h3>
                <strong>“{stage.lead}”</strong>
                <p>{stage.text}</p>

                {active === 1 && <div className="rf-idea-lab-products">
                  <span><b>{tr("ESSENZIALE")}</b>{tr("Vespa + assistenza")}</span>
                  <span><b>{tr("GIRO DEI SAPORI")}</b>{tr("Vespa + tappe scelte")}</span>
                  <span><b>{tr("LIGURIA INTERA")}</b>{tr("Tour + esperienze")}</span>
                </div>}
                {active === 2 && <div className="rf-idea-lab-flow">
                  {[tr("SCOPRE"), tr("SCEGLIE"), tr("PRENOTA"), tr("PARTE")].map((item, index) => <span key={item}><i>{index + 1}</i>{item}</span>)}
                </div>}
                {active === 3 && <div className="rf-idea-lab-system">
                  {[tr("SITO"), tr("PAGAMENTI"), tr("DISPONIBILITÀ"), tr("GPS"), tr("ASSISTENZA"), tr("MARKETING")].map(item => <span key={item}>{item}</span>)}
                </div>}
                {active === 4 && <div className="rf-idea-lab-numbers">
                  {[tr("PREZZO"), tr("COSTI"), tr("MARGINE"), tr("BUDGET")].map(item => <span key={item}><i />{item}</span>)}
                </div>}
              </motion.div>

            <div className="rf-idea-lab-controls">
              <span><b>{String(active + 1).padStart(2, '0')}</b> / 05</span>
              <button type="button" onClick={next}>{active === 4 ? tr("Ricomincia") : tr("Trasformala ancora")} <ArrowRight size={16} /></button>
            </div>
          </div>
        </div>

        <p className="rf-idea-lab-note"><Sparkles size={15} />  {tr("La Vespa è solo il nostro esempio. Il metodo parte dalla tua idea, qualunque essa sia.")}</p>
      </div>
    </section>
  );
}

export function IdeasJourneyPage() {
  const reduced = useReducedMotion();
  return (
    <div className="rf-site rf-ideas-page">
      <div className="rf-ideas-atmosphere" aria-hidden="true"><i /><i /><i /></div>
      <Seo
        title={tr("Dall’idea a un’impresa reale — RE: Flaxel | EDO Industries")}
        description={tr("Hai un’idea? Costruiamo insieme strategia, numeri, brand, sito, marketing, software e operatività per portarla davvero sul mercato.")}
        path="/idee-realta"
      />

      <section className="rf-service-hero rf-ideas-hero rf-wrap">
        <div className="rf-ideas-hero-copy">
          <p className="rf-eyebrow"><span className="rf-status-dot" />  {tr("01 / IDEE, STRATEGIA & NUOVI INIZI")}</p>
          <h1>{tr("Tu portaci")}<br />{tr("quell’idea che")}<br /><em>{tr("non ti lascia stare.")}</em></h1>
          <p className="rf-hero-description">
             {tr("Non deve essere già perfetta. Non devi avere un’azienda, un team o tutte le risposte. Partiamo da ciò che immagini e costruiamo il piano, i numeri e gli strumenti per farlo esistere davvero.")} </p>
          <div className="rf-hero-actions">
            <Link className="rf-button rf-button-dark" to="/#contatti">{tr("Raccontaci la tua idea")} <ArrowUpRight size={19} /></Link>
            <a className="rf-text-link" href={localizeHref("#idea-lab-title")}>{tr("Guarda cosa succede dopo")} <ArrowDown size={16} /></a>
          </div>
          <p className="rf-ideas-hero-note"><Sparkles size={15} />  {tr("Puoi arrivare anche solo con una nota sul telefono.")}</p>
        </div>

        <motion.div className="rf-idea-board" aria-label={tr("Da un’idea a un progetto completo")} initial={reduced ? false : { opacity: 0, y: 35, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} whileHover={reduced ? {} : { rotate: -1, scale: 1.012 }} transition={{ duration: reduced ? 0 : .9, ease: [.16, 1, .3, 1] }}>
          <span className="rf-board-label">{tr("WORK IN PROGRESS / LA TUA PROSSIMA COSA")}</span>
          <div className="rf-idea-paper">
            <span className="rf-paper-tape" />
            <small>{tr("PUNTO DI PARTENZA")}</small>
            <p>{tr("E se")}<br /><em>{tr("lo facessimo")}<br />{tr("davvero?")}</em></p>
            <div className="rf-paper-line" />
            <span>{tr("NON SERVE SAPERE GIÀ COME.")}</span>
          </div>
          <div className="rf-idea-note"><Check size={18} /><span>{tr("Noi partiamo da qui.")}</span></div>
          <span className="rf-idea-board-chip rf-idea-board-chip-one">{tr("PIANO")}</span>
          <span className="rf-idea-board-chip rf-idea-board-chip-two">{tr("SITO")}</span>
          <span className="rf-idea-board-chip rf-idea-board-chip-three">{tr("GESTIONE")}</span>
          <span className="rf-idea-board-chip rf-idea-board-chip-four">{tr("LANCIO")}</span>
          <span className="rf-board-bottom">{tr("DALL’INTUIZIONE A QUALCOSA CHE FUNZIONA. ↗")}</span>
        </motion.div>
      </section>

      <div className="rf-ideas-manifesto" aria-label={tr("Le aree che colleghiamo")}>
        <div className="rf-ideas-manifesto-track">
          {[0, 1].map(copy => <div key={copy} aria-hidden={copy === 1 ? 'true' : undefined}>
            <span>{tr("STRATEGIA")}</span><i>✦</i><span>{tr("NUMERI")}</span><i>✦</i><span>{tr("IDENTITÀ")}</span><i>✦</i>
            <span>{tr("SITO")}</span><i>✦</i><span>{tr("SOFTWARE")}</span><i>✦</i><span>{tr("MARKETING")}</span><i>✦</i><span>{tr("CRESCITA")}</span><i>✦</i>
          </div>)}
        </div>
      </div>

      <IdeaLab />

      <section className="rf-idea-thesis rf-wrap" id="come-la-realizziamo">
        <p className="rf-eyebrow">{tr("NON UN FORNITORE PER OGNI PEZZO. UN UNICO FILO.")}</p>
        <div className="rf-idea-thesis-grid">
          <h2>{tr("La tua idea non ha bisogno")}<br />{tr("solo di un sito.")}<br /><em>{tr("Ha bisogno di diventare un’attività.")}</em></h2>
          <div>
            <p>{tr("Noi ragioniamo con te come se il progetto dovesse aprire domani: cosa vendiamo, a chi, quanto costa partire, come arriva il primo cliente e cosa succede dopo il primo ordine.")}</p>
            <p>{tr("Poi realizziamo ciò che serve davvero — in un ordine sensato, con un investimento costruito per fasi — e restiamo accanto al progetto mentre prende velocità.")}</p>
          </div>
        </div>

        <div className="rf-blueprint-grid">
          {blueprint.map(({ number, icon: Icon, title, text, output }) => (
            <article key={number}>
              <div className="rf-blueprint-top"><span>{number}</span><Icon size={23} strokeWidth={1.5} /></div>
              <h3>{title}</h3><p>{text}</p><small>{output}</small>
            </article>
          ))}
        </div>
        <BlueprintDeck />
      </section>

      <section className="rf-vyra-case rf-wrap">
        <div className="rf-vyra-copy">
          <p className="rf-eyebrow">{tr("DALLE PAROLE A UN PROGETTO REALE / VYRA")}</p>
          <h2>{tr("Un’idea è arrivata.")}<br />{tr("Noi le abbiamo dato")}<br /><em>{tr("un sistema.")}</em></h2>
          <p className="rf-vyra-lead">{tr("VYRA nasce come progetto per campagne a premi. Non bastava una bella pagina: serviva un’esperienza riconoscibile e una struttura capace di gestire la partecipazione.")}</p>
          <div className="rf-vyra-results">
            <div><span>01</span><p><strong>{tr("Identità e sito")}</strong>{tr("Un modo chiaro e distintivo di presentare il progetto.")}</p></div>
            <div><span>02</span><p><strong>{tr("Piattaforma su misura")}</strong>{tr("Partecipazioni numerate, controllo dei codici e area vincitori.")}</p></div>
            <div><span>03</span><p><strong>{tr("Crescita coordinata")}</strong>{tr("Gestione tecnica e marketing collegati allo stesso obiettivo.")}</p></div>
          </div>
          <a className="rf-text-link" href={localizeHref("https://vyra-premi.netlify.app/")} target="_blank" rel="noopener noreferrer">{tr("Guarda VYRA dal vivo")} <ArrowUpRight size={17} /></a>
          <small>{tr("Gli aspetti legali delle campagne sono seguiti dal committente.")}</small>
        </div>
        <a className="rf-vyra-visual" href={localizeHref("https://vyra-premi.netlify.app/")} target="_blank" rel="noopener noreferrer" aria-label={tr("Visita il progetto VYRA")} data-cursor="VEDI VYRA">
          <div className="rf-vyra-window-bar"><i /><i /><i /><span>{tr("PROGETTO REALE / ONLINE")}</span></div>
          <img src="/projects/vyra.webp" alt={tr("Anteprima della piattaforma VYRA per campagne a premi")} width="1200" height="800" loading="lazy" />
          <div className="rf-vyra-stamp"><span>{tr("IDEA")}</span><ArrowDown size={15} /><strong>{tr("REALTÀ")}</strong></div>
        </a>
      </section>

      <section className="rf-start-small">
        <div className="rf-wrap">
          <p className="rf-eyebrow">{tr("NON DEVI FARE TUTTO IL PRIMO GIORNO.")}</p>
          <div className="rf-start-small-grid">
            <h2>{tr("Partiamo dalla versione")}<br />{tr("che puoi sostenere.")}<br /><em>{tr("Poi la facciamo crescere.")}</em></h2>
            <div>
              <p>{tr("Dividiamo il progetto in fasi, diamo precedenza a ciò che può generare valore prima e concordiamo tempi e costi con trasparenza. Nessun castello enorme prima di sapere se serve.")}</p>
              <ul>
                <li><Check size={16} />  {tr("Un primo passo concreto e misurabile")}</li>
                <li><Check size={16} />  {tr("Investimenti distribuiti sulle fasi concordate")}</li>
                <li><Check size={16} />  {tr("Un progetto che può evolvere senza essere rifatto da zero")}</li>
              </ul>
              <Link className="rf-button rf-button-dark" to="/#contatti">{tr("Vediamo da dove partire")} <ArrowUpRight size={18} /></Link>
            </div>
          </div>
        </div>
      </section>

      <ServiceLinks current="ideas" />
      <ProjectCta service="quell’idea che non ti lascia stare" />
    </div>
  );
}
