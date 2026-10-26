# Riferimento storico dello sviluppo
Per pubblicare e configurare i domini segui il README principale e docs/netlify-launch.md. Alcune indicazioni precedenti qui sotto sono state sostituite dal flusso di pubblicazione.

# Aldem CMS — Sito commerciale

Sito di **RE: Flaxel | EDO Industries**: idee, siti web, marketing e software gestionale.

Applicazione React + Vite + TypeScript completamente separata dal gestionale Aldem CMS nella root del repository.

## Avvio rapido

```bash
cd website
npm install
npm run dev
```

Il sito è disponibile su [http://localhost:5174](http://localhost:5174).

Dalla root del monorepo:

```bash
npm run website:dev
npm run website:build
```

## Pagine

| Route | Descrizione |
|-------|-------------|
| `/` | Home dello studio, servizi, portfolio e contatti |
| `/idee-realta` | Percorso dall’idea al completamento |
| `/siti-web` | Siti web e portfolio clienti |
| `/marketing` | Strategia e marketing |
| `/software` | Landing dedicata al gestionale |
| `/features` | Feature Explorer con filtri |
| `/demo` | Demo interattiva (mock data) |
| `/pricing` | Pacchetti e confronto |
| `/privacy` | Privacy policy (placeholder) |

## Modificare i prezzi

Edita [`src/data/pricing.ts`](src/data/pricing.ts):

- `priceMonthly`, `activationFee` per ogni pacchetto
- `highlights`, `cta`, `badge`, `disabled`

I prezzi sono indicativi e centralizzati in un unico file.

## Modificare le funzionalità

Edita [`src/data/features.ts`](src/data/features.ts). Ogni feature ha:

- `name`, `description`, `benefit`
- `category`, `package`, `status`, `module`

Le etichette categorie/pacchetti/stati sono in [`src/data/pricing.ts`](src/data/pricing.ts).

## Aggiungere mock data demo

I dati dimostrativi sono in [`src/demo/mock-data/`](src/demo/mock-data/):

- `clients.ts`, `products.ts`, `orders.ts`, `pallets.ts`, `emails.ts`, `suppliers.ts`

Ogni file inizia con il commento `DEMO DATA ONLY`. La demo non contatta API reali.

Per resettare lo stato demo usa il pulsante **Ripristina demo** o la action `RESET` in `DemoProvider.tsx`.

## Collegare il form contatti

### Frontend (Vite)

1. Imposta la variabile d'ambiente `VITE_CONTACT_API_URL` (es. in `website/.env`).
2. Il servizio in [`src/services/contact.ts`](src/services/contact.ts) invierà un POST JSON all'endpoint.
3. Ogni richiesta viene prima salvata nel gestionale di questo browser.
4. Senza URL configurato, il messaggio conferma solo il salvataggio locale e specifica che non è stata inviata allo studio. La ricezione delle richieste da altri visitatori richiede un endpoint condiviso.

### Netlify Functions (email reale)

Se pubblichi il sito su Netlify, puoi usare la function inclusa:

- Endpoint: `/.netlify/functions/contact`
- Function: [`netlify/functions/contact.ts`](netlify/functions/contact.ts)

Variabili d'ambiente richieste su Netlify:

- `RESEND_API_KEY`
- `CONTACT_TO_EMAIL` (la tua email, destinatario notifiche)
- `CONTACT_FROM_EMAIL` (mittente verificato su Resend)

E nel frontend:

- `VITE_CONTACT_API_URL=/.netlify/functions/contact`

## Logo e contatti

- **RE: Flaxel:** asset in `public/brand/`; wordmark in `src/components/marketing/BrandMark.tsx`.
- **Aldem product logo:** [`public/aldem-logo-white.png`](public/aldem-logo-white.png)
- **Dati azienda:** [`src/data/company.ts`](src/data/company.ts)

## Testi e i18n

- Italiano: [`src/data/content/it.ts`](src/data/content/it.ts)
- Inglese (stub): [`src/data/content/en.ts`](src/data/content/en.ts)

Per attivare l'inglese, passa `locale="en"` a `ContentProvider` in `App.tsx`.

## Build produzione

```bash
npm run build
npm run preview
```

Output in `website/dist/`.

## Struttura

```
website/
  src/
    components/   # UI, layout, marketing
    sections/     # Sezioni landing
    demo/         # Demo interattiva isolata
    data/         # Configurazione contenuti
    pages/        # Route pages
    hooks/        # useContent, useReducedMotion
    services/     # Contact form API
```

## Portfolio e branding

- Progetti e link pubblici: `src/data/projects.ts`. Non contiene prezzi dei clienti. Il link di Vyra si cambia solo qui.
- Servizi e percorso: `src/data/services.ts`.
- Stile del sito: `src/styles/reflaxel.css`.
- Lexy è sospesa con `LEXY_ENABLED = false` in `src/components/mascot/LexyProvider.tsx`; codice e asset sono conservati.
- Il modulo contatti distingue siti, marketing, software, piattaforme e progetti completi. L’invio reale richiede la configurazione delle variabili di ambiente già descritta sopra.

## Growth Hub e immagini reali

- Programmi e condizioni confermate: `src/data/partners.ts`.
- Il simulatore usa prezzi da `src/data/pricing.ts` e percentuali da `partnerTerms`.
- Candidatura: `/partners?program=affiliate#candidatura` (anche referral, solution, supplier). Il programma viene incluso nell’email e nel webhook lead.
- Per l’invio remoto occorre configurare esplicitamente `VITE_CONTACT_API_URL=/.netlify/functions/contact` e le chiavi Resend descritte sopra. Senza endpoint, le richieste restano nel browser di chi compila.
- Screenshot dei sei siti clienti in `public/projects/`, acquisiti dai rispettivi URL e ottimizzati in WebP; non sono immagini generate.
- Caroselli, parallax, rete animata, reveal e microinterazioni sono in `experience.css` e nei componenti marketing; rispettano `prefers-reduced-motion`.

### Offerta marketing

La pagina /marketing include listini contenuti per 3/6 mesi, budget Meta/TikTok/Google, simulatore e preselezione nel modulo contatti. Dati commerciali centralizzati in src/data/marketing.ts; ricerca e limiti in [docs/marketing-offerta-e-fonti.md](docs/marketing-offerta-e-fonti.md). Le richieste sono preventivi da confermare; nessun pagamento o campagna viene attivato dal sito.

Il laboratorio creativo di /marketing permette di provare concept, palette, stile, testi, formato e foto personali locali. Le scelte accompagnano le richieste dei piani. Immagini originali e prompt documentati in [docs/marketing-visuals.md](docs/marketing-visuals.md).

Il marchio nei componenti pubblici usa gli asset originali di public/brand (versioni WebP ottimizzate senza ridisegnare il logo). Marketing segue il percorso lavoro → laboratorio a tre step → piani → campagne, con costi Ads impilati e leggibili su mobile.

### Creative Studio

Il gestionale creativo è su `/studio`, con accesso anche dal mini studio marketing. Include workspace aziendali, Brand Kit, libreria immagini/prodotti, galleria di combinazioni, editor a livelli, Design Guardian, Smart Colour Match, caption, piano contenuti, batch ed esportazione PNG/JPG. L’edizione attuale conserva i dati nel browser e supporta backup JSON; non comprende ancora account o archivio cloud condiviso. Utilizzo, architettura e verifiche: [docs/creative-studio.md](docs/creative-studio.md).

## Gestionale locale RE: Flaxel

- /gestionale: clienti, servizi, progetti e Growth Hub, disponibile solo nel server di sviluppo.
- /gestionale/anteprima-cliente: anteprima sullo stesso archivio del browser, solo in sviluppo.
- /area-clienti: ingresso pubblico con presentazione e accessi in preparazione; non apre la preview.
- Salvataggio IndexedDB, backup JSON e moduli del sito collegati nello stesso browser.
- Guida e limiti: [docs/management/README.md](docs/management/README.md).
- Collegamento Supabase futuro e separazione dalla build pubblica: [docs/management/supabase-portal.md](docs/management/supabase-portal.md).
- Verifica: npm run typecheck:management, npm run test:management.
