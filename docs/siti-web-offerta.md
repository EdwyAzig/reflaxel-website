# Siti web / RE: Flaxel

Prezzi base di realizzazione concordati dal titolare: Portfolio 550 €, Business 850 €, Commerce 1.250 €, una tantum. Il preventivo definisce materiali, contenuti, revisioni e tempi. Non sono i compensi storici dei clienti del portfolio.

## Distinzione dei servizi
- Vetrina statica: nessun canone di gestione obbligatorio. Hosting, dominio e manutenzione sono quotati separatamente.
- Blog/rivista: Business 850 € + 79 €/mese, di cui 30 € infrastruttura/database e 49 € gestione tecnica/assistenza.
- E-commerce: Commerce 1.250 € + 99 €/mese, di cui 30 € infrastruttura/database e 69 € gestione tecnica/assistenza.
- Ruoli complessi, processi interni, magazzino e automazioni: percorso Software, non preventivo web a prezzo fisso.

Il titolare ha indicato 30 €/mese come costo di riferimento del database e chiesto almeno 20 € oltre tale importo. La quota di servizio è 49/69 €: non è presentata come utile netto, perché include il lavoro di assistenza e manutenzione. Nessun confronto di mercato o prezzo di un fornitore esterno è dichiarato.

Per la gestione dei siti dinamici è applicato un periodo iniziale di 3 mesi, con pagamento mensile, coerente con la preferenza già espressa sul lavoro continuativo. Avvio più primi tre mesi: blog 1.087 €, e-commerce 1.547 €. Dominio, provider pagamenti, servizi esterni e attività extra sono separati. Scrittura articoli, gestione operativa ordini e aggiornamenti continuativi del catalogo non sono inclusi automaticamente nel canone.

## Esperienza e limiti
Tre concept editoriali con immagini originali; marchi fittizi dichiarati. I lavori reali sono raccolti una sola volta nella sezione portfolio, con immagine completa, selettore e ingrandimento tramite dialogo nativo. Nessuna recensione, metrica di performance, certificazione o SLA è inventato.

La pagina spiega interfaccia, struttura e dati con un diagramma illustrativo. La pausa ferma gli elementi decorativi e viene rispettata la preferenza di movimento ridotto. Il modello commerciale è centralizzato in src/data/websiteOffers.ts; il configuratore conserva piano, obiettivo, stile, costo iniziale, canone e durata nella richiesta. Il form non conclude acquisti o pagamenti.


## Promozione primi 5 clienti — 24 ottobre 2026

Business: 750 € anziché 850 € (100 € di sconto). Commerce: 950 € anziché 1.250 € (300 € di sconto). Portfolio e canoni mensili invariati. Un contingente unico di 5 clienti per Business ed E-commerce complessivamente, non 5 per ciascun piano. Non c’è una scadenza a calendario: termina dopo il quinto cliente che acquista.

In promo, avvio più primi 3 mesi: blog 987 €, e-commerce 1.247 €. L’invio di una richiesta di contatto non assegna né riserva il posto; disponibilità e condizioni sono confermate nella proposta.

Il titolare ha rinviato la realizzazione e il collegamento del gestionale. Per ora lo stato è nella configurazione websitePromotion di src/data/websiteOffers.ts: confirmedClients parte da 0. Impostarlo al numero reale di clienti confermati (0–5) e ricompilare/ripubblicare aggiorna i posti da 5 a 0 per tutti i visitatori. Al quinto cliente banner e sconti spariscono, riepiloghi e modulo tornano automaticamente al listino. Non vengono usati timer, localStorage, clic o invii del modulo per ridurre la disponibilità.

Quando sarà realizzato il gestionale, questo valore dovrà arrivare da un conteggio server di clienti unici con acquisto confermato per questa campagna. Non è ancora presente una sincronizzazione automatica con ordini o pagamenti; non dichiararla attiva. Le richieste del form sono preventivi, non transazioni.
