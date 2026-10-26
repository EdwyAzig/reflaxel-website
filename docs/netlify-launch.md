# Pubblicare RE: Flaxel su Netlify

Repository prevista: `EdwyAzig/reflaxel-website`, privata. Il codice resta nella cartella D:/Softwares/Flexius Industries Website. Non servono chiavi Supabase per pubblicare l’attuale ingresso clienti.

## Primo collegamento

1. In Netlify scegli **Add new project → Import an existing project → GitHub** e autorizza la nuova repository privata.
2. Scegli il branch `main`. Base directory: vuota (root). Build: `npm run build`. Publish directory: `dist`. Node: 22. Funzioni: `netlify/functions`. La configurazione è già in `netlify.toml`.
3. Scegli il nome `reflaxel` per l’indirizzo `reflaxel.netlify.app`, se disponibile nel tuo account. Il repository non prenota questo nome. Se Netlify assegna un altro indirizzo, la sua variabile `URL` viene usata automaticamente per canonical, sitemap e metadati social.
4. Apri **Forms**, abilita **form detection** e avvia un nuovo deploy. Il form atteso si chiama **reflaxel-projects**. Attiva le notifiche email dal pannello Netlify se vuoi riceverle nella tua casella.
5. Dopo il deploy fai una richiesta reale di verifica e controllala nel pannello Forms, inclusi servizio e riepilogo delle scelte. Le prove automatiche nel repository simulano il trasporto e non inviano email.

I moduli pubblici usano Netlify Forms tramite `VITE_CONTACT_DELIVERY=netlify`, già impostato nel file di configurazione. Non dipendono dal browser del titolare. L’archivio browser del gestionale rimane locale e non è un archivio condiviso dei lead Netlify.

L’alternativa Resend è conservata: serve impostare esplicitamente `VITE_CONTACT_API_URL=/.netlify/functions/contact` e i segreti server elencati in `.env.example`. Per usare soltanto Forms non impostare quel valore. Non caricare `.env`, token o chiavi nella repository.

## Passaggio a reflaxel.it

`reflaxel.netlify.app` è l’indirizzo iniziale; `reflaxel.it` è il dominio definitivo indicato dal proprietario. Non abbiamo modificato DNS o pubblicato il sito da questa chat.

1. Aggiungi `reflaxel.it` e, se desiderato, `www.reflaxel.it` in Domain management.
2. Configura il DNS secondo i valori mostrati nel tuo pannello Netlify, verifica HTTPS e scegli il dominio primario.
3. Ricostruisci il sito. Se `URL` ora indica il dominio corretto, i metadati lo seguiranno. Per fissarlo esplicitamente imposta `VITE_SITE_URL=https://reflaxel.it` e ridistribuisci.
4. Controlla `/sitemap.xml`, `/robots.txt` e il canonical di una pagina. Una pagina ha un solo canonical: i due domini non vengono dichiarati contemporaneamente come principali.
5. Verifica il dominio e invia la sitemap in Google Search Console. L’indicizzazione e il posizionamento dipendono dal motore di ricerca.

## Cosa produce la build

- App React con asset compilati e immagine social nuova con Lexy, PNG e JPEG 1200 × 630.
- HTML con title, description, canonical, Open Graph, Twitter Card e JSON-LD per ogni pagina pubblica: i metadati sono presenti senza dover eseguire JavaScript. Il contenuto interattivo dell’app resta renderizzato da React nel browser.
- Sitemap del dominio attivo; esclusione di demo, studio e area cliente. Deploy preview e branch deploy ricevono robots/noindex dedicati.
- Route note verso il rispettivo HTML; pagina 404 e status 404 per percorsi sconosciuti.
- Dichiarazione statica del form, leggibile dal rilevamento di Netlify.
- Nessun gestionale locale nella build pubblica. `/gestionale` rimanda all’ingresso clienti, che mostra accessi in preparazione. Nessun login finto.

La promo primi cinque clienti resta a conferma manuale: aggiorna `websitePromotion.confirmedClients` dopo gli acquisti effettivi e ricostruisci, finché non sarà collegato il database. Il numero del gestionale locale non è un contatore condiviso pubblico.

## Verifiche ripetibili

```sh
npm ci
npm run typecheck:management
npm run test:management
npm run test:contact
npm run build
npm run test:portal-build
npm run test:release
npm run audit:publish
```

Il controllo TypeScript generale del vecchio sistema demo ha errori preesistenti: la CI controlla i nuovi moduli e compila l’intero sito con Vite. Non dichiara quel controllo globale superato.

I dati fiscali, l’indirizzo e il nome legale non sono stati aggiunti su richiesta del proprietario. Non sono stati inseriti pixel pubblicitari o nuove piattaforme analytics.

## Riferimenti ufficiali

- [Netlify: configurazione nel repository](https://docs.netlify.com/build/configure-builds/file-based-configuration/)
- [Netlify: variabili di build](https://docs.netlify.com/build/configure-builds/environment-variables/)
- [Netlify: rilevamento e moduli JavaScript](https://docs.netlify.com/manage/forms/setup/)
- [Google: SEO dei siti JavaScript](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [Open Graph](https://ogp.me/)
