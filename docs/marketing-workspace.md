# RE: Flaxel Marketing Workspace

## Integrazione scelta

Ambiente operativo separato in `/it/ads-manager` (anche sotto gli altri prefissi lingua), disponibile in sviluppo come il gestionale. Il sito pubblico e lo Studio mantengono le rispettive funzioni. Nessuna AI nel prodotto.

Riutilizziamo le anagrafiche e i materiali di `src/management`, il Brand Kit, la libreria e l'editor di `src/studio`, e i prezzi dei servizi in `src/data/marketing.ts`. I 67 originali in `ReFlaxel Marketing/Marketing Knowledge` rimangono invariati. Il nuovo archivio contiene riferimenti, profili commerciali, campagne, esecuzioni e risultati; non contiene copie delle anagrafiche, dei brand o delle immagini dello Studio.

## Dati e pagine

- Cliente del gestionale → un profilo marketing → un Brand Kit dello Studio.
- Profilo → settore, pubblico, area, offerta, concorrenti, tono, linee guida, account e verifica del brand.
- Cliente → campagne; ogni campagna conserva una copia versionata della procedura, risposte, verifiche, responsabili, prove, revisioni, date e riferimenti alle lezioni.
- Campagna → progetti dello Studio tramite ID, senza un secondo editor.
- Campagna → rilevazioni manuali dei KPI per periodo e decisioni successive.
- Home cliente, campagne, brand, materiali, biblioteca, calendario, risultati e archivio hanno navigazione dedicata.

Le procedure sono separate dalle esecuzioni: una modifica futura dei template non riscrive i lavori esistenti. Le condizioni dipendono dal profilo; gli step obbligatori richiedono risultati e verifiche. Beginner espande i passaggi; Advanced conserva gli stessi controlli. Una modifica a una fase già verificata invalida le verifiche successive.

## Conoscenza trasformata in operazioni

L'indice dei Markdown non è il metodo operativo. I testi vengono letti integralmente e analizzati per produrre procedure originali, raccogliere le scelte di strategia e definire dati e prove richiesti. Le ripetizioni fra fonti vengono consolidate; attività con destinatari differenti rimangono distinte. Non viene eseguita una conversione automatica paragrafo → checkbox.

I batch `operations/strategy.json`, `content.json` e `paid.json` conservano l'analisi e le procedure. I file `*-consolidation.json` fondono le sovrapposizioni fra i batch senza perdere riferimenti. `npm run compile:marketing` controlla ID, istruzioni dei tre livelli, campi, metodi alternativi e copertura di ogni sezione, poi genera il catalogo operativo e una matrice di rendicontazione separata, caricata solo nell'area di manutenzione.

Il catalogo completo è organizzato per risultato/fase e servizio. La vista iniziale mostra pochi ingressi; la ricerca trova informazioni nelle istruzioni, nei campi e nelle strategie. Ogni campagna parte da un sottoinsieme essenziale curato, al quale si possono aggiungere azioni pertinenti. Le istruzioni, la scelta del metodo e gli output diventano parte della singola esecuzione. L'operatore vede un passaggio e un campo per volta; può riutilizzare il contesto già raccolto.

I livelli regolano quanto aiuto mostrare: “Guidami” apre gli esempi, “So già qualcosa” li lascia a disposizione, “Vado veloce” porta direttamente ai campi da compilare. Le spiegazioni complete rimangono accessibili in tutti i livelli. Gli standard di verifica rimangono gli stessi. Ricerca e account possono procedere in parallelo; produzione, approvazione e pubblicazione dipendono dai risultati richiesti. Cambiare una fase verificata invalida i controlli che ne dipendono, senza annullare i rami indipendenti.

## Interfaccia visuale e linguaggio quotidiano

La creazione di una campagna si svolge in una pagina, senza finestra modale: servizio, obiettivo, quantità di aiuto, piano e riepilogo. Le scelte usano il catalogo prezzi del sito; gli accordi diversi rimangono modificabili. Il nome combina cliente, numero progressivo da 301 e servizio. Il numero viene assegnato nella transazione di salvataggio, così due schede non generano lo stesso numero. Il ciclo iniziale di 30 giorni è distinto dalla durata contrattuale del servizio.

Il selettore IT/EN aggiorna l’interfaccia e le istruzioni senza ricaricare la pagina o tradurre le risposte dell’operatore. `guided-copy-a.json` e `guided-copy-b.json` contengono le 235 azioni riscritte nelle due lingue, con domande, esempi, verifiche e 100 scelte di strategia. I testi cambiano registro, non i risultati richiesti: `details` conserva tutti i passaggi originali in parole quotidiane; `steps` serve come orientamento iniziale. `guided-core.json` copre anche le azioni base e gli archivi precedenti. Gli originali rimangono un approfondimento facoltativo.

`field-options-a.json` e `field-options-b.json` classificano tutti i 475 campi delle procedure: 418 offrono scelte singole o multiple e 57 raccolgono dati specifici del cliente. Le 2.216 opzioni bilingui derivano dai metodi analizzati. Non si chiede all’operatore di riscrivere il metodo: le note aggiuntive sono facoltative; link, numeri e contenuti specifici si raccolgono in campi mirati. `field-options-core.json` contiene i casi base e gli adattamenti contestuali. Per i profili social, per esempio, si sceglie Facebook, Instagram, entrambi, nessuno o da verificare. I link compaiono solo quando servono, recuperando quelli già presenti nel cliente. Se va preparato un profilo mancante, il passaggio successivo raccoglie il suo link effettivo.

Le scelte e le definizioni dei campi si conservano separatamente nel lavoro e nei backup. Il cambio lingua mantiene la selezione; gli archivi precedenti conservano le risposte testuali. Scegliere un’opzione non completa l’attività né spunta i controlli. La conclusione richiede ancora verifiche e prove effettive. Al completamento della preparazione dei profili, i link aggiornano la scheda condivisa del cliente e richiedono di ricontrollare le attività dipendenti delle altre campagne. `npm run compile:field-options` genera il catalogo; `npm run test:field-options` verifica copertura, scelta, dati richiesti, compatibilità e conservazione dei controlli.

`npm run compile:guided` riunisce e valida i testi; `npm run test:guided` controlla che il file generato sia aggiornato e che nessun campo, verifica, metodo o passaggio sia stato perso. I controlli dei lavori continuano a usare le chiavi e i valori originali: cambiare lingua non annulla le spunte o le risposte.

Dieci illustrazioni originali in `public/images/marketing-workspace` accompagnano servizi, persone da raggiungere, obiettivo, budget e completamento. Manifest e prompt sono in `output/imagegen/marketing-workspace-manifest.json` e `marketing-workspace-prompts.md`. Le illustrazioni non rappresentano schermate delle piattaforme. I pulsanti verso gli strumenti e gli aiuti ufficiali rimangono disponibili mentre si compila; le attività da svolgere nel workspace non inviano a un Ads Manager generico.

## Originali e tracciabilità

`npm run index:marketing` genera un indice con ID del frontmatter, categorie, titoli, sezioni e SHA-256 dei file. Il lettore degli originali è un approfondimento facoltativo; carica i Markdown quando servono e non esegue HTML. Le revisioni dei contenuti originali si conservano nella cronologia del repository; l'hash identifica la versione collegata all'esecuzione. Non si inventano contenuti per coprire argomenti mancanti. `operations/source-cautions.json` distingue parti incomplete, regole datate e verifiche ufficiali: i numeri degli esempi non diventano raccomandazioni automatiche di spesa.

## Esempio di lavoro

Selezionare un cliente reale, completare il Brand Hub e creare una campagna Meta Ads. Raccogliere brief e prova di accesso; usare le sezioni di segmentazione e advertising per definire pubblico e test. Aprire lo Studio con il Brand Kit collegato, creare il contenuto e collegarlo alla campagna. Registrare revisore ed esito, poi data e URL di pubblicazione effettiva. Registrare i KPI del periodo e la decisione per il ciclo successivo. Pianificare una data non pubblica annunci sulle piattaforme.

## Incrementi

1. Base locale: clienti condivisi, brand, catalogo di azioni e strategie analizzate per i sei servizi, procedure contestuali, Studio, revisione, calendario, planner e KPI manuali.
2. Manutenzione: editor amministrativo delle procedure, confronto delle revisioni, ricorrenze, gestione avanzata delle licenze e allegati.
3. Edizione condivisa: backend, autenticazione, ruoli server, isolamento dei clienti, object storage, migrazione dei backup e audit server.
4. Integrazioni ufficiali delle piattaforme dopo il collegamento degli account; aggiornamento periodico dei passaggi con documentazione ufficiale.

## Confini

Questa prima versione usa IndexedDB e lo stesso browser/origine del gestionale e dello Studio. Richiede l’accesso dello studio, condiviso con gestionale e Creative Studio sul server locale; configurazione in [reflaxel-client-accounts.md](reflaxel-client-accounts.md). Non offre ruoli per più operatori, collaborazione tra dispositivi, invio ai social o acquisto di pubblicità. Nomi di operatori e revisori sono registrazioni locali, non identità autenticate. L'archivio si esporta prima di cambiare origine o browser. I backup del gestionale, dello Studio e del marketing devono viaggiare insieme; il backup completo dell'hub include tutti e tre.

Il planner è un calcolo per scenari con ipotesi inserite dall'operatore, non una previsione della piattaforma o una garanzia di posizionamento. SEO e Local SEO non acquistano ranking. Le lezioni sono fonti interne da valutare: i dettagli di interfaccia e i numeri storici non diventano automaticamente regole aggiornate.

Il planner confronta scenari, calcola il budget necessario sotto le ipotesi per un numero desiderato di contatti e permette di documentare quote per variante e riserva. Sono divisioni matematiche, non istruzioni automatiche di spesa o previsioni. Il confronto con il margine include il compenso mensile indicato.

## Verifiche

### Esperienza del lavoratore

Il percorso operativo usa una scena alla volta: guida, scelta del metodo, singola informazione e verifica finale. La mappa completa è chiusa inizialmente. Le transizioni e le selezioni usano Framer Motion; fondali morbidi, segmenti di avanzamento e conferme accompagnano i gesti. Il riepilogo celebrativo compare soltanto dopo il salvataggio riuscito e distingue il lavoro completato da quello inviato in revisione. Il prossimo passo richiede un gesto esplicito. Nessun punteggio fittizio, audio o avanzamento per semplici click. La preferenza `prefers-reduced-motion` riduce il movimento; il lavoro salvato riparte dal primo campo mancante.

`npm run compile:marketing`, `npm run typecheck:marketing`, `npm run test:marketing`. Il test controlla integrità degli originali, completamento dei sei percorsi, assenza di blocchi permanenti, rami paralleli, invalidazione delle approvazioni, isolamento delle definizioni, periodi dei KPI, planner e import non sicuri. La CI include questi controlli. La build pubblica viene verificata per escludere modulo operativo, database locale e originali Markdown.
