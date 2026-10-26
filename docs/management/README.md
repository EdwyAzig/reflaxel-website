# RE: Flaxel Workspace — locale
Progetto: D:/Softwares/Flexius Industries Website. Gestionale locale solo in sviluppo: /gestionale. Anteprima cliente locale: /gestionale/anteprima-cliente. Ingresso pubblico: /area-clienti.
Il titolare ha richiesto salvataggio nel browser e rinviato il database.
La pagina pubblica di accesso e la separazione dalla preview sono descritte in [supabase-portal.md](supabase-portal.md). Nella build pubblica il gestionale locale è escluso e gli accessi restano in preparazione.

## Base Aldem
Sorgente indicata: C:/Users/stock/Desktop/Aldem Management System.
Shell.tsx e management.css riprendono e adattano la struttura di components/Sidebar.tsx e le utility di index.css/index.html: menu a gruppi, sfondo scuro, barra attiva, profilo, intestazione, card, tabelle e moduli. I moduli merceologici Aldem sono sostituiti da servizi e progetti dello studio. Non è una copia del backend Aldem. Il progetto originale sul Desktop è stato solo letto; nessuna modifica o importazione del suo database, .env, backup, documenti aziendali o credenziali.

## Moduli
Clienti e contatti; richieste dal sito; preventivi e conferma acquisti; servizi e canoni; progetti e note separate interne/cliente; materiali PNG/JPG/WebP/PDF (8 MB); richieste e risposte di assistenza; partner, referral, crediti, incassi, commissioni, liquidazioni manuali; backup completo e vista cliente.
Il catalogo legge i prezzi del sito. Budget media escluso dai canoni di servizio.
L’interfaccia è coordinata al sito (crema, lavanda, carbone e verde), con shell in WorkspaceShell.tsx, dashboard e viste in ExperienceViews.tsx e stili in workspace-experience.css. Studio e cliente hanno navigazione, dashboard e azioni distinte. Le sei viste cliente restano un’anteprima dello stesso archivio locale.
La gestione comprende schede/tabella clienti con ricerca, riepilogo cliente nel modulo, richieste con filtri e qualificazione, offerte del sito conservate nella conversione, filtri per stato degli accordi e fase progetto, catalogo per categoria e schede dei servizi cliente. Il piano software e il numero di operatori richiesti dal modulo vengono mantenuti nel riepilogo del lead.
Le sei anagrafiche iniziali derivano dal portfolio: solo nomi e URL pubblici, senza compensi storici, vendite, incassi o accordi inventati.

## Archivio
IndexedDB reflaxel-management-v1, object store workspace. Aggiornamenti transazionali con idb-keyval.update, validazione e revisione. BroadcastChannel aggiorna le altre schede della stessa origine. Non viene dichiarato un salvataggio riuscito se IndexedDB fallisce. Import con anteprima, validazione dei riferimenti e copia di sicurezza scaricata prima della sostituzione. Export cliente elimina le note interne e non include le altre anagrafiche.

I dati sono legati all’origine: http://127.0.0.1:5174, http://localhost:5174 e il dominio pubblico sono archivi distinti. Non c’è sincronizzazione tra dispositivi, browser o persone. Il disco D: contiene il codice, non l’IndexedDB del browser: esportare il JSON prima di cambiare PC, dominio o cancellare i dati del sito. Non salvare password nei materiali.

L’area cliente è una vista locale esplicita, non autenticazione o autorizzazione. Chi usa lo stesso browser può aprire la gestione e l’intero archivio. Non distribuire questa versione come portale riservato con dati di persone diverse.

## Collegamento al sito
submitContact salva una richiesta locale con deduplicazione identica per giornata e scelte del preventivo. Se VITE_CONTACT_API_URL è esplicitamente configurato tenta anche l’invio remoto; altrimenti mostra chiaramente il salvataggio locale e non promette email o consegna allo studio. Nessun dato compilato da un altro visitatore raggiunge questo archivio senza backend.
Il contatore promo dello stesso browser legge i clienti unici con acquisto promozionale confermato. Cinque posti condivisi tra Business ed E-commerce; preventivi e invii non consumano posti. Conferma rifiutata oltre il limite; annullamenti liberano il posto. Il conteggio non è disponibilità pubblica condivisa.

## Regole economiche
- Euro memorizzati in centesimi interi, percentuali in punti base.
- Referral: validazione, vendita attiva/completata e 60 giorni dall’avvio; due crediti di 25.000 centesimi, emessi una sola volta. Credito commerciale, non liquidazione in denaro.
- Affiliati: 1.500 punti base, soli canoni netti incassati del primo anno (mesi 0–11); avvio, IVA e budget pubblicitari esclusi.
- Solution partner: percentuale esplicita da accordo, 0–2.000 punti base, congelata sulla segnalazione.
- Attribuzione affiliati/partner entro 90 giorni; auto-referral, duplicati, clienti storici e clienti preesistenti alla segnalazione rifiutati.
- Commissioni liquidabili dopo 45 giorni dall’incasso. Incassi, storni e liquidazioni sono registrazioni di operazioni già avvenute, non operazioni bancarie.
- Storno incasso produce commissione negativa. La verifica tardiva di un incasso già stornato produce un saldo nullo. Un rimborso dopo una liquidazione può produrre un saldo partner negativo da compensare.
- Annullare una vendita storna i crediti referral; gli incassi restano finché non si registra il rimborso effettivo. Eventuali crediti già usati possono produrre saldo negativo.

## Verifica
npm run typecheck:management
npm run test:management
npm run build

Verifica del restyling: TypeScript del modulo e test economici passati; build di produzione completata. Controllati in browser dashboard studio/cliente, scheda e ricerca cliente, catalogo e preselezione Social Presenza a 180 €/mese per 6 mesi, moduli con tema scuro, menu e assistenza a 390 px senza overflow del documento. Nessun acquisto o incasso di prova è stato aggiunto all’archivio utente.

## Passaggio al database
Mantenere gli ID e il modello a versioni; sostituire solo l’adapter storage.ts. Aggiungere autenticazione, ruoli e autorizzazioni server, storage file, isolamento dei clienti, storico modifiche, fonte pubblica atomica per la promo e ricezione dei lead. Le regole economiche devono essere applicate dal server, non affidate al browser.
