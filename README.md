# RE: Flaxel | EDO Industries

**REBITES, 3 dicembre:** pagina `/rebites`, demo dedicata in `/rebites/demo`, accesso ai locali `nomeazienda.bites.reflaxel.com` e nuova header Web & Comunicazione / Software. Otto schermate reali ottimizzate, viste esplorabili e immagini ingrandibili. Collegamenti, configurazione unica e limiti di pubblicazione: [guida REBITES](docs/rebites.md).

Siti web, marketing, idee e software. Repository del sito RE: Flaxel, con anteprima social originale dedicata a Lexy, simulazioni commerciali e ingresso all’area clienti.

![RE: Flaxel — Lexy e i servizi dello studio](public/social/reflaxel-lexy-1200x630.png)

## Pubblicazione su Netlify

Importa questa repository dal tuo account Netlify. Branch `main`, cartella base vuota, build `npm run build`, output `dist`, Node 22. `netlify.toml` contiene la configurazione.

**Abilita Forms → Enable form detection e ridistribuisci** per ricevere le richieste nel form `reflaxel-projects`. Le notifiche email si configurano nel pannello Netlify. Supabase non è necessario per questo primo rilascio.

Indirizzo iniziale: `reflaxel.netlify.app`, se disponibile nel tuo account. Dominio definitivo: `reflaxel.com`. La build usa `https://reflaxel.com` come origine canonica; `VITE_SITE_URL` resta disponibile solo per build intenzionalmente destinate a un’altra origine pubblica.

Guida completa: [pubblicazione, domini e moduli](docs/netlify-launch.md).

## Sviluppo

```sh
npm ci
npm run dev
```

Apri `http://127.0.0.1:5174/`. Il gestionale locale è su `/gestionale`; la sua anteprima cliente su `/gestionale/anteprima-cliente`. Entrambi sono strumenti di sviluppo esclusi dalla build pubblica. L’area pubblica `/area-clienti` presenta il portale e mostra gli accessi in preparazione.

## Verifiche

```sh
npm run typecheck:management
npm run test:management
npm run test:contact
npm run build
npm run test:portal-build
npm run test:release
npm run audit:publish
```

La CI verifica il nuovo modulo, le regole economiche, i moduli contatto e il pacchetto di pubblicazione. Gli errori TypeScript preesistenti nel vecchio sistema demo non sono dichiarati risolti.

## Contenuti e riferimenti

- [Traduzioni IT / EN / RO e selettore con bandiere](docs/translations.md)
- [Copy per il lancio e la pubblicità](docs/launch-copy.md)
- [Immagine social: asset, riferimenti e prompt](docs/social-image.md)
- [Gestionale locale e salvataggio nel browser](docs/management/README.md)
- [Area clienti e futuro adapter Supabase](docs/management/supabase-portal.md)
- [Creative Studio](docs/creative-studio.md)
- [Studio: accessi clienti e attivazione Supabase](docs/studio-supabase.md)
- [Riferimento storico dello sviluppo](docs/development-reference.md)

Prezzi e offerte: `src/data/websiteOffers.ts`, `marketing.ts`, `marketingInvestment.ts`, `pricing.ts`. Portfolio: `src/data/projects.ts`, senza compensi dei clienti. Metadati: `src/data/seo.ts`.

Lexy resta sospesa come assistente nel sito; è utilizzata nell’anteprima social. File di lavoro, cache, backup browser, `.env` e credenziali non fanno parte della pubblicazione.
