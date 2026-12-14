export interface SeoPage {title:string;description:string;image?:string;noIndex?:boolean;service?:string}
export const socialImage='/social/reflaxel-lexy-1200x630.png';
export const socialImageAlt='RE: Flaxel | EDO Industries e Lexy: idee, siti web, marketing e software. Tu immagina, noi lo rendiamo reale.';
export const siteDomains={initial:'https://reflaxel.netlify.app',custom:'https://reflaxel.com'} as const;
export const seoPages:Record<string,SeoPage>={
 '/rebites':{title:'REBITES — Menù, ordini e cucina collegati | RE: Flaxel',description:'Il sito del tuo locale e la gestione degli ordini nello stesso flusso. Scopri REBITES, guarda le schermate del prodotto e prova la demo.',image:'/rebites/rebites-social.png',service:'Sito e gestione ordini per kebab, pizzerie e fast food'},
 '/rebites/demo':{title:'Prova REBITES — Demo interattiva',description:'Menù, ordini, cucina e gestione da provare con dati di esempio.',noIndex:true},
 '/fabbriche':{title:'RE: Fabbriche — Reparti e produzione connessi | RE: Flaxel',description:'Un sistema su misura per collegare i reparti della tua fabbrica: tablet operativi, avanzamento commesse, controlli qualità e segnalazioni al responsabile.',service:'Digitalizzazione dei reparti e dei flussi produttivi'},
 '/chi-siamo':{title:'Il nostro scopo e le persone — RE: Flaxel',description:'Siamo Rachel e Flavio, cugini e cofondatori di RE: Flaxel. Marketing, siti web e software, con una visione di crescita che mette al centro le persone.'},
 '/':{title:'RE: Flaxel — Siti web, marketing e software su misura',description:'Dalla prima idea al lavoro fatto. RE: Flaxel crea siti web, contenuti, campagne e software per dare forma alla tua attività e accompagnarla nella crescita.'},
 '/idee-realta':{title:'Dalla tua idea a un progetto concreto — RE: Flaxel',description:'Strategia, brand, sito, marketing e strumenti di lavoro: costruiamo un percorso concreto per trasformare la tua idea in un’attività.',service:'Strategia e sviluppo di progetti digitali'},
 '/siti-web':{title:'Siti web, blog ed e-commerce su misura — RE: Flaxel',description:'Siti portfolio, siti aziendali, blog ed e-commerce: design curato, sviluppo e gestione tecnica. Scopri i piani e personalizza il tuo progetto.',service:'Progettazione e sviluppo di siti web'},
 '/marketing':{title:'Contenuti social e campagne pubblicitarie — RE: Flaxel',description:'Dalle tue foto ai contenuti social, fino alle campagne Meta, TikTok e Google. Prova il tuo stile e simula un investimento adatto alla tua attività.',service:'Contenuti social e gestione campagne pubblicitarie'},
 '/software':{title:'RE: Showroom — Il gestionale per il tuo lavoro | RE: Flaxel',description:'Clienti, ordini, magazzino e logistica in un unico flusso. Scopri i software RE: Flaxel e prova la demo con dati di esempio.',service:'Software gestionale e sistemi operativi aziendali'},
 '/features':{title:'Funzioni del software gestionale — RE: Flaxel',description:'Esplora le funzioni del gestionale RE: Flaxel: clienti, vendite, ordini, inventario e logistica, con strumenti per coordinare ufficio e magazzino.'},
 '/pricing':{title:'Piani e prezzi del software gestionale — RE: Flaxel',description:'Confronta Essential, Professional e Innovation: costi di avvio, canoni mensili e funzioni. Definiamo insieme la soluzione per il tuo lavoro.'},
 '/partners':{title:'Growth Hub: referral, affiliati e partner — RE: Flaxel',description:'Entra nella rete RE: Flaxel: referral con credito commerciale, affiliazioni, partnership e fornitori. Scopri i percorsi e le condizioni di collaborazione.'},
 '/area-clienti':{title:'Il tuo spazio — Area clienti | RE: Flaxel',description:'Accesso personale ai progetti condivisi con RE: Flaxel.',noIndex:true},
 '/demo':{title:'Prova la demo del software — RE: Flaxel',description:'Esplora il gestionale RE: Flaxel con dati di esempio. La demo non effettua ordini o pagamenti reali.',noIndex:true},
 '/studio':{title:'Creative Studio — RE: Flaxel',description:'Il laboratorio creativo RE: Flaxel per esplorare direzioni visive, contenuti e materiali.',noIndex:true},
 '/gestionale':{title:'Gestionale studio — RE: Flaxel',description:'Accesso riservato al gestionale dello studio.',noIndex:true},
 '/ads-manager':{title:'Ads Manager — RE: Flaxel',description:'Accesso riservato alle campagne e alle attività di marketing dello studio.',noIndex:true},
 '/login':{title:'Accedi all’area clienti — RE: Flaxel',description:'Raggiungi l’ingresso riservato ai clienti RE: Flaxel.',noIndex:true},
 '/privacy':{title:'Privacy — RE: Flaxel',description:'Informazioni sul trattamento dei dati e sui contatti per le richieste al sito RE: Flaxel.'},
 '/cookie':{title:'Cookie e tecnologie locali — RE: Flaxel',description:'Informazioni su cookie, archivio del browser e tecnologie utilizzate dal sito RE: Flaxel.'},
 '/terms':{title:'Condizioni commerciali — RE: Flaxel',description:'Prezzi, ambito dei servizi, durata dei piani e promozioni. Le condizioni definitive vengono concordate nella proposta dello studio.'},
 '/404':{title:'Pagina non trovata — RE: Flaxel',description:'La pagina che cerchi non è disponibile. Torna al sito RE: Flaxel per scoprire servizi e progetti.',noIndex:true},
};
