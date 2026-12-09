# REBITES nel sito Reflaxel

Implementazione del 3 dicembre 2026. La presentazione usa lo stile Reflaxel con accenti arancioni, schermate autentiche del prodotto e animazioni che rispettano la preferenza di movimento ridotto. Le immagini rappresentano la demo Istanbul Kebab, non un cliente attivato.

## Percorsi

- `/rebites`: presentazione, viste cliente/cucina/gestore, funzioni, prezzi proposti e ingresso al locale.
- `/rebites/demo`: demo incorporata a schermo intero, separata dalla demo RE: Showroom già presente in `/demo`.
- Le varianti `/it/rebites`, `/en/rebites` e `/ro/rebites` funzionano con le traduzioni esistenti. L’indirizzo breve `/rebites` resta utilizzabile senza essere riscritto.
- `https://nomeazienda.bites.reflaxel.com/`: link pubblico del menù, da aggiungere anche alla scheda Google Maps.
- `https://bites.reflaxel.com`: ingresso diretto al gestionale REBITES.

I pulsanti di accesso nella pagina commerciale, nell’header, nella barra mobile e nella sezione REBITES del gestionale studio aprono direttamente `https://bites.reflaxel.com`. Il sito commerciale non chiede il nome del locale e non costruisce sottodomini per l’accesso.

## Collegamento alla piattaforma

Il motore ordini rimane nel progetto Kebab Systems, con un solo backend e lo stesso database Supabase per menù, impostazioni e ordini del singolo locale. Il dominio identifica una sede nel registro del server; non sostituisce l’autenticazione. Proprietario e locale vengono verificati nelle API e nella gestione. Non si installa una copia del software per ogni azienda.

La demo usa spazi personali e dati dimostrativi, separati dai locali reali. Il reset e il rinnovo dopo 24 ore restano quelli del backend. Il token pubblico di invito e il parametro `area=collabora` vengono conservati quando si apre la demo da Reflaxel.

Impostazione unica nel build environment di Reflaxel:

```text
VITE_REBITES_DEMO_URL=https://rebites.netlify.app/demo
```

Usare il dominio effettivamente pubblicato, per esempio `bites.reflaxel.com` solo dopo averlo collegato al backend. Non inserire chiavi Supabase nella build commerciale. La variabile è ora impostata anche in netlify.toml con l’indirizzo pubblico comunicato dall’utente. Se rimossa, la pagina mostra la demo in preparazione; non invia i visitatori a localhost. In sviluppo la demo usa `http://127.0.0.1:5173/demo`.

Configurazione unica del backend, dopo l’attivazione dei domini:

```text
REBITES_TENANT_DOMAIN=bites.reflaxel.com
DEMO_PUBLIC_URL=https://reflaxel.com/rebites/demo
PLATFORM_SITE_ORIGIN=https://reflaxel.com/rebites
```

Il provider di hosting deve instradare i sottodomini dei locali verso lo stesso backend e fornire HTTPS valido. Una configurazione wildcard è possibile solo se supportata dall’hosting scelto; in alternativa si aggiungono i domini dei singoli locali. Questo codice non modifica DNS o certificati. Anche gli URL di ritorno di Supabase Auth devono essere configurati per i domini effettivamente usati. L’eventuale registrazione di un nuovo account resta sul backend con email verificata.

## Interfaccia e contenuti

La header ha due menu principali: **Web & Comunicazione** e **Software**. Il primo contiene Idee → realtà, Siti web e Marketing; il secondo RE: Showroom, RE: Fabbriche e REBITES. Si aprono al mouse o al clic; sul telefono funzionano come liste espandibili. Escape, clic esterno e navigazione richiudono il menu.

Le schermate si aprono in un dialogo nativo con dimensione originale, adattamento, apertura del file e chiusura da tastiera. Le immagini dei telefoni e dell’esempio del dominio sono intere: nessun ritaglio in basso. I contenuti rimangono visibili anche prima dell’animazione di ingresso.

Lil Bites propone l’asporto a 30 euro/mese con 50 euro di attivazione una tantum. ReBites propone asporto più sala a 50 euro/mese con 100 euro di attivazione una tantum: ordini e QR al tavolo sono chiaramente In arrivo e non vengono attivati o venduti dal sito. IVA e condizioni restano da specificare. La pagina non incassa pagamenti né dichiara attivi conti business non collaudati.

## Verifiche

`npm run typecheck:rebites`, `npm run test:rebites`, `npm run build`, `npm run test:release` e `npm run test:portal-build` controllano i nuovi componenti, gli URL di accesso, la configurazione della demo e la pubblicazione. Le altre modifiche già presenti nel progetto non vengono incluse o dichiarate risolte da questo intervento.

Nel browser: viste e funzioni a 320/390/768/1440 px, menu mobile e desktop, immagini intere e ingrandimento sugli stessi formati, inglese/romeno, demo incorporata e ritorno alla presentazione. Il collaudo dei domini pubblici richiede DNS, hosting, indirizzo del backend e account effettivi. Le prove con viewport emulato non equivalgono a un collaudo su telefoni fisici.

## Movimento della presentazione (3 dicembre 2026)

La pagina conserva struttura, immagini e proposte. Le viste Cliente/Cucina/Gestore ruotano ogni 7 secondi; Menù/Ordini/Il locale/Pagamenti ogni 8. Testi e schermate hanno dissolvenze e piccoli movimenti di profondità. L’altezza delle descrizioni è riservata per evitare salti durante il cambio.

L’oscillazione riprende il linguaggio di RE: Showroom: inclinazione contenuta con mouse e movimento più lieve sul telefono. Le sequenze si fermano durante hover, focus sui contenuti, ingrandimento, scheda nascosta o sezione fuori vista. Pausa/Riattiva animazioni controlla entrambe le sequenze; il comando di ripresa funziona anche mantenendovi il focus. La preferenza di movimento ridotto disabilita automaticamente cicli e trasformazioni.

Verificati nel browser il ciclo delle tre viste, le quattro funzioni, selezione manuale, tastiera, pausa e ripresa, immagine ferma oltre un intervallo ed Escape con ritorno del focus. Le sette schede sono state percorse a 320/768/1440 px, senza overflow e con altezza stabile; a 390 px verificati anche ripresa e ingrandimento mediante tocco diretto e tastiera. Nessun errore console nel percorso osservato. Preferenza del sistema e dispositivi fisici non modificati per il collaudo.

## Demo pubblica collegata

La demo definitiva indicata dall’utente è https://bites.reflaxel.com/demo. Il vecchio indirizzo Netlify viene normalizzato al dominio definitivo anche se rimane in una variabile di hosting. /rebites/demo la apre automaticamente a schermo intero, conservando invito e area collaboratore. Il dominio Netlify è diverso dal sito commerciale: la navigazione diretta conserva la sessione SameSite=Lax anche nei browser mobili che limitano i cookie incorporati. Il percorso iframe resta disponibile per backend nello stesso sito, dopo il collegamento dei domini. Nessun cookie di autenticazione viene reso meno restrittivo.

## Richiesta di prova dedicata (4 dicembre 2026)

La CTA Voglio provarlo nel mio locale affianca Prova la demo e raggiunge #prova-locale, nella pagina REBITES. Le schede precompilano il piano di interesse. Il modulo breve chiede locale, nome, email, telefono facoltativo e consenso; la nota è facoltativa ed espandibile. Non è un acquisto né una promessa di prova gratuita con durata definita.

Usa submitContact e il trasporto già configurato: in produzione Netlify Forms (reflaxel-projects), oppure l’endpoint contatti opzionale. source=rebites-trial, program=REBITES, nome del piano e messaggio dedicato distinguono queste richieste dalle altre. Il messaggio ricorda che il servizio al tavolo è futuro. L’anteprima locale salva nel dispositivo e lo dichiara prima e dopo l’invio; successo pubblico soltanto dopo risposta remota positiva. Le prove automatiche simulano il trasporto e non inviano messaggi.

## Ingresso animato e nitidezza (9 dicembre 2026)

L’ingresso usa un’illustrazione vettoriale animata: menù sul telefono, ordine, confezione e comanda in cucina, con una versione statica per movimento ridotto. La navigazione a schermo intero conserva invito e area collaboratore. La hero mantiene dimensioni, inclinazione delle schermate e telefono sovrapposto originali; elimina soltanto le trasformazioni 3D annidate e le dissolvenze sovrapposte che riducevano la leggibilità. Le immagini usano le loro proporzioni reali e hanno un comando di ingrandimento visibile.
