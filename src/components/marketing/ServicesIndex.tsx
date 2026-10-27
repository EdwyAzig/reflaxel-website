// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Globe2, Lightbulb, Megaphone, PanelsTopLeft, UsersRound } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const homeServices = [
  {
    number: '01', short: tr("Idea"), icon: Lightbulb, href: '/idee-realta',
    eyebrow: tr("IDEA → DIREZIONE"), title: tr("Prima di costruire, capiamo cosa vale la pena costruire."),
    text: tr("Mettiamo a fuoco il progetto, il pubblico, l’offerta e i numeri. Poi decidiamo una prima versione concreta, sostenibile e pronta per essere testata."),
    outputs: [tr("Posizionamento"), tr("Modello e budget"), tr("Piano per fasi")],
    result: tr("Da una frase a un progetto che può stare in piedi."), link: tr("Scopri Idee → Realtà"),
    images: [
      { src: '/projects/vyra.webp', alt: tr("Schermata del progetto VYRA"), label: tr("PIATTAFORMA") },
      { src: '/projects/soliman.webp', alt: tr("Schermata del sito Soliman Ponteggi"), label: tr("IMPRESA") },
      { src: '/projects/aldem.webp', alt: tr("Schermata del sito Aldem"), label: tr("CATALOGO") },
    ], tone: 'peach',
  },
  {
    number: '02', short: tr("Sito"), icon: Globe2, href: '/siti-web',
    eyebrow: tr("IDENTITÀ → PRESENZA"), title: tr("Il sito non è una pagina. È il posto in cui il progetto diventa credibile."),
    text: tr("Costruiamo struttura, parole, immagini e interazioni intorno a ciò che rende unica l’attività. Ogni sezione accompagna le persone verso un passo preciso."),
    outputs: [tr("Strategia e contenuti"), tr("Design responsive"), tr("Sviluppo e pubblicazione")],
    result: tr("Una presenza riconoscibile, veloce e costruita per convertire."), link: tr("Esplora i siti web"),
    image: '/images/websites/web-studio-space.webp', imageAlt: tr("Studio creativo dedicato alla progettazione di siti web"), tone: 'lavender',
  },
  {
    number: '03', short: 'Marketing', icon: Megaphone, href: '/marketing',
    eyebrow: tr("PRESENZA → ATTENZIONE"), title: tr("Essere online serve poco, se nessuno ha un motivo per sceglierti."),
    text: tr("Diamo un ritmo alla comunicazione: contenuti, campagne, messaggi e canali lavorano insieme per far scoprire l’offerta alle persone giuste."),
    outputs: [tr("Piano editoriale"), tr("Contenuti e creatività"), tr("Campagne e misurazione")],
    result: tr("Un sistema di comunicazione che continua anche dopo il lancio."), link: tr("Guarda come facciamo marketing"),
    image: '/images/marketing/marketing-atelier.webp', imageAlt: tr("Atelier creativo per contenuti e campagne di marketing"), tone: 'lime',
  },
  {
    number: '04', short: 'Software', icon: PanelsTopLeft, href: '/software',
    eyebrow: tr("LAVORO → SISTEMA"), title: tr("Quando il progetto cresce, le informazioni devono smettere di perdersi."),
    text: tr("Colleghiamo contatti, preventivi, ordini, documenti, magazzino e operatività. Il software segue il vostro modo di lavorare e lo rende più leggibile."),
    outputs: [tr("Flussi su misura"), tr("Gestionale e automazioni"), tr("Controllo quotidiano")],
    result: tr("Meno passaggi manuali. Più controllo su ciò che succede davvero."), link: tr("Entra nel software"),
    image: '/Ordini.webp', imageAlt: tr("Anteprima del sistema gestionale per ordini e operatività"), tone: 'lilac',
  },
  {
    number: '05', short: tr("Growth"), icon: UsersRound, href: '/partners',
    eyebrow: tr("RETE → OPPORTUNITÀ"), title: tr("La crescita può arrivare anche dalle persone che hai già intorno."),
    text: tr("Referral, affiliazioni, solution partner e fornitori entrano in percorsi distinti e trasparenti. Il Growth Hub trasforma connessioni utili in valore condiviso."),
    outputs: [tr("Referral clienti"), tr("Affiliati e partner"), tr("Rete fornitori")],
    result: tr("Più modi per collaborare, portare opportunità e crescere insieme."), link: tr("Esplora il Growth Hub"),
    image: '/projects/vyra.webp', imageAlt: tr("Un progetto digitale nato dalla collaborazione tra competenze"), tone: 'growth',
  },
] as const;

export function ServicesIndex() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const service = homeServices[active];
  const Icon = service.icon;

  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) setActive(current => (current + 1) % homeServices.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [active, reduced]);

  return (
    <section className="rf-services rf-home-system" id="servizi">
      <div className="rf-wrap">
        <div className="rf-section-heading rf-home-system-heading">
          <div><p className="rf-eyebrow">{tr("UN PROGETTO. CINQUE LEVE CHE LAVORANO INSIEME.")}</p><h2>{tr("Non vendiamo pezzi.")}<br /><em>{tr("Costruiamo continuità.")}</em></h2></div>
          <p>{tr("Puoi entrare da qualunque punto. Noi guardiamo l’intero percorso, così ciò che facciamo oggi non blocca ciò che vorrai fare domani.")}</p>
        </div>

        <div className={`rf-home-system-shell rf-home-system-${service.tone}`}>
          <div className="rf-home-system-nav" role="tablist" aria-label={tr("Le aree di RE: Flaxel")}>
            {homeServices.map((item, index) => (
              <button key={item.number} type="button" role="tab" aria-selected={active === index} onClick={() => setActive(index)}>
                <span>{item.number}</span><item.icon size={20} strokeWidth={1.45} /><strong>{item.short}</strong><ArrowRight size={15} />
              </button>
            ))}
          </div>

            <motion.article key={service.number} className="rf-home-system-panel" role="tabpanel" initial={reduced ? false : { opacity: .35, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .42, ease: [.16, 1, .3, 1] }}>
              <div className="rf-home-system-image">
                {'images' in service ? (
                  <motion.div className="rf-home-system-collage" initial={reduced ? false : { scale: 1.025 }} animate={{ scale: 1 }} transition={{ duration: .75 }}>
                    {service.images.map((image, index) => <figure key={image.src} className={`rf-home-system-shot rf-home-system-shot-${index + 1}`}><img src={image.src} alt={image.alt} width="1256" height="710" loading="lazy" /><figcaption>{image.label}</figcaption></figure>)}
                    <div className="rf-home-system-note"><span>{tr("IDEA")}</span><strong>{tr("Una frase.")}<br />{tr("Più direzioni.")}<br />{tr("Un progetto vero.")}</strong><i /></div>
                  </motion.div>
                ) : (
                  <motion.img src={service.image} alt={service.imageAlt} width="1536" height="1024" loading="lazy" initial={reduced ? false : { scale: 1.04 }} animate={{ scale: 1 }} transition={{ duration: .75 }} />
                )}
                <div className="rf-home-system-image-shade" />
                <span>RE: FLAXEL / {service.number}</span>
                <div><Icon size={24} strokeWidth={1.35} /><strong>{service.result}</strong></div>
              </div>

              <div className="rf-home-system-copy">
                <p className="rf-eyebrow">{service.eyebrow}</p>
                <h3>{service.title}</h3>
                <p>{service.text}</p>
                <div className="rf-home-system-outputs">{service.outputs.map((output, index) => <span key={output}><i>0{index + 1}</i>{output}</span>)}</div>
                <Link to={service.href}>{service.link} <ArrowUpRight size={18} /></Link>
              </div>
            </motion.article>
        </div>
      </div>
    </section>
  );
}
