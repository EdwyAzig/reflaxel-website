export const contentIt = {
  nav: {
    what: 'Operazioni',
    how: 'Workflow',
    demo: 'Demo',
    getStarted: 'Onboarding',
    pricing: 'Prezzi',
    features: 'Funzionalità',
    product: 'Prodotto',
    ecosystem: 'Ecosistema',
    integrations: 'Integrazioni',
    solutions: 'Soluzioni',
    faq: 'FAQ',
    requestDemo: 'Richiedi una demo',
    tryDemo: 'Prova il sistema',
    reservedArea: 'Area riservata',
    partners: 'Partner',
    productGroup: 'Prodotto',
    ecosystemGroup: 'Ecosistema',
  },
  hero: {
    eyebrow: 'Software • Sistemi • Marketing',
    title: 'Trasformiamo le idee in realtà',
    subtitle:
      'Dall’idea al business operativo: costruiamo software, sistemi e marketing — e ti accompagniamo in sito, gestione, promozione e assistenza.',
    ctaDemo: 'Prova il software',
    ctaConsult: 'Parliamone',
    bullets: [
      'Software su misura e sistemi operativi',
      'Marketing e crescita del tuo brand',
      'Dal concetto al business: ti aiutiamo a realizzarlo',
    ],
    stats: [
      { value: '3', label: 'pilastri operativi' },
      { value: '1', label: 'team end-to-end' },
      { value: '∞', label: 'idee da realizzare' },
    ],
    trustNote: 'Demo software disponibile — senza registrazione',
  },
  socialProof: {
    eyebrow: 'Con chi lavoriamo',
    title: 'Idee, brand e operazioni che crescono con noi',
    subtitle: 'Partner, clienti e progetti nell’ecosistema RE: Flaxel | EDO Industries.',
    comingSoon: 'In arrivo',
  },
  ecosystem: {
    eyebrow: 'Growth Hub',
    title: 'Referral, affiliati, partner e fornitori',
    subtitle:
      'Quattro programmi distinti, regole pubbliche, portale dedicato. Vedi tutto qui — nessun login richiesto per capire cosa offriamo.',
    cta: 'Esplora il Growth Hub',
    noLogin: 'Regole pubbliche · nessun muro di login',
  },
  integrationsSection: {
    eyebrow: 'Integrazioni',
    title: 'Funziona con il tuo stack italiano',
    subtitle: 'Fatturazione elettronica, email fornitori, WhatsApp, QR e export — collegati al flusso operativo.',
  },
  operations: {
    eyebrow: 'Tre operazioni decisive',
    title: 'Quello che fai ogni giorno, senza saltare tra strumenti',
    subtitle: 'Nel nostro software operativo: tre momenti in cui RE: Flaxel ti fa risparmiare tempo e errori.',
    items: [
      {
        step: 'Operazione 01',
        tagline: 'Dal DDT ricevuto via email allo stock aggiornato',
        title: 'Ricevi i DDT dalle tue email e trasformali in inventario.',
        text: 'Apri l’email del fornitore, controlla il documento e aggiungi il DDT al sistema senza ricopiare manualmente ogni riga.',
        textExtra:
          'Il sistema collega il documento al fornitore, prepara i prodotti ricevuti e aggiorna lo stock quando confermi l’ingresso merce.',
        points: [
          'Centro Email: allegati, documenti e collegamenti a fornitori e ordini',
          'Inventario con vista DDT, archivio documenti e righe prodotto complete',
          'Conferma, modifica e storno dell’ingresso merce in un flusso unico',
        ],
        cta: 'Prova il flusso in demo',
        image: '',
        preview: 'email-ddt-flow',
        screens: [
          {
            src: '/CentroEmail.png',
            label: 'Centro Email',
            alt: 'Email fornitore con allegato DDT e azione per importare il documento',
          },
          {
            src: '/InventarioDDT.png',
            label: 'Inventario → DDT',
            alt: 'DDT importato con righe prodotto, fornitore e conferma ingresso merce',
          },
        ],
        flowSteps: ['Email ricevuta', 'DDT riconosciuto', 'Stock aggiornato'],
        documents: [
          {
            src: '/DDT-Fornitore.png',
            pdfSrc: '/demo-docs/exports/Fattura-1204-2026-Gres-Italia.pdf',
            label: 'Fattura fornitore',
            alt: 'Fattura elettronica Gres Italia ricevuta via email',
          },
        ],
      },
      {
        step: 'Operazione 02',
        title: 'Crea un ordine senza ricopiare i dati',
        text: 'Cliente, articoli, prezzi e consegna restano collegati. Niente più Excel parallelo o messaggi sparsi su WhatsApp.',
        points: ['Wizard guidato per nuovi ordini', 'Storico prezzi per cliente', 'Documenti e PDF in un click'],
        cta: 'Provalo in demo',
        image: '',
        preview: 'order-documents',
      },
      {
        step: 'Operazione 03',
        tagline: 'Tutte le scadenze dei fornitori, in un unico posto.',
        title: 'Non perdere più una fattura o una scadenza di pagamento.',
        text: 'Centralizza le fatture passive, controlla le scadenze e tieni sotto controllo il cash flow senza fogli Excel paralleli.',
        textExtra:
          'Ogni fattura resta collegata al PDF originale. Quando serve, generi un report con sintesi, KPI e dettaglio rate da condividere con chi gestisce i pagamenti.',
        points: [
          'Scadenziario fornitori con rate, filtri e stati di pagamento',
          'PDF fattura collegato a ogni scadenza, scaricabile in un clic',
          'Report stampabile con prospetto uscite e top fornitori',
        ],
        cta: 'Vedi scadenze in demo',
        image: '',
        preview: 'system-screenshot',
        screen: {
          src: '/Scadenziario.png',
          label: 'Scadenze fornitori',
          alt: 'Scadenziario fatture fornitori con rate, importi e stati di pagamento',
        },
        documents: [
          {
            src: '/Scadenziario-PDF.png',
            pdfSrc: '/marketing-docs/Scadenziario_Fornitori_2026-07-13.pdf',
            label: 'Report scadenziario PDF',
            alt: 'Report PDF scadenziario fornitori con sintesi, KPI e dettaglio rate',
          },
        ],
      },
    ],
  },
  what: {
    title: 'Cosa facciamo',
    subtitle: 'Tre pilastri — e un quarto reparto dedicato a far nascere le tue idee.',
    items: [
      {
        title: 'Software',
        text: 'Applicazioni, gestionali e piattaforme web costruite sulle tue operazioni reali.',
      },
      {
        title: 'Sistemi',
        text: 'Flussi, automazioni e infrastrutture che tengono insieme lavoro quotidiano e dati.',
      },
      {
        title: 'Marketing',
        text: 'Presenza, promozione e crescita del brand — allineati al prodotto che costruiamo.',
      },
      {
        title: 'Idee → realtà',
        text: 'Ci dai un’idea: noi la trasformiamo in business, con sito, gestione e assistenza.',
      },
    ],
  },
  ideasReality: {
    eyebrow: 'Reparto Idee → Realtà',
    title: 'Hai un’idea. Noi la rendiamo operativa.',
    subtitle:
      'Non vendiamo solo software: prendiamo un concetto — ad esempio un sito per noleggiare motorini — e lo trasformiamo in un business reale, end-to-end.',
    example:
      'Voglio un sito dove posso noleggiare motorini…',
    exampleFollow:
      'Da lì partiamo: prodotto digitale, gestione, marketing e supporto — fino a quando il tuo business cammina.',
    steps: [
      {
        title: 'Idea',
        text: 'Ascoltiamo il concetto, il mercato e cosa deve funzionare il giorno uno.',
      },
      {
        title: 'Sito & prodotto',
        text: 'Progettiamo e costruiamo la piattaforma: prenotazioni, catalogo, pagamenti, account.',
      },
      {
        title: 'Gestione',
        text: 'Sistemi operativi per ordini, clienti, stock e il lavoro di ogni giorno.',
      },
      {
        title: 'Marketing',
        text: 'Posizionamento, comunicazione e canali per far arrivare i clienti giusti.',
      },
      {
        title: 'Assistenza',
        text: 'Ti affianchiamo nella nascita e nella crescita del business, non solo al go-live.',
      },
    ],
    cta: 'Raccontaci la tua idea',
    note: 'Una call basta per capire se e come possiamo realizzarla insieme.',
  },
  how: {
    title: 'Come lo facciamo',
    subtitle: 'Software verticale: non un gestionale generico adattato, ma costruito sulle operazioni reali di uno showroom.',
    items: [
      {
        title: 'Un ambiente, più ruoli',
        text: 'Ufficio e magazzino operativi oggi. Accesso cliente showroom in roadmap.',
      },
      {
        title: 'Dati collegati',
        text: 'Un ordine passa dall\'inventario al magazzino e alla consegna. Il flusso da catalogo curato è in sviluppo.',
      },
      {
        title: 'Automazioni dove servono',
        text: 'Alert scorte, notifiche e tracciamento oggi. Lettura automatica DDT in Early Access (Innovation).',
      },
    ],
  },
  howItWorks: {
    title: 'Come funziona',
    subtitle: 'Quattro passaggi. Nella demo puoi provarli uno per uno.',
    steps: [
      { num: '1', title: 'Ricevi la merce', text: 'Arriva il DDT. Lo registri. Lo stock si aggiorna.' },
      { num: '2', title: 'Vendi', text: 'Il cliente sceglie. Crei l\'ordine. Confermi e pianifichi.' },
      { num: '3', title: 'Prepara e consegna', text: 'Il magazzino prepara con scanner e pallet. Mappa in arrivo.' },
      { num: '4', title: 'Chiudi il ciclo', text: 'Documenti, pagamenti, comunicazioni. Tutto tracciato.' },
    ],
    cta: 'Provalo nella demo guidata',
  },
  getStarted: {
    title: 'Onboarding',
    subtitle: 'Dalla prima call all\'avvio operativo: cosa succede quando scegli RE: Flaxel.',
    steps: [
      {
        title: '1. Importazione dati',
        text: 'Analizziamo clienti, listini e inventario. Se previsto, definiamo anche la migrazione catalogo (in roadmap).',
        cta: 'Parliamone',
        href: '#contatti',
      },
      {
        title: '2. Configurazione',
        text: 'Setup azienda, ruoli, parametri commerciali e moduli attivi per il tuo showroom.',
        cta: 'Vedi i pacchetti',
        href: '/pricing',
      },
      {
        title: '3. Formazione',
        text: 'Sessioni per ufficio e magazzino sul flusso reale: ordini, stock, pallet, consegne.',
        cta: 'Prova prima la demo',
        href: '/demo',
      },
      {
        title: '4. Avvio',
        text: 'Go-live accompagnato con checklist e verifica che tutto funzioni nel tuo contesto.',
        cta: 'Richiedi attivazione',
        href: '#contatti',
      },
      {
        title: '5. Assistenza',
        text: 'Supporto nei canali concordati, aggiornamenti inclusi e affiancamento nei primi mesi.',
        cta: 'Contattaci',
        href: '#contatti',
      },
    ],
  },
  demoTeaser: {
    title: 'Provalo adesso',
    eyebrow: 'Demo interattiva',
    subtitle: 'Il gestionale operativo — ordini, stock, pallet e logistica — con dati di esempio. Moduli showroom e catalogo in sviluppo.',
    cta: 'Apri la demo',
    caption: 'Dashboard software RE: Flaxel — componenti reali del prodotto',
    previewBadge: 'Anteprima live',
    points: [
      'Ordini, inventario e magazzino provabili subito',
      'Dati di esempio, nessuna registrazione',
      'Ruoli Office e Magazzino in demo',
    ],
  },
  problems: {
    title: 'Problemi che conosci',
    subtitle: 'Ogni difficoltà quotidiana ha una risposta concreta nel nostro sistema.',
    badge: 'Problema',
  },
  features: {
    title: 'Funzionalità',
    subtitle: 'Cerca per modulo e stato: disponibile oggi, Early Access o in sviluppo.',
    cta: 'Esplora tutte le funzionalità',
  },
  workflow: {
    eyebrow: 'Workflow',
    title: 'Un solo workflow',
    subtitle: 'Dal DDT alla consegna in sei passi — senza saltare tra Excel, WhatsApp e gestionale.',
  },
  guidedDemo: {
    eyebrow: 'Demo guidata',
    title: 'Tre scenari. Scegli da dove partire.',
    subtitle: 'Nessuna registrazione. Apri la demo e prova ordini, stock e magazzino — scenari illustrativi, non tutto è già attivo.',
    ctaAll: 'Apri la demo completa',
    note: 'Dati di esempio — puoi resettare quando vuoi.',
    scenarios: [
      {
        id: 'order',
        tag: 'Ufficio',
        title: 'Crea un ordine',
        text: 'Dal cliente alla conferma: articoli, prezzi, consegna e documenti nel flusso ordini.',
        duration: '~8 min',
        cta: 'Prova ordini',
      },
      {
        id: 'stock',
        tag: 'Magazzino',
        title: 'Trova stock e bancale',
        text: 'Controlla disponibilità, scansiona QR e individua il pallet. Mappa magazzino non ancora in demo.',
        duration: '~6 min',
        cta: 'Prova magazzino',
      },
      {
        id: 'delivery',
        tag: 'Logistica',
        title: 'Prepara e consegna',
        text: 'Dalla preparazione alla consegna programmata, con stato ordine sempre aggiornato.',
        duration: '~7 min',
        cta: 'Prova consegna',
      },
    ],
  },
  roles: {
    title: 'Ogni ruolo, la sua schermata',
    subtitle: 'Titolare, ufficio, magazzino e amministratore: ciascuno vede ciò che serve al retail materiali edili.',
  },
  pricing: {
    title: 'Pacchetti chiari',
    subtitle: 'Prezzi indicativi. Ogni pacchetto distingue cosa è operativo oggi e cosa è in roadmap.',
    cta: 'Confronta i pacchetti',
  },
  trust: {
    eyebrow: 'Sicurezza',
    title: 'Sicurezza e controllo',
    subtitle: 'Ambienti multi-utente, dati sensibili e operazioni tracciabili — con elementi verificabili, non solo promesse.',
    footnote: 'Dettagli su hosting, backup e residenza dati vengono specificati in proposta commerciale prima dell\'attivazione.',
    items: [
      {
        title: 'Conformità fiscale italiana',
        text: 'Fatturazione elettronica XML SdI/Aruba integrata nel flusso ordine. Dati fiscali e documenti collegati.',
      },
      {
        title: 'Accessi per ruolo',
        text: 'Permessi granulari per ufficio, magazzino e titolare. Ogni persona vede solo ciò che serve al proprio lavoro.',
      },
      {
        title: 'Audit trail operativo',
        text: 'Movimenti, modifiche e azioni critiche tracciati per controlli interni e verifiche.',
      },
      {
        title: 'Backup programmati',
        text: 'Copie di sicurezza con frequenza definita in contratto. Ripristino concordato in caso di incidente.',
      },
      {
        title: 'Esportazione dati',
        text: 'I tuoi dati restano tuoi: export su richiesta per backup, migrazione o controlli.',
      },
      {
        title: 'Isolamento per organizzazione',
        text: 'Ogni azienda opera in un ambiente separato. Nessuna commistione tra clienti RE: Flaxel.',
      },
      {
        title: 'Residenza e hosting',
        text: 'Hosting, aggiornamenti e infrastruttura descritti in modo trasparente prima dell\'attivazione.',
      },
    ],
  },
  faq: {
    title: 'Domande frequenti',
  },
  cta: {
    title: 'Hai un’idea — o un’operazione da mettere in ordine?',
    subtitle: 'Partiamo da quello che vuoi realizzare. Call, demo software o progetto end-to-end.',
    ctaDemo: 'Parliamone',
    ctaExplore: 'Prova il software',
  },
  mascot: {
    name: 'Lexy',
    role: 'la tua guida sul sito',
    dismiss: 'Ok Lexy, grazie! :3',
    resumeTour: 'Riprendi tour con Lexy',
    heroGreeting:
      'Ciao! Sono Lexy — sto qui per farti sentire a tuo agio mentre esplori RE: Flaxel. Nessuna fretta, ok?',
    tourInvite:
      'Hey! Clicca su di me per chiacchierare — doppio click o scroll per iniziare il tour insieme.',
    handoffStart:
      'Perfetto, partiamo insieme! Resto qui sul lato — non ti copro nulla, promesso. Chiedimi pure se ti perdi.',
    easterEgg: 'WOW! Sei un/a super fan! Ti adoro! ✨',
    easterEggs: {
      rapidClick: 'Ehi ehi, piano! Mi fai girare la testa… però mi piaci un sacco ✨',
      konami: 'Cheat code?! Sei un gamer del showroom — rispetto totale 🎮',
      typedName: 'Mi hai chiamata per nome! Sono lusingata… Lexy Lexy Lexy! :3',
      dragCorner: 'Ok ok, mi hai messa nell\'angolo… ma torniamo al tour, va?',
      doubleClick: 'Doppio tap! Sei sveglio/a — mi piace chi va di fretta (con stile).',
      longPress: 'Mi stai sollevando?! Va bene… ma solo perché mi fidi di te.',
    },
    hints: {
      default: [
        'Prenditi il tuo tempo — scorri e ti spiego tutto con calma.',
        'Resto qui sul lato. Se qualcosa non è chiaro, clicca su di me.',
      ],
      prodotto: [
        'Benvenuto/a! RE: Flaxel è pensato per showroom come il tuo.',
        'Qui inizia il tour — io ti tengo compagnia mentre esplori.',
        'Nessuna fretta: scorri piano e ti racconto cosa trovi.',
      ],
      'cosa-facciamo': [
        'Ordini, inventario e magazzino collegati oggi. Catalogo vetrina in sviluppo.',
        'Niente promesse su moduli non ancora pronti — controlla lo stato in Feature Explorer.',
      ],
      soluzioni: [
        'Ti suona familiare qualcuno di questi problemi?',
        'Qui trovi come li affrontiamo — senza giri di parole.',
      ],
      workflow: [
        'Dal preventivo alla consegna, tutto in fila.',
        'Meno caos operativo, più tempo per i clienti in showroom.',
      ],
      trust: [
        'Dati e processi verificabili — non promesse gonfiate su moduli in roadmap.',
        'Catalogo, mappa e showroom cliente: li stiamo costruendo, non sono pronti.',
      ],
      'come-funziona': [
        'Quattro passi, tutti chiari e lineari.',
        'Poi li provi tu nella demo — lì si capisce davvero.',
      ],
      'come-iniziare': [
        'Tre mosse e sei operativo. Non serve essere un guru del software.',
        'Ci pensiamo noi all\'onboarding — tu pensi al business.',
      ],
      prezzi: [
        'Pacchetti trasparenti, niente sorprese in fattura.',
        'Se hai dubbi su quale scegliere, chiedimi o scrivici.',
      ],
      faq: [
        'Domande? Normalissimo — qui trovi le risposte più comuni.',
        'Se manca qualcosa, sono qui. Oppure contattaci direttamente.',
      ],
      contatti: [
        'Vuoi una demo personalizzata? Scrivici — rispondiamo sempre.',
        'Compila il form con calma, ti ricontattiamo al più presto.',
      ],
      'demo-teaser': [
        'La demo è il modo migliore per capire se RE: Flaxel fa per te.',
        'Ci entri quando vuoi, senza impegno e senza registrazione.',
      ],
    },
    pageHints: {
      '/features':
        'Qui trovi tutte le funzionalità nel dettaglio. Se qualcosa non è chiaro, chiedimi — ci penso io.',
      '/pricing':
        'Confronta i pacchetti con calma. Professional è il più scelto, ma ogni showroom ha esigenze diverse.',
      '/privacy':
        'Info sulla privacy — importanti e scritte in modo umano. Torna alla home quando hai finito.',
      '/404':
        'Ops, pagina persa nel magazzino! Nessun panico — torniamo alla home e ripartiamo da lì.',
    },
    hoverHints: {
      'demo-cta': 'Vai pure — nella demo ti aspetto io, pronta a farti vedere tutto!',
      'hero-demo': 'Provala subito: è interattiva e non serve registrarsi. Facile, no?',
      'hero-contact': 'Preferisci parlarne con qualcuno? Scrivici — siamo persone vere, non bot.',
      'problem-card': 'Questo ti suona familiare? Molti showroom ci hanno detto la stessa cosa.',
      'workflow-step': 'Passi collegati e tracciati oggi. Automazioni avanzate dove già disponibili.',
      'pricing-pro': 'Il più scelto — ma guarda anche gli altri, magari Essential basta per iniziare.',
      'faq-item': 'Ottima domanda! Leggi la risposta qui sotto — spesso chiarifica tutto.',
      'contact-submit': 'Compila con calma e invia — rispondiamo in fretta, di solito entro un giorno.',
    },
    peekLines: [
      'Psst… ci sono ancora! Stavo solo guardando da qua :3',
      'Ehi! Non sparisco mai davvero — sbircio sempre un po\'…',
      'Ti vedo! Continua pure, sono qui se ti serve qualcosa.',
      'Mi ero nascosta… ma solo per fare l\'effetto sorpresa, eh!',
    ],
    chatter: [
      'Tranquillo/a — non devi capire tutto subito. Scorri con calma, io resto qui.',
      'Se ti perdi, clicca su di me. Non mordo, giuro :3',
      'RE: Flaxel sembra tanta roba? È normale. Ti guido io, pezzo per pezzo.',
      'La demo è il posto giusto per provare senza stress — quando ti va.',
      'Ogni showroom è diverso. Qui trovi come RE: Flaxel si adatta al tuo modo di lavorare.',
      'Hai domande? È il momento giusto — meglio chiedere ora che rimandare.',
      'Mi piace quando qualcuno esplora con curiosità. Continua così!',
      'Non serve essere esperti di software. RE: Flaxel è fatto per chi vende piastrelle, non per programmatori.',
    ],
    idleNudges: [
      'Ehi, ci sei ancora? Nessuna fretta — ma ho altre cose carine da farti vedere!',
      'Mi sto un po\' annoiando… clicca su di me, facciamo due chiacchiere?',
      'Psst… la demo ti aspetta, quando vuoi. Lì si capisce tutto davvero.',
      'Resto qui sul lato — se hai dubbi, sono a un clic di distanza.',
    ],
    pokes: [
      'Hehe, mi stai facendo le coccole! Continua pure a esplorare — ti tengo d\'occhio.',
      'Ops, di nuovo? Va bene, mi piace l\'attenzione. Vuoi che ti porti alla demo?',
      'Sei curioso/a — ottimo segno! Prova a cliccare "Prova il sistema", ti cambia la prospettiva.',
      'Lexy approva questo scroll. Avanti tutta, ma con calma :3',
      'Mi chiami? Eccomi! Dimmi se qualcosa non è chiaro — ci penso io.',
      'Ok ok, ho capito — ti piaccio! Allora lasciami aiutarti a trovare quello che cerchi.',
    ],
  },
  contact: {
    title: 'Le idee partono da una conversazione.',
    subtitle: 'Raccontaci cosa vuoi costruire. Mettiamo a fuoco il prossimo passo, insieme.',
    name: 'Nome',
    company: 'Azienda',
    email: 'E-mail',
    phone: 'Telefono',
    operators: 'Numero operatori',
    message: 'Messaggio',
    package: 'Pacchetto di interesse',
    privacy: 'Acconsento al trattamento dei dati personali secondo la',
    submit: 'Invia richiesta',
    success: 'Richiesta inviata! Ti contatteremo al più presto.',
    error: 'Inserisci il nome, un’e-mail valida e il consenso privacy.',
    packageOptions: {
      essential: 'Essential',
      professional: 'Professional',
      innovation: 'Innovation',
      enterprise: 'Enterprise Partner',
      undecided: 'Non ho ancora scelto',
    },
  },
  footer: {
    tagline: 'Software • Sistemi • Marketing — trasformiamo le idee in realtà.',
    product: 'Cosa facciamo',
    ecosystem: 'Ecosistema',
    company: 'Azienda',
    legal: 'Legale',
    privacy: 'Privacy Policy',
    cookie: 'Cookie Policy',
    terms: 'Condizioni commerciali',
    copyright: 'RE: Flaxel | EDO Industries',
    features: 'Funzionalità',
    demo: 'Demo software',
    partners: 'Partner & Growth',
    contacts: 'Contatti',
  },
  demo: {
    banner: 'Demo guidata — dati di esempio, nessun login',
    reset: 'Ricomincia',
    roleSwitch: 'Ruolo',
    commandPalette: 'Cerca...',
    commandHint: 'Premi Ctrl+K per cercare',
    guideTitle: 'Guida demo',
    guideSkip: 'Salta guida',
    guideNext: 'Avanti',
    guideDone: 'Fine',
    guideStart: 'Inizia il tour',
  },
  notFound: {
    title: 'Pagina non trovata',
    subtitle: 'La pagina che cerchi non esiste o è stata spostata.',
    cta: 'Torna alla home',
    ctaDemo: 'Prova la demo',
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Informativa sul trattamento dei dati personali (GDPR).',
    placeholder:
      'Di seguito trovi un\'informativa chiara e leggibile. Se hai dubbi o richieste, scrivici: info.reflaxel@gmail.com.',
    sectionsTitle: 'Contenuti principali',
    sections: [
      'Titolare del trattamento e contatti',
      'Dati raccolti quando richiedi una demo',
      'Finalità e base giuridica',
      'Modalità del trattamento e sicurezza',
      'Destinatari e trasferimenti',
      'Tempi di conservazione',
      'Diritti dell\'interessato',
      'Cookie e tecnologie simili (vedi Cookie Policy)',
    ],
    backHome: 'Torna alla home',
  },
  cookie: {
    title: 'Cookie Policy',
    subtitle: 'Informazioni su cookie e tecnologie simili.',
    sections: [
      {
        title: 'Cookie tecnici',
        paragraphs: [
          'Questo sito utilizza cookie tecnici e/o dati di sessione necessari al funzionamento e alla sicurezza (ad esempio per il routing e il corretto caricamento delle pagine).',
          'Non utilizziamo cookie di profilazione per finalità pubblicitarie senza il tuo consenso.',
        ],
      },
      {
        title: 'Analytics e strumenti di terze parti',
        paragraphs: [
          'Se in futuro verranno introdotti strumenti di analytics o servizi che richiedono consenso (es. cookie di profilazione), aggiorneremo questa pagina e, se necessario, mostreremo un banner di consenso conforme.',
        ],
      },
      {
        title: 'Come gestire i cookie',
        paragraphs: [
          'Puoi configurare il browser per bloccare o cancellare i cookie. La disattivazione di alcuni cookie tecnici può compromettere il funzionamento del sito.',
        ],
      },
    ],
    backHome: 'Torna alla home',
  },
  terms: {
    title: 'Condizioni commerciali (sintesi)',
    subtitle: 'Indicazioni generali sui pacchetti e sulle condizioni di fornitura.',
    sections: [
      {
        title: 'Unità di prezzo e utenti inclusi',
        paragraphs: [
          'I prezzi mostrati sono indicativi e possono variare in base alla configurazione e ai volumi.',
          'La quotazione finale specifica se il canone è per azienda, sede o numero utenti, e quanti utenti sono inclusi nel piano.',
        ],
      },
      {
        title: 'IVA, hosting, aggiornamenti, backup',
        paragraphs: [
          'Salvo diversa indicazione in offerta, i prezzi si intendono IVA esclusa.',
          'Le condizioni di fornitura chiariscono cosa è incluso tra hosting, aggiornamenti e backup, e la frequenza delle copie di sicurezza.',
        ],
      },
      {
        title: 'Durata, rinnovo, disdetta',
        paragraphs: [
          'La durata contrattuale e le modalità di rinnovo/disdetta sono definite in offerta o accordo commerciale.',
          'È sempre possibile richiedere chiarimenti prima dell\'attivazione: vogliamo che sia tutto trasparente.',
        ],
      },
      {
        title: 'Supporto, formazione, attivazione',
        paragraphs: [
          'Il supporto incluso, le finestre orarie e i canali (email/telefono) dipendono dal piano e sono specificati in offerta.',
          'La formazione e l\'attivazione comprendono tipicamente configurazione iniziale, importazione dati concordata e avvio guidato; i dettagli vengono descritti in modo puntuale prima dell\'acquisto.',
        ],
      },
      {
        title: 'Funzioni AI e costi a consumo',
        paragraphs: [
          'Le funzioni AI (se previste) possono dipendere da servizi esterni e avere limiti o costi legati al consumo. In tal caso, lo comunichiamo chiaramente in offerta prima dell\'attivazione.',
        ],
      },
    ],
    backHome: 'Torna alla home',
  },
  featuresPage: {
    title: 'Funzionalità',
    subtitle: 'Ogni funzione con stato reale — disponibile oggi, Early Access o in sviluppo. Niente promesse vuote.',
    heroTitle: 'Tutto quello che serve al retail materiali edili',
    heroSubtitle: 'Esplora per categoria, ruolo o stato. Prova in demo ciò che è già operativo.',
    search: 'Cerca funzionalità...',
    results: 'risultati',
    noResults: 'Nessuna funzionalità corrisponde ai filtri selezionati.',
    details: 'Dettagli',
    benefit: 'Beneficio',
    module: 'Modulo',
    category: 'Categoria',
    package: 'Pacchetto',
    status: 'Stato',
    filterAll: 'Tutte',
    filterAllM: 'Tutti',
    shortcutsTitle: 'Scorciatoie',
    shortcutMostUsed: 'Funzioni più usate',
    shortcutOffice: 'Per ufficio',
    shortcutWarehouse: 'Per magazzino',
    shortcutOwner: 'Per il titolare',
    shortcutAvailableNow: 'Disponibili oggi',
    roleFilter: 'Filtra per ruolo',
    appGridTitle: 'Moduli per area',
    tryInDemo: 'Provalo in demo',
    statusCounts: 'disponibili oggi',
    inDevelopment: 'in sviluppo',
  },
  pricingPage: {
    title: 'Scegli il pacchetto giusto',
    subtitle: 'Da €199/mese — prezzi indicativi, niente sorprese. Confronta e richiedi attivazione.',
    heroNote: 'TCO trasparente: licenza + attivazione. Nessun upselling nascosto.',
    monthly: '/mese',
    yearly: '/anno',
    yearlyDiscount: '−15%',
    billingMonthly: 'Mensile',
    billingYearly: 'Annuale',
    activation: 'Attivazione',
    compare: 'Confronto funzionalità',
    competitorTitle: 'Perché RE: Flaxel per il retail materiali edili?',
    competitorSubtitle: 'Confronto onesto con soluzioni generiche. Non siamo un ERP da ufficio — siamo operativi in magazzino.',
    tcoTitle: 'Calcola il TCO stimato',
    tcoSubtitle: 'Utenti × piano × mesi + attivazione. Stima indicativa, offerta personalizzata in call.',
    tcoUsers: 'Utenti',
    tcoMonths: 'Mesi',
    tcoPlan: 'Piano',
    tcoActivation: 'Attivazione',
    tcoTotal: 'Totale stimato',
    tcoDisclaimer: 'Stima indicativa. IVA esclusa. L’offerta finale dipende da moduli e onboarding.',
    included: 'Incluso',
    notIncluded: 'Non incluso',
    featureColumn: 'Funzionalità',
    compareNote: 'Tabella parziale — vedi',
    compareLink: 'Feature Explorer',
  },
  stickyCta: {
    demo: 'Prova demo',
    reserved: 'Area riservata',
  },
  partnersPage: {
    stepsTitle: 'Come funziona',
    stepsSubtitle: 'Tre passi per entrare nell’ecosistema RE: Flaxel.',
    flywheelTitle: 'Il flywheel fornitore',
    flywheelSubtitle: 'Più catalogo digitale → più showroom attivi → più ordini → più valore per tutti.',
    portalTitle: 'Nel portale vedi tutto. Prima sul sito capisci perché.',
  },
} as const;

export interface Content {
  nav: {
    what: string;
    how: string;
    demo: string;
    getStarted: string;
    pricing: string;
    features: string;
    product: string;
    ecosystem: string;
    integrations: string;
    solutions: string;
    faq: string;
    requestDemo: string;
    tryDemo: string;
    reservedArea: string;
    partners: string;
    productGroup: string;
    ecosystemGroup: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaDemo: string;
    ctaConsult: string;
    bullets: readonly string[];
    stats: readonly { value: string; label: string }[];
    trustNote: string;
  };
  socialProof: {
    eyebrow: string;
    title: string;
    subtitle: string;
    comingSoon: string;
  };
  ecosystem: {
    eyebrow: string;
    title: string;
    subtitle: string;
    cta: string;
    noLogin: string;
  };
  integrationsSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  operations: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: readonly {
      step: string;
      tagline?: string;
      title: string;
      text: string;
      textExtra?: string;
      points: readonly string[];
      cta: string;
      image: string;
      preview?: 'email-ddt-flow' | 'order-documents' | 'system-screenshot' | 'default';
      screens?: readonly { src: string; label: string; alt: string }[];
      screen?: { src: string; label: string; alt: string };
      flowSteps?: readonly string[];
      documents?: readonly { src: string; pdfSrc?: string; label: string; alt: string }[];
    }[];
  };
  what: {
    title: string;
    subtitle: string;
    items: readonly { title: string; text: string }[];
  };
  ideasReality: {
    eyebrow: string;
    title: string;
    subtitle: string;
    example: string;
    exampleFollow: string;
    steps: readonly { title: string; text: string }[];
    cta: string;
    note: string;
  };
  how: {
    title: string;
    subtitle: string;
    items: readonly { title: string; text: string }[];
  };
  howItWorks: {
    title: string;
    subtitle: string;
    steps: readonly { num: string; title: string; text: string }[];
    cta: string;
  };
  getStarted: {
    title: string;
    subtitle: string;
    steps: readonly { title: string; text: string; cta: string; href: string }[];
  };
  demoTeaser: {
    title: string;
    eyebrow: string;
    subtitle: string;
    cta: string;
    caption: string;
    previewBadge: string;
    points: readonly string[];
  };
  problems: { title: string; subtitle: string; badge: string };
  features: { title: string; subtitle: string; cta: string };
  workflow: { eyebrow: string; title: string; subtitle: string };
  guidedDemo: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaAll: string;
    note: string;
    scenarios: readonly {
      id: string;
      tag: string;
      title: string;
      text: string;
      duration: string;
      cta: string;
    }[];
  };
  roles: { title: string; subtitle: string };
  pricing: { title: string; subtitle: string; cta: string };
  trust: {
    eyebrow: string;
    title: string;
    subtitle: string;
    footnote: string;
    items: readonly { title: string; text: string }[];
  };
  faq: { title: string };
  cta: { title: string; subtitle: string; ctaDemo: string; ctaExplore: string };
  mascot: {
    name: string;
    role: string;
    dismiss: string;
    resumeTour: string;
    heroGreeting: string;
    tourInvite: string;
    handoffStart: string;
    easterEgg: string;
    easterEggs: {
      rapidClick: string;
      konami: string;
      typedName: string;
      dragCorner: string;
      doubleClick: string;
      longPress: string;
    };
    hints: {
      default: readonly string[];
      prodotto: readonly string[];
      'cosa-facciamo': readonly string[];
      soluzioni: readonly string[];
      workflow: readonly string[];
      trust: readonly string[];
      'come-funziona': readonly string[];
      'come-iniziare': readonly string[];
      prezzi: readonly string[];
      faq: readonly string[];
      contatti: readonly string[];
      'demo-teaser': readonly string[];
    };
    pageHints: {
      '/features': string;
      '/pricing': string;
      '/privacy': string;
      '/404': string;
    };
    hoverHints: {
      'demo-cta': string;
      'hero-demo': string;
      'hero-contact': string;
      'problem-card': string;
      'workflow-step': string;
      'pricing-pro': string;
      'faq-item': string;
      'contact-submit': string;
    };
    idleNudges: readonly string[];
    pokes: readonly string[];
    peekLines: readonly string[];
    chatter: readonly string[];
  };
  contact: {
    title: string;
    subtitle: string;
    name: string;
    company: string;
    email: string;
    phone: string;
    operators: string;
    message: string;
    package: string;
    privacy: string;
    submit: string;
    success: string;
    error: string;
    packageOptions: Record<string, string>;
  };
  footer: {
    tagline: string;
    product: string;
    ecosystem: string;
    company: string;
    legal: string;
    privacy: string;
    cookie: string;
    terms: string;
    copyright: string;
    features: string;
    demo: string;
    partners: string;
    contacts: string;
  };
  demo: {
    banner: string;
    reset: string;
    roleSwitch: string;
    commandPalette: string;
    commandHint: string;
    guideTitle: string;
    guideSkip: string;
    guideNext: string;
    guideDone: string;
    guideStart: string;
  };
  notFound: { title: string; subtitle: string; cta: string; ctaDemo: string };
  privacy: {
    title: string;
    subtitle: string;
    placeholder: string;
    sectionsTitle: string;
    sections: readonly string[];
    backHome: string;
  };
  cookie: {
    title: string;
    subtitle: string;
    sections: readonly { title: string; paragraphs: readonly string[] }[];
    backHome: string;
  };
  terms: {
    title: string;
    subtitle: string;
    sections: readonly { title: string; paragraphs: readonly string[] }[];
    backHome: string;
  };
  featuresPage: {
    title: string;
    subtitle: string;
    heroTitle: string;
    heroSubtitle: string;
    search: string;
    results: string;
    noResults: string;
    details: string;
    benefit: string;
    module: string;
    category: string;
    package: string;
    status: string;
    filterAll: string;
    filterAllM: string;
    shortcutsTitle: string;
    shortcutMostUsed: string;
    shortcutOffice: string;
    shortcutWarehouse: string;
    shortcutOwner: string;
    shortcutAvailableNow: string;
    roleFilter: string;
    appGridTitle: string;
    tryInDemo: string;
    statusCounts: string;
    inDevelopment: string;
  };
  pricingPage: {
    title: string;
    subtitle: string;
    heroNote: string;
    monthly: string;
    yearly: string;
    yearlyDiscount: string;
    billingMonthly: string;
    billingYearly: string;
    activation: string;
    compare: string;
    competitorTitle: string;
    competitorSubtitle: string;
    tcoTitle: string;
    tcoSubtitle: string;
    tcoUsers: string;
    tcoMonths: string;
    tcoPlan: string;
    tcoActivation: string;
    tcoTotal: string;
    tcoDisclaimer: string;
    included: string;
    notIncluded: string;
    featureColumn: string;
    compareNote: string;
    compareLink: string;
  };
  stickyCta: {
    demo: string;
    reserved: string;
  };
  partnersPage: {
    stepsTitle: string;
    stepsSubtitle: string;
    flywheelTitle: string;
    flywheelSubtitle: string;
    portalTitle: string;
  };
}
