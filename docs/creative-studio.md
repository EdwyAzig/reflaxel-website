# Reflaxel Studio

Workspace creativo su `/studio`, nel progetto React/Vite esistente. Parte dai clienti e collega identità, materiali, prodotti, grafiche, testi, revisioni e consegne. Richiede l’accesso dello studio, condiviso con gestionale e Ads Manager sul server locale; configurazione in [reflaxel-client-accounts.md](reflaxel-client-accounts.md). Nessuna API AI e nessuna pubblicazione automatica di annunci.

## Funzioni operative

1. **Clienti e workspace**: uno spazio per azienda con email, referente, linee guida, tono di voce e direzione preferita. La home mostra materiali, template e stato dei progetti.
2. **Brand Kit**: colori, logo, font, descrizione, CTA e hashtag riutilizzabili. La galleria applica inizialmente la palette del cliente; la scelta può essere disattivata.
3. **Company Library**: foto, prodotti e fondali, descrizione, prezzo, tag, origine e diritti. Gli asset sono privati del cliente oppure esplicitamente globali. Le immagini marketing iniziali sono concept illustrativi: non superano i controlli di consegna finché non vengono sostituite o verificate.
4. **Creative Gallery**: 96 strutture di base da sei direzioni, quattro layout e quattro trattamenti. Quattro formati e quattro intenti: prodotto, offerta, novità e testimonianza. Sono composizioni con regole, non combinazioni casuali o migliaia di template disegnati separatamente.
5. **Quick Design / Pro Editor**: un documento condiviso, editor Pro iniziale con strumenti a sinistra, canvas centrale e proprietà/livelli a destra. Testo modificabile direttamente, font, preset, interlinea, tracking, allineamento, contorno e ombre. Selezione multipla, gruppi, allineamento/distribuzione, coordinate numeriche, zoom, pan, guide e snapping disattivabile con Alt. Undo/redo, copia/incolla interna al documento e duplicazione. Canvas Pro, trasformazioni Quick ed esportazioni usano lo stesso renderer Fabric.
6. **Background Remover**: un clic sul prodotto per inizializzare la selezione OpenCV, pulizia delle componenti isolate e dei piccoli fori, estrazione con rettangolo e pennelli Conserva/Rimuovi con vincoli rigidi. Magic Remove per colore resta per fondali uniformi. Anteprime trasparente/chiara/scura/originale, undo, bordi morbidi e correzione dell’alone. Salva un nuovo PNG senza sovrascrivere l’originale.
7. **Product FX**: Clean, Royal, Editorial e Neon con fondale, luce, ombra, pedana e riflesso separati. Luce e ombra regolabili. Salvataggio come stile aziendale e riuso con Batch Creator, mantenendo i livelli personalizzati.
8. **Scene Library**: otto fondali procedurali originali, tra marmo, pietra, carta, neon e ambienti da studio. Globali e riutilizzabili commercialmente. Rigenerazione: `node scripts/generate-studio-backgrounds.mjs`.
9. **Smart Colour Match**: istogramma dei pixel, armonie cromatiche e classifica dei fondali con sufficiente contrasto fra colori dominanti. Non riconosce semanticamente il prodotto: sulle foto ambientate può rilevare il fondo.
10. **Design Guardian**: contrasto sui fondi uniformi, testo che non entra, ingombri, margini social indicativi, griglia, gerarchia, palette e densità. Distingue problemi da consigli. Correzioni assistite per contrasto, ingombri, testo, margini, allineamento, gerarchia e ombra. Fotografie, trasparenze e rotazioni richiedono anche un controllo visivo.
11. **Content Builder e testi**: caption salvate nel progetto; libreria aziendale di titoli, testi commerciali, CTA e hashtag richiamabili. Cambiare la caption invalida la revisione precedente.
12. **Piano contenuti**: bozze, revisione, pronto e date previste. È un calendario operativo, senza scheduler social.
13. **Revisioni**: storico dei riscontri legato alla versione della grafica e della caption. Una modifica creativa riporta il progetto in bozza; cambiare la data non invalida il riscontro. I verbali locali indicano autore e riferimento, senza presentarli come identità autenticate.
14. **Consegna cliente**: ZIP per revisione con watermark BOZZA, oppure consegna finale. PNG alla risoluzione del formato, TXT con caption, calendario CSV, anteprima HTML autonoma, manifest dei diritti e JSON modificabile. Contiene soltanto il cliente scelto e gli asset usati. La consegna finale richiede riscontro attuale, stato Pronto, caption, diritti verificati e assenza di problemi Guardian misurabili.
15. **Cloud e accessi**: SDK e adapter Supabase, schema, bucket privato e ruoli proprietario/editor/reviewer. Attivazione in [studio-supabase.md](studio-supabase.md). Il progetto reale deve essere configurato e collaudato prima degli accessi ai clienti.
16. **Industry Packs**: 48 template di contenuto originali, dodici per edilizia, showroom, SaaS e beauty. Dodici geometrie riutilizzabili: protagonista, split, prima/dopo, griglia, collage, scheda, sequenza, testimonianza, confronto, dashboard, dato e contatto. Adattamento ai quattro formati e controlli Guardian per fotografie distinte, campi da completare, fonti, validità e autorizzazioni.
17. **Business DNA**: settore, personalità e pubblico, oltre a logo, colori e font. Inter, DM Sans, Playfair Display, Space Grotesk, Bebas Neue e Cormorant Garamond, con subset latini estesi e licenze distribuite. Font aziendali WOFF2/TTF/OTF fino a 2 MB, nome e licenza obbligatori, salvati con il brand e disponibili in riapertura/export. Un font in uso non può essere rimosso.
18. **Variation Engine 2.0**: ricomposizione esplicita della struttura, fondali e direzione tipografica indipendenti. Card, raggi, spaziature interne e ombre modificabili per famiglia. Le modifiche strutturali possono essere annullate; gli slot personalizzati vengono conservati.
19. **Trend e ispirazioni**: riferimenti editoriali con fonte e data di verifica, filtri per settore e obiettivo, principi e applicazioni. Moodboard del singolo cliente con link HTTPS e note. Non esegue scraping, analisi automatica degli annunci o importazione delle creatività altrui.

## Uso del Pro Editor

**Pack per settore → Progetta da zero** apre un documento vuoto; i template aprono lo stesso Pro Editor. La barra sopra il documento passa a **Quick Design**, mantenendo livelli e font. Il cambio struttura Quick ricompone il layout: usare Undo per recuperare le posizioni precedenti.

Le frecce spostano di 1 px, Shift+frecce di 10 px, indipendentemente dallo zoom. Le coordinate numeriche sono in pixel del documento. Shift/Ctrl aggiunge livelli alla selezione; Ctrl+G raggruppa e Ctrl+Shift+G separa. Ctrl+C/V usa la clipboard interna del documento; Ctrl+D duplica. Un gruppo conserva le distanze interne durante allineamento, distribuzione e spostamento. Un membro bloccato protegge il gruppo dagli spostamenti.

I cinque Text Styles sono punti di partenza modificabili. Il box di testo resta fermo mentre si scrive e può segnalare overflow nel Guardian. Su schermi piccoli il pulsante **Pannelli** apre/chiude l’inspector; la freccia nell’header torna all’archivio.

`fabricScene.ts` costruisce gli oggetti da `Project.layers`, carica i font, serializza le trasformazioni in coordinate del documento e rende PNG/JPEG. I gruppi vengono normalizzati senza perdere rotazioni, scale, riflessi o inclinazioni. Le miniature SVG sono anteprime leggere; l’esportazione Quick, Pro e ZIP usa sempre Fabric.

## Background Remover

Aprire una creazione e scegliere **Contenuto → Scontorna / rifinisci il prodotto**.

- **Seleziona soggetto** (iniziale): cliccare all’interno del prodotto. Una regione cromatica connessa inizializza GrabCut; il punto e gli eventuali tratti Conserva individuano le componenti da tenere. La pulizia elimina i frammenti separati e conserva le correzioni manuali. Non è un riconoscimento semantico universale: un fondale simile al soggetto può richiedere rettangolo e pennelli.
- **Magic Remove**: click su uno sfondo uniforme e tolleranza regolabile. Rimuove pixel connessi; un dettaglio chiaro chiuso all’interno del prodotto non viene rimosso soltanto perché ha lo stesso colore del fondale.
- **Estrazione guidata**: disegnare un rettangolo intorno al soggetto lasciando un bordo di sfondo, poi **Estrai dal rettangolo**. Usa OpenCV GrabCut 4.12.
- **Conserva/Rimuovi**: pennelli verdi e rossi per modificare direttamente la maschera. **Migliora dai pennelli** esegue di nuovo GrabCut usando quei tratti come vincoli certi di soggetto/sfondo.
- **Bordi morbidi e alone**: regolazioni separate, con originale conservato. Annulla e Ripristina permettono di recuperare i passaggi.
- **Elimina residui**: conserva la componente principale o quelle indicate con Conserva. Per più prodotti separati, segnalarli prima con Conserva. Le rimozioni esplicite sono rispettate anche nella pulizia dei piccoli fori.
- **Salva PNG e applica**: crea un prodotto derivato in libreria, conserva origine e diritti e aggiorna prodotto e riflesso nella composizione.

Riaprire un PNG derivato riprende la sua maschera ma usa i pixel della foto originale collegata: **Conserva**, **Ripristina** e l’anteprima **Originale** possono recuperare anche aree eliminate in un salvataggio precedente. Le relazioni con l’originale vengono rimappate durante l’importazione del backup.

La foto di lavoro conserva fino a 1.800 px. GrabCut viene calcolato fino a 1.024 px in un worker e la maschera ricostruita alla risoluzione della foto con interpolazione dei bordi e vincoli manuali conservati. Una selezione verde non ricrea pixel originariamente trasparenti. Le indicazioni colorate compaiono solo nell’anteprima e non nel PNG. Non è una segmentazione AI: capelli, vetro e soggetti che si confondono con lo sfondo possono richiedere correzioni.

Il motore nativo con graph cut semplificato rimane disponibile se OpenCV viene escluso intenzionalmente dall’installazione. Quando OpenCV è dichiarato installato, un suo errore viene mostrato: non viene sostituito silenziosamente dichiarando un risultato GrabCut.

## Gestionale e Ads Manager

Nell’edizione locale, **Clienti e workspace** collega il Brand Kit a un cliente del gestionale. Può importare le sue immagini, saltando duplicati e marcando i diritti come da verificare. Le campagne aprono lo stesso Brand Kit; le creazioni si collegano tramite ID e appaiono nell’Ads Manager.

Modificare un Brand Kit o una grafica/caption collegata invalida le approvazioni dipendenti del workspace marketing. È un collegamento al modulo `/ads-manager` del progetto, non a Meta Graph API o Google Ads API.

Gestionale e Ads Manager restano esclusi dalla build pubblica, secondo l’architettura precedente. La loro pubblicazione richiede la migrazione a un backend autenticato. Lo schema Supabase aggiunto riguarda lo Studio; il portale generale `/area-clienti` mantiene il comportamento attuale.

## Librerie installate

- Fabric `7.4.0`: trasformazioni sul canvas.
- OpenCV.js `4.12.0-release.1`: GrabCut e rifinitura vincolata.
- Supabase JS `2.118.0`: OTP, sessioni e logout, con adapter Data API/Storage.
- Sharp: già presente, usato per fondali ed elaborazione locale delle immagini.
- fflate `0.4.8`: archivio ZIP, dichiarato esplicitamente nel progetto.

Versioni esatte e lockfile presenti. I bundle browser Fabric/OpenCV vengono generati localmente con le licenze, senza CDN a runtime:

```powershell
npm run setup:studio-tools -- --check
npm run setup:studio-tools
```

Il prebuild rigenera i bundle. `--install` installa le versioni fissate, se si parte da un ambiente senza dipendenze. Le difficoltà iniziali di rete sono state risolte e le librerie sono state installate.

Sharp è utilizzabile anche dalla CLI, conservando l’originale:

```powershell
npm run studio:process-image -- prodotto.png prodotto-ottimizzato.png optimize
```

Sono disponibili `grayscale` e `transparent-trim`: quest’ultimo ritaglia bordi uniformi/trasparenti, non segmenta il soggetto. La CLI non è un endpoint pubblico.

## Archiviazione e verifiche

IndexedDB, chiave `reflaxel-creative-studio-v1`. I backup precedenti versione 1 restano importabili: i nuovi campi sono opzionali. L’apertura aggiunge i fondali di sistema mancanti senza sovrascrivere quelli modificati. Restano disponibili backup completo e importazione come nuovi workspace. Le immagini JPG/PNG/WebP fino a 12 MB vengono ottimizzate a massimo 1.800 px.

L’archivio locale è distinto per origine e profilo browser. Il cloud usa accessi separati e caricamenti espliciti; per attivarlo seguire la guida dedicata.

```powershell
npm run typecheck:studio
npm run typecheck:marketing
npm run test:studio
npm run test:studio-workflow
npm run test:studio-browser
npm run test:studio-subject
npm run test:studio-pro
npm run test:i18n
npm run build
npm run test:portal-build
npm run test:release
```

I test coprono le 384 combinazioni originali, diritti, versioni, isolamento, FX/batch, rimozione connessa, vero GrabCut con pennelli e trasparenza. L’adapter Supabase è provato con risposte HTTP simulate; policy, OTP e Storage reali devono essere collaudati nel progetto scelto. Il browser usa un profilo temporaneo: carica file, modifica il Brand Kit, usa Fabric e il worker OpenCV, controlla i pixel alpha del PNG e i contenuti del ZIP, verifica persistenza, CRM/campagne e layout mobile. Artefatti di prova in `artifacts/studio-workflow`, esclusi dalla pubblicazione.

Il test soggetto usa anche la fotografia reale del megafono: quattro punti di clic, corpo/manico/cono conservati e pedana/nastri/cartoncini esclusi; verifica worker, anteprime e PNG. Il test Pro verifica i 48 template in quattro formati, font caricato e riaperto, testo inline, precisione, gruppi, box di testo, trasformazioni, export identico al renderer condiviso e pannello mobile. Artefatti in `artifacts/studio-pro`.

Riferimenti progettuali: [Pomelli / Business DNA](https://blog.google/innovation-and-ai/models-and-research/google-labs/pomelli/), [Photoshoot](https://blog.google/innovation-and-ai/models-and-research/google-labs/pomelli-photoshoot/), [Canva Trends 2026](https://www.canva.com/newsroom/news/design-trends-2026/). Le fonti complete sono registrate in `creative-references.json`, verificate il 01/11/2026. Lo screenshot ufficiale è stato consultato come riferimento di organizzazione del Business DNA e non viene distribuito come asset.
