# Italiano, English, Română

Il sito usa tre versioni esplicite: `/it/`, `/en/` e `/ro/`. Le landing, le pagine software, i prezzi, le FAQ, i moduli, il Growth Hub, le pagine informative e l’ingresso clienti condividono lo stesso catalogo. Anche il workspace locale del sito e Creative Studio hanno le etichette tradotte.

## Selezione della lingua

La bandierina nella header apre i tre collegamenti con i nomi nativi. Il cambio conserva pagina, parametri e ancora e carica la relativa versione. Funziona anche nel menu mobile, nell’ingresso clienti e nelle header dei workspace.

La scelta è salvata nella chiave locale `reflaxel.language`. Un prefisso esplicito nell’URL ha sempre precedenza; un vecchio indirizzo senza prefisso usa la preferenza salvata oppure l’italiano. Non servono account o servizi esterni di traduzione. Il cambio lingua ricarica la pagina: inviare o salvare le modifiche prima di cambiare lingua nei workspace.

## Modificare la copy

- `src/i18n/catalog.json`: ogni riga contiene `[italiano, inglese, rumeno]`. L’italiano è la chiave, senza identificativi numerici da mantenere.
- `src/i18n/core.ts`: risoluzione della lingua, indirizzi, formati locali e lookup.
- `src/data/content/it.ts`: contenuti storici. Le versioni `en.ts` e `ro.ts` applicano il catalogo mantenendo la struttura tipizzata.
- Le nuove landing usano chiamate esplicite `tr('Testo italiano')`, anche nei dati editoriali, nelle opzioni e nei messaggi di conferma.
- Non passare a `tr()` nomi e testi scritti dal cliente, valori dei form, ID, slug, selettori CSS, tag HTML, chiavi di archivio o codici di servizio.

Prezzi e regole economiche sono condivisi: niente conversione valutaria, importi sempre in euro. Le date e la formattazione numerica seguono la lingua. I moduli Netlify registrano anche `locale`.

Gli archivi locali sono gli stessi nelle tre versioni sul medesimo dominio. Materiali, note, progetti e testi già salvati mantengono il contenuto originale: il selettore cambia l’interfaccia, senza riscrivere il lavoro del cliente. Le immagini dei siti del portfolio e la demo storica del prodotto in `src/system` restano riferimenti al prodotto originale, con i relativi contenuti.

## SEO e Netlify

La build genera HTML con metadati per 16 route in tre lingue, 33 URL indicizzabili in sitemap, canonical dedicati e collegamenti `hreflang` reciproci. Gli indirizzi precedenti continuano a funzionare, con canonical verso la versione italiana. Area clienti, studio e demo restano esclusi dalla sitemap; i redirect del gestionale conservano la lingua.

## Verifiche

```sh
npm run test:i18n
npm run typecheck:management
npm run typecheck:studio
npm run test:management
npm run test:studio
npm run test:contact
npm run build
npm run test:portal-build
npm run test:release
```

I controlli verificano catalogo completo, URL, preferenza, metadati, conservazione dei testi del cliente e invariabilità di prezzi e codici. Il controllo TypeScript generale mantiene i 211 errori preesistenti del vecchio sistema; le verifiche dedicate ai moduli aggiornati passano.
