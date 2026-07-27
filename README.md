# Aldem CMS — Sito commerciale

Sito marketing ufficiale di **Flexius Industries** per presentare e vendere **Aldem CMS**.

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
| `/` | Landing page completa |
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
3. In **sviluppo** (dev) senza URL configurato, il form può funzionare in modalità demo (log console).
4. In **produzione** il form **non** deve mai mostrare successo se l'endpoint manca: fallisce chiaramente.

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

- **Flexius logo:** [`public/flexius-logo.png`](public/flexius-logo.png)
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
