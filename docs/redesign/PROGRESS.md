# Avanzamento redesign pubblico Reflaxel

Ramo locale `codex/redesign-reflaxel`. I cambiamenti già presenti nel checkout sono la base di questo ciclo. Il lavoro procede nell’ordine del protocollo, dal sistema condiviso alle singole pagine.

## Fase 0

| Passo | Metodo | Stato ed evidenza |
| --- | --- | --- |
| 0.1 | Impeccable `init` | COMPLETE · App React/Vite, localizzazione IT/EN/RO, separazione tra sito, demo e ambienti autenticati, inventario prezzi e prodotti nel [contesto prodotto](../../PRODUCT.md). |
| 0.2 | Impeccable `document` | COMPLETE · Tipografia, palette, spaziatura, interazioni e sistema già in uso in [DESIGN.md](../../DESIGN.md). |
| 0.3 | Playwright | COMPLETE · 57 schermate di 19 percorsi a 390, 768 e 1440 px. La demo REBITES apre il dominio dedicato con un reindirizzamento intenzionale; la prova usa un’intercettazione locale. Navigazione, lingua e form passati con dati fittizi. |
| 0.4 | Frontend Design | COMPLETE · Considerati portfolio editoriale, officina digitale e rivista indipendente. Il documento di design motiva la conferma del portfolio editoriale rispetto a riconoscibilità, chiarezza commerciale, leggibilità su telefono e capacità di estendersi a prodotti e servizi. |
| 0.5 | UX Aesthetics Audit | COMPLETE · P1: accesso clienti in fondo al menu mobile, tanto spazio prima di raggiungere le azioni. P2: dropdown dominanti, fascia header disallineata dalla griglia della home, informazioni ripetute nel footer. Le osservazioni della home precedente restano in [redesign-audit.md](../redesign-audit.md). |

## Coda di esecuzione

| Ordine | Superficie | Obiettivo | Stato |
| --- | --- | --- | --- |
| 1.1 | Header e navigazione | Rendere riconoscibili servizi, prodotti e accessi | COMPLETE |
| 1.2 | Footer | Contatti e collegamenti facilmente reperibili | COMPLETE |
| 1.3 | Sistema condiviso | Coerenza senza uniformità | COMPLETE |
| 01 | `/` | Spiegare in pochi secondi offerta, prodotti e lavori | COMPLETE |
| 02 | `/siti-web` | Presentare progetti e offerte e portare a una richiesta qualificata | COMPLETE |
| 03 | `/marketing` | Rendere comprensibili servizio, pubblicità e costi | COMPLETE |
| 04 | `/software` | Distinguere software su misura e prodotti, mostrare il lavoro reale | COMPLETE |
| 05 | `/rebites` | Rendere leggibili flusso di asporto, offerta e prova | COMPLETE |
| 06 | `/rebites/demo` | Guidare l’ingresso alla dimostrazione indipendente | TESTING |
| 07 | `/fabbriche` | Collegare flusso produttivo, simulazione e preventivo | COMPLETE |
| 08 | `/features` | Far trovare le funzioni utili al lavoro quotidiano | NOT STARTED |
| 09 | `/pricing` | Rendere confrontabili condizioni, piani e importi | NOT STARTED |
| 10 | `/partners` | Chiarire programmi, condizioni e candidatura | COMPLETE |
| 11 | `/idee-realta` | Raccontare il percorso da idea a progetto funzionante | COMPLETE |
| 12 | `/chi-siamo` | Presentare identità, persone e filosofia con fatti verificati | NOT STARTED |
| 13 | `/demo` | Far iniziare e usare il gestionale simulato | NOT STARTED |
| 14a | `/area-clienti` | Accesso su invito e aggiornamento limitato al proprio progetto | TESTED LOCALLY · configurazione Supabase da completare |
| 14b | `/login` | Reindirizzare all’area clienti con recupero della password | TESTED LOCALLY |
| 15 | `/privacy` | Rendere consultabile l’informativa | IMPLEMENTED · dati del titolare da confermare |
| 16 | `/cookie` | Rendere consultabile l’informativa cookie | IMPLEMENTED |
| 17 | `/terms` | Rendere consultabili le condizioni | IMPLEMENTED · dati del prestatore da confermare |
| 18 | `/404` e URL non validi | Tornare a una pagina utile con un’azione chiara | NOT STARTED |

Le varianti IT, EN e RO condividono la stessa implementazione. `/gestionale`, `/ads-manager` e `/studio` sono ambienti protetti o di sviluppo e rientrano nei test conservativi di accesso. Il sito REBITES indipendente e il suo gestionale rientrano soltanto nelle verifiche dei collegamenti e della demo.

## Registro

### Header · critica, struttura e direzione

Sulle schermate 390, 768 e 1440 px, il menù software presenta riquadri molto più pesanti dei collegamenti sottostanti. Quando è aperto su telefono, l’accesso cliente scende in fondo. Il logo e le azioni iniziano su un asse diverso dalla hero. La gerarchia scelta mette Servizi e Software al centro, conserva Growth Hub e Chi siamo e porta Accedi nella barra anche su telefono. I pannelli usano righe compatte, icone di prodotto e un accento limitato. Le descrizioni dei prodotti aiutano la scelta; le frasi introduttive interne al menu sono ridondanti.

Applicati `layout`, `typeset`, `clarify`, `distill`, `adapt` e `harden` alla barra. Il test Playwright copre 11 larghezze da 320 a 1920 px, selettore lingua in IT/EN/RO, hover, uscita con Esc, ripristino del focus e accessi. Passati anche `test:navigation` e `test:i18n`. La revisione Uxcel sulle schermate finali conferma una gerarchia più compatta. L’audit axe del pannello accesso aperto non ha rilevato violazioni. Schermate prima e dopo archiviate a 390, 768 e 1440 px.

### Footer · critica e intervento

Prima, i collegamenti a software e fabbriche si ripetevano e i programmi dello studio mescolavano contatti, progetti e partnership. La firma in alto aveva due frasi decorative e la parte commerciale era poco distinguibile. Il footer ora concentra logo e recapiti in una riga di contatto, riordina i percorsi in quattro gruppi, conserva i social e lascia le note legali in coda. La griglia a due colonne espone tutti i gruppi anche su telefono.

Le prove hanno confermato i collegamenti a email, telefono, social, prodotti, programmi e pagine legali, sei viewport e zero violazioni axe nel footer. Le schermate di revisione sono a 390, 768 e 1440 px.

### Sistema condiviso · estrazione

La griglia, la tavolozza di ingresso, l’altezza della header e le dimensioni minime dei controlli comparivano più volte. Estratti i valori già verificati di header, homepage e footer e documentato il sistema. Le sezioni collegate tengono conto dell’altezza variabile della barra.

Dopo l’estrazione sono passati il collaudo Playwright della header, l’audit axe del footer e i test dei canali dei moduli. Il typecheck di riferimento del checkout originale fallisce già nella mascotte e nei moduli `src/system` del gestionale dimostrativo; questi errori sono registrati nel log di partenza.

### Homepage

Clarity without blandness. Creativity without chaos. Professionalism without conformity.

Ogni pagina deve avere carattere e racconto propri dentro lo stesso marchio. Usare `distill` quando un elemento ostacola comprensione, uso o composizione. La homepage ha stabilito la direzione, poi estesa su richiesta alle pagine di prodotto, Growth Hub e Servizi.

Confronto Playwright a 390, 768 e 1440 px con l’originale Git (`b5a81d8`) e il ramo prima della correzione. L’originale dava carattere a titolo e portfolio, ma spingeva il lavoro reale verso il fondo dello schermo su telefono. Il primo redesign portava in vista offerta, azioni e progetto. Il titolo tutto serif e la semplice cornice prugna riducevano la riconoscibilità dello studio.

Provate tre composizioni con schermate effettive dei lavori. Il cartellone dava priorità a una sola immagine e il dittico riduceva le dimensioni di entrambe. Il tavolo di studio conserva una schermata grande e fa intuire la successiva con una seconda finestra. Si apre con il contrasto tra Outfit e Cormorant Garamond, una riga esplicita sull’offerta e una scelta manuale. Seguono i lavori completi in una griglia asimmetrica su fondo prugna.

La revisione visiva indipendente a 390, 768 e 1440 px ha segnalato una riga isolata nel titolo e troppi accenti in concorrenza. La seconda frase è stata accorciata. Il selettore usa una sottolineatura, la finestra posteriore resta più visibile e ogni anteprima recupera il descrittore specifico del settore.

Playwright ha verificato 24 combinazioni di lingua e larghezza (IT, EN e RO, da 320 a 1920 px), l’apertura delle sezioni e del modulo, i sei lavori, la selezione con tocco e tastiera e la preferenza di movimento ridotto. Axe non rileva violazioni sulla homepage a 390 e 1440 px. Impeccable segnala ancora la tinta carta e il viola del corsivo, entrambi ripresi dall’identità visiva. I controlli di traduzioni, navigazione, build del portale e consegna del modulo in ambiente di prova sono passati.

### Siti web

P1: il rotatore della dimostrazione cambiava automaticamente lo stile inviato al preventivo. P2: titolo generico, firma e indicatori decorativi ritardavano anteprima e prezzi soprattutto su telefono. La struttura ora mostra tipi di sito, piani e lavori effettivi nei primi passaggi. La preferenza del configuratore cambia solo con una scelta esplicita, mentre anteprima su computer e telefono e stili sperimentali restano disponibili. Il listino distingue costo di realizzazione e gestione.

Playwright ha verificato stile stabile dopo cinque secondi, modalità telefono, scelta e-commerce e trasferimento dei dati al modulo. Otto larghezze senza errori o overflow, traduzioni passate e schermate finali a tre misure.

### Marketing

P1: il messaggio iniziale non spiegava il servizio né la distinzione tra compenso e pubblicità. P2: foto inclinate, adesivi e richiami duplicati competevano con il simulatore. Una sola immagine dello studio accompagna l’azione principale verso il calcolatore, con la prova di stile disponibile e il listino identificato. Calcoli, simulatori e condizioni restano quelli del prodotto.

Playwright ha completato le tre domande, controllato il risultato e il collegamento al modulo, aperto il listino da un’ancora diretta e verificato otto larghezze. Schermata mobile con immagine, costi e azione primaria visibili.

### Software

P1: da un titolo generico era difficile dedurre se la pagina presentasse un’offerta su misura oppure Showroom. P2: elementi grafici ripetevano voci già presenti nella dimostrazione. Showroom e la sua demo aprono ora con la schermata effettiva, i piani sono visibili senza esplorare il prodotto e una sezione distingue lo sviluppo su misura da REBITES e Fabbriche. Restano le spiegazioni delle operazioni, i piani e le interazioni esistenti.

Playwright ha verificato le ancore, tutti i collegamenti della famiglia e l’ingresso alla demo Showroom da tastiera. Otto viewport senza errori e schermate finali a tre misure.

### REBITES

P2: il flusso ordine-ritiro era suddiviso su tre righe generiche; su telefono la prova si avvicinava al limite del primo schermo. Il titolo esplicita il passaggio dal menù alla cucina e il testo spiega la scelta del ritiro. I costi dei pagamenti e la possibile attrezzatura hanno una nota a parte. Restano i prezzi dei piani, l’attivazione una tantum, gli ordini al tavolo in arrivo, il form e le schermate dimostrative.

Playwright ha verificato il passaggio alla cucina con la tastiera, i piani e l’apertura del modulo. Otto viewport senza errori, test REBITES e traduzioni passati.

### Ingresso demo REBITES

P1: il collegamento manuale era al fondo di una schermata breve ma ricca di decorazioni, con 1,8 secondi di intermezzo. Le azioni e le istruzioni sono prima dell’illustrazione. Resta raggiungibile la pagina prodotto. Il reindirizzamento conserva invito e modalità collaborativa e parte dopo un intermezzo più corto o subito con movimento ridotto.

### Direzione espressiva delle pagine commerciali

| Superficie | Decisione di design |
| --- | --- |
| RE: Showroom | La schermata del gestionale e il percorso preventivo–ordine–consegna precedono il resto della famiglia software. |
| RE: Fabbriche | La mappa dei reparti mette in vista la commessa di esempio, gli stati e il collegamento alla simulazione di produzione. |
| REBITES | Il menù e la cucina guidano l’apertura. Le schermate conservano il contesto dimostrativo e gli accessi a prova, piani e gestionale. |
| Growth Hub | La mappa apre il riepilogo del programma selezionato con il collegamento alle sue condizioni. |
| Idee → Realtà | La cartolina illustrativa introduce il laboratorio. Le fasi seguono la selezione di chi visita la pagina, con tocco e tastiera. |
| Siti web | Un banco di lavoro scuro incornicia il simulatore di sito, con controlli per dispositivo e settore. |
| Marketing | Il set fotografico apre la pagina, con il simulatore e la distinzione tra servizi e budget pubblicitario in vista. |
| Servizi | L’indice ha collegamenti diretti e un ingresso «Tutti i servizi» nel menu desktop e mobile. |

Confronto visivo indipendente a 390 e 1440 px. La barra fissa duplicava le azioni nel primo schermo e la sintesi del Growth Hub aveva bisogno del nome del programma. La barra si attiva dopo le azioni iniziali e il riepilogo si aggiorna con il nome del percorso.

Playwright ha verificato le otto superfici a otto larghezze da 320 a 1920 px, i percorsi interattivi principali, l’attivazione della barra mobile, i collegamenti del menu e le localizzazioni. Axe non ha rilevato violazioni nelle aperture e nell’indice Servizi a 390 e 1440 px. La build locale e i controlli di portale, navigazione, traduzioni, modulo di prova, Fabbriche e REBITES sono passati.
