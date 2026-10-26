# RE: Creative Studio

Prima versione operativa su `/studio`, integrata nel sito React/Vite. Il mini studio marketing contiene un collegamento all’applicazione. Interfaccia italiana, workspace per azienda, nessuna API AI.

## Utilizzo

1. Crea un’azienda e completa il Brand Kit con colori, logo, font, descrizione, CTA e hashtag.
2. Carica immagini nella libreria. Nei dettagli puoi classificarle come prodotti o sfondi e inserire descrizione e prezzo.
3. Scegli una delle 96 combinazioni (6 direzioni × 4 layout × 4 trattamenti), nei 4 formati disponibili. I trattamenti modificano cornici, card di leggibilità e glow in base al layout.
4. Personalizza testi, immagini, palette e livelli. Puoi spostare gli oggetti, cambiarne dimensioni, ritaglio, rotazione, ordine, opacità, font e filtri. Undo/redo conserva fino a 80 operazioni durante la sessione di modifica.
5. Design Guardian distingue problemi misurabili da consigli. Offre correzioni per testo troppo lungo, contrasto su fondi uniformi e oggetti fuori dall’area. Rotazioni, trasparenze e fotografie richiedono anche una verifica visiva.
6. Esporta PNG/JPG alla risoluzione del formato. La trasparenza PNG riguarda il fondale della composizione, non rimuove gli sfondi fotografici.
7. Salva un progetto come template aziendale per riutilizzarlo o applicarlo a più prodotti con Batch Creator.
8. Assembla e salva caption nei progetti; organizza stato e data prevista nel piano contenuti.

## Archiviazione e confini della versione

- IndexedDB (`idb-keyval`), chiave `reflaxel-creative-studio-v1`: dati e immagini locali per origine del sito e profilo browser.
- Salvataggio automatico con stato visibile e segnalazione degli errori. Una nuova porta o dominio ha un archivio distinto.
- Backup JSON dell’intero archivio; l’importazione valida lo schema e aggiunge copie delle aziende con nuovi ID. Non sovrascrive l’archivio esistente.
- Immagini JPG/PNG/WebP fino a 12 MB, ottimizzate al caricamento a massimo 1.800 px. Le immagini iniziali sono concept illustrativi del sito marketing.
- Smart Colour Match usa un istogramma quantizzato e armonie cromatiche. Non riconosce semanticamente il prodotto: nelle foto ambientate può rilevare lo sfondo.
- Questa versione non include account, autorizzazioni server, sincronizzazione cloud, collaborazione, pubblicazione social automatica, video o scontorno avanzato. `noindex` evita l’indicizzazione ma non è un controllo di accesso. I dati non sono serviti dal sito agli altri visitatori: ognuno usa il proprio browser.

## Architettura

`types.ts` definisce documenti e livelli; `engine.ts` contiene composizione e regole; `StudioCanvas.tsx` rende la stessa scena SVG per galleria, editor ed esportazione raster; `storage.ts` gestisce archivio, validazione, immagini e batch. `StudioPage.tsx` coordina gli ambienti, `StudioEditor.tsx` personalizzazione e cronologia.

L’SVG è un motore del configuratore e degli oggetti modificabili; non è un editor vettoriale completo. I progetti conservano separatamente i livelli e possono essere migrati a un backend e a un motore di editing più avanzato.

## Verifiche

```powershell
node node_modules/typescript/bin/tsc -p tsconfig.studio.json --noEmit
node scripts/test-creative-studio.mjs
npm run build
```

Il controllo TypeScript generale del repository include errori preesistenti nel gestionale demo e nella mascotte. La configurazione dedicata verifica tutto il nuovo modulo e le sue dipendenze senza modificare quelle aree.

Sono state verificate 384 scene (tutte le combinazioni nei quattro formati), validazione dei backup, correzioni Guardian e fedeltà del Batch Creator. La pagina QA generabile con `node scripts/check-studio-browser.mjs` verifica nel browser lettura PNG, trasparenza, colore dominante ed esportazioni PNG/JPG con dimensioni e pixel dell’immagine effettivi. Il file temporaneo `dist/__studio-qa.html` va rimosso dopo il controllo e prima di distribuire il sito. Le prove sull’interfaccia comprendono creazione azienda, Brand Kit, caption, stato dei contenuti, salvataggio e ricaricamento. Il selettore file nativo non è stato verificato dall’automazione; il percorso di lettura dell’immagine è stato testato direttamente nel browser. La vista mobile è stata controllata in un viewport incorporato da 390 px.

Per un’edizione condivisa di produzione, il passo successivo è un backend con autenticazione, autorizzazioni per azienda, database, object storage per gli asset e migrazione/import dei backup locali.
