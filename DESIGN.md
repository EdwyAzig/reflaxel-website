# Direzione visiva di Reflaxel

## Principio permanente

Clarity without blandness. Creativity without chaos. Professionalism without conformity.

Ogni pagina deve avere una composizione e un racconto propri, riconoscibili come Reflaxel attraverso tipografia, colore e qualità delle interazioni. Contrasti tipografici, asimmetrie, profondità e accenti visivi possono sostenere il racconto quanto testo e navigazione.

Usare `distill` quando un elemento ostacola comprensione, uso o composizione. Valutare qualità artistica, efficacia commerciale, accessibilità e prestazioni insieme, a partire da come si vede e si usa la pagina su telefono.

## Audit iniziale

| Priorità | Evidenza | Intervento |
| --- | --- | --- |
| Alta | Su 390 px la prima schermata reale arriva sotto titolo, bottoni, nota e didascalia | Accorciare l’apertura e mostrare il lavoro sopra la piega |
| Alta | Titolo, insegna inclinata, carosello, bollino e scritte minute competono | Dare priorità alla proposta e a una schermata leggibile, con una seconda anteprima inclinata e scelta manuale |
| Alta | Carosello, loghi, progetti e blocchi di servizio ripetono lo stesso messaggio | Separare prodotti, lavori e percorso di servizio |
| Media | Menu con molte superfici colorate e descrizioni sovrapposte | Righe pulite, un colore funzionale per prodotto e azioni coerenti |
| Media | Su telefono due azioni fisse rubano spazio anche dopo aver trovato il percorso | Lasciare in homepage le azioni nei punti in cui servono |
| Da preservare | Palette e marchio riconoscibili, lavori pubblici, prodotti distinti, percorsi e traduzioni già operativi | Farli emergere con una gerarchia espressiva e coerente |

## Tre direzioni valutate

1. **Portfolio editoriale** · Un’opera vera accanto alla proposta, poi prodotti e progetti organizzati come un indice. Scelta per chiarezza commerciale e riconoscibilità.
2. **Officina digitale** · Fondo scuro e strumenti visibili, efficace per l’ingegneria ma riduce il peso della strategia e dei servizi.
3. **Rivista indipendente** · Grandi immagini e poche parole, efficace per il portfolio ma rallenta l’accesso a prodotti e contatto.

Il portfolio editoriale combina la chiarezza commerciale di Work & Co, la separazione fra servizi e lavori di Instrument e l’uso delle immagini di progetto come prova in Pentagram. La composizione, le immagini e i contenuti restano propri di Reflaxel.

## Sistema

- **Tipografia** · Outfit per navigazione, campi e testo, usato a corpo grande nel titolo di apertura e nel portfolio. Cormorant Garamond corsivo firma la seconda frase della homepage. Baskervville introduce le sezioni editoriali. Titoli principali 36–88 px, H2 32–64 px, corpo 16–19 px.
- **Superfici** · Carta #f6f3ec, bianco #fffdf8, inchiostro #24212a, testo secondario #554e5b, prugna #37274b e lavanda #e2d9ef. Toni arancio, blu e verde sono riservati alla famiglia software.
- **Griglia** · 1280 px massimi per la homepage, margini fluidi da 18 a 64 px. Due colonne nei blocchi editoriali larghi, lettura lineare su telefono. La fotografia e le schermate guidano le proporzioni.
- **Ritmo** · Divisori sottili fra righe contigue. Una singola ombra leggera separa le finestre dell’anteprima. Nel portfolio, immagini alternate in larghezza creano pause e tengono vicino ciascun testo alla sua schermata.
- **Azioni** · Un’azione piena per contesto. Link secondari con sottolineatura al focus. La navigazione raggruppa servizi, software e accessi e conserva i percorsi da tastiera.
- **Movimento** · La scelta di un progetto cambia la schermata con una transizione breve. Nessuna rotazione automatica nella homepage. Le preferenze di movimento valgono anche per le transizioni condivise.
- **Immagini** · Screenshot dei progetti pubblicati, schermate REBITES, materiale dimostrativo esplicitamente identificato. Niente marchi inventati o immagini di clienti prese da altri siti.
- **Moduli** · Etichette esplicite, focus visibile, messaggi di invio esistenti e controlli da 44 px su telefono.

## Components

Header, homepage e footer condividono la stessa larghezza fluida. `src/styles/public-editorial.css` contiene le variabili `--studio-*` per tavolozza, griglia, altezza della barra, focus e dimensione minima dei controlli. La navigazione raggruppa Servizi e Software, con Accedi disponibile anche dalla barra mobile. I pannelli restano utilizzabili da tastiera, chiudono con Esc e rimandano il focus al controllo di apertura. Il footer raggruppa servizi, software, Growth Hub e informazioni sullo studio; i recapiti e i link legali restano riconoscibili a tutte le larghezze.

Nelle pagine commerciali Outfit nomina il prodotto o il servizio, mentre il corsivo accompagna il beneficio. Il layout prende spunto da ciò che il visitatore può esplorare. Showroom apre con il gestionale, Fabbriche con la mappa di produzione, REBITES con menù e comande, Growth Hub con la rete dei programmi, Idee → Realtà con una cartolina illustrativa, Siti web con il simulatore nel browser e Marketing con una tavola fotografica.

Su telefono le azioni rapide delle pagine commerciali compaiono dopo le azioni dell’apertura. Il menu Servizi collega anche all’indice completo della homepage. Le animazioni di esplorazione seguono la scelta quando il visitatore deve leggere o confrontare un contenuto.

Riferimenti · [Work & Co](https://work.co/) · [Instrument](https://www.instrument.com/) · [Pentagram](https://www.pentagram.com/)
