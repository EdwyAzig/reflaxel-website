import type { Feature } from './types';

/** All commercial features — edit here to update explorer and pricing comparison */
export const features: Feature[] = [
  // Piattaforma
  { id: 'pin-login', name: 'Login PIN e password', description: 'Accesso sicuro con credenziali o PIN rapido.', benefit: 'Accesso veloce in showroom senza compromettere la sicurezza.', category: 'platform', package: 'essential', status: 'available', module: 'Autenticazione' },
  { id: 'jwt-sessions', name: 'Sessioni JWT', description: 'Gestione sessioni con token e scadenza configurabile.', benefit: 'Sessioni stabili su desktop e mobile.', category: 'platform', package: 'essential', status: 'available', module: 'Autenticazione' },
  { id: 'roles', name: 'Ruoli ADMIN, OFFICE, WORKER, TECH, CUSTOMER', description: 'Cinque ruoli con permessi granulari.', benefit: 'Ogni persona vede solo ciò che serve al proprio lavoro.', category: 'platform', package: 'essential', status: 'available', module: 'Autenticazione' },
  { id: 'role-nav', name: 'Navigazione basata sul ruolo', description: 'Menu e moduli filtrati automaticamente per ruolo.', benefit: 'Interfaccia pulita senza funzioni fuori contesto.', category: 'platform', package: 'essential', status: 'available', module: 'Autenticazione' },
  { id: 'feature-flags', name: 'Feature flag per organizzazione', description: 'Attiva o disattiva moduli per ogni azienda.', benefit: 'Rollout controllato di nuove funzionalità.', category: 'platform', package: 'professional', status: 'available', module: 'Configurazione' },
  { id: 'global-search', name: 'Ricerca globale Ctrl+K', description: 'Command palette per ordini, clienti, prodotti e pallet.', benefit: 'Trova qualsiasi dato in secondi dalla tastiera.', category: 'platform', package: 'professional', status: 'available', module: 'Piattaforma' },
  { id: 'realtime', name: 'Aggiornamenti real-time', description: 'Notifiche e sync via WebSocket.', benefit: 'Ufficio e magazzino sempre allineati.', category: 'platform', package: 'professional', status: 'available', module: 'Piattaforma' },
  { id: 'incremental-sync', name: 'Sincronizzazione incrementale', description: 'Caricamento dati solo delle modifiche recenti.', benefit: 'Prestazioni rapide anche con cataloghi grandi.', category: 'platform', package: 'professional', status: 'available', module: 'Piattaforma' },
  { id: 'deep-link-qr', name: 'Deep link QR', description: 'Scansione QR apre direttamente la scheda corretta.', benefit: 'Zero ricerche manuali in magazzino.', category: 'platform', package: 'professional', status: 'available', module: 'QR' },
  { id: 'calculator', name: 'Calcolatore mq, metri lineari e sfrido', description: 'Strumento integrato per calcoli piastrelle.', benefit: 'Preventivi precisi senza fogli Excel.', category: 'platform', package: 'essential', status: 'available', module: 'Utility' },

  // Dashboard
  { id: 'office-dashboard', name: 'Dashboard ufficio', description: 'KPI vendite, ordini attivi, consegne e salute catalogo.', benefit: 'Panoramica operativa al primo accesso.', category: 'dashboard', package: 'essential', status: 'available', module: 'Dashboard' },
  { id: 'worker-dashboard', name: 'Dashboard magazziniere', description: 'Ordini da preparare, pallet senza posizione, scorte basse.', benefit: 'Priorità operative chiare per il magazzino.', category: 'dashboard', package: 'essential', status: 'available', module: 'Dashboard' },
  { id: 'sales-chart', name: 'Grafico vendite', description: 'Andamento fatturato e ordini nel tempo.', benefit: 'Trend visibili per decisioni commerciali.', category: 'dashboard', package: 'essential', status: 'available', module: 'Dashboard' },
  { id: 'action-queue', name: 'Action queue', description: 'Coda attività prioritarie da completare.', benefit: 'Nulla resta in sospeso senza tracciamento.', category: 'dashboard', package: 'professional', status: 'available', module: 'Dashboard' },
  { id: 'catalog-health', name: 'Salute del catalogo', description: 'Indicatori prodotti incompleti o senza foto.', benefit: 'Obiettivo: showroom sempre curato (in sviluppo).', category: 'dashboard', package: 'essential', status: 'in-development', module: 'Dashboard' },

  // Vendite
  { id: 'order-mgmt', name: 'Gestione ordini', description: 'Creazione, modifica e chiusura ordini cliente.', benefit: 'Ciclo ordine completo in un unico flusso.', category: 'sales', package: 'essential', status: 'available', module: 'Ordini' },
  { id: 'order-wizard', name: 'Procedura guidata creazione ordine', description: 'Step-by-step per nuovi ordini.', benefit: 'Meno errori per operatori nuovi.', category: 'sales', package: 'essential', status: 'available', module: 'Ordini' },
  { id: 'order-lines', name: 'Righe, pagamenti e documenti', description: 'Righe ordine con prezzi, acconti e allegati.', benefit: 'Documentazione completa per ogni vendita.', category: 'sales', package: 'essential', status: 'available', module: 'Ordini' },
  { id: 'order-logistics', name: 'Logistica ordine integrata', description: 'Consegne collegate direttamente all\'ordine.', benefit: 'Coordinamento vendita-consegna senza passaggi extra.', category: 'sales', package: 'essential', status: 'available', module: 'Ordini' },
  { id: 'stock-movements', name: 'Movimenti di magazzino', description: 'Scarico automatico o manuale da ordine.', benefit: 'Scorte sempre coerenti con le vendite.', category: 'sales', package: 'essential', status: 'available', module: 'Ordini' },
  { id: 'e-invoice', name: 'Fatturazione elettronica XML SDI/Aruba', description: 'Generazione XML conforme per invio SDI.', benefit: 'Fatturazione integrata nel flusso ordine.', category: 'sales', package: 'professional', status: 'available', module: 'Documenti' },
  { id: 'pdf-docs', name: 'PDF, dichiarazioni vendita e WhatsApp', description: 'Modelli documenti e messaggi precompilati.', benefit: 'Comunicazioni professionali in un click.', category: 'sales', package: 'essential', status: 'available', module: 'Documenti' },
  { id: 'quick-order-scan', name: 'Ordini rapidi da scansione', description: 'Crea ordine scansionando prodotti o pallet.', benefit: 'Vendita veloce direttamente dal magazzino.', category: 'sales', package: 'professional', status: 'available', module: 'Ordini' },
  { id: 'order-lifecycle', name: 'Ciclo completo ordine', description: 'Da bozza a chiuso con timeline stati.', benefit: 'Tracciabilità totale per ogni commessa.', category: 'sales', package: 'essential', status: 'available', module: 'Ordini' },

  // CRM
  { id: 'clients-private', name: 'Clienti privati e aziende', description: 'Anagrafica completa con dati fiscali.', benefit: 'Scheda unica per ogni tipo di cliente.', category: 'crm', package: 'essential', status: 'available', module: 'Clienti' },
  { id: 'vat-cf', name: 'Partita IVA e codice fiscale', description: 'Validazione e archivio dati fiscali.', benefit: 'Documenti sempre corretti.', category: 'crm', package: 'essential', status: 'available', module: 'Clienti' },
  { id: 'client-search', name: 'Ricerca e schede mobile', description: 'Ricerca rapida con scheda ottimizzata mobile.', benefit: 'Consulta clienti anche in pavimento showroom.', category: 'crm', package: 'essential', status: 'available', module: 'Clienti' },
  { id: 'showroom-access', name: 'Accesso showroom cliente', description: 'Portale catalogo riservato per clienti.', benefit: 'Portale cliente — in sviluppo.', category: 'crm', package: 'essential', status: 'in-development', module: 'Showroom' },
  { id: 'whatsapp-compose', name: 'Composizione WhatsApp', description: 'Messaggi precompilati con dati ordine.', benefit: 'Comunicazioni rapide e coerenti.', category: 'crm', package: 'essential', status: 'available', module: 'Clienti' },
  { id: 'price-history', name: 'Storico prezzi cliente', description: 'Precedenti condizioni commerciali per cliente.', benefit: 'Negoziazione informata e coerente.', category: 'crm', package: 'professional', status: 'available', module: 'Clienti' },

  // Catalogo
  { id: 'catalog-curator', name: 'Catalog curator', description: 'Editor completo prodotti e collezioni.', benefit: 'Curatore catalogo — modulo in lavorazione.', category: 'catalog', package: 'essential', status: 'in-development', module: 'Catalogo' },
  { id: 'product-photos', name: 'Foto, schede PDF e specifiche', description: 'Galleria immagini e documenti tecnici.', benefit: 'Vetrina digitale — in arrivo.', category: 'catalog', package: 'essential', status: 'in-development', module: 'Catalogo' },
  { id: 'warehouse-showroom-mode', name: 'Modalità Magazzino e Vetrina', description: 'Due viste dello stesso prodotto.', benefit: 'Viste separate — in sviluppo.', category: 'catalog', package: 'essential', status: 'in-development', module: 'Catalogo' },
  { id: 'customer-showroom', name: 'Showroom riservato clienti', description: 'Vetrina filtrata per accesso cliente.', benefit: 'Esperienza cliente — early access su richiesta.', category: 'catalog', package: 'essential', status: 'in-development', module: 'Showroom' },
  { id: 'cat-scan', name: 'Scansione CAT-*', description: 'QR catalogo apre scheda prodotto.', benefit: 'QR catalogo — in beta.', category: 'catalog', package: 'professional', status: 'in-development', module: 'Catalogo' },
  { id: 'catalog-import', name: 'Import cataloghi Excel/METEL', description: 'Importazione massiva da file fornitore.', benefit: 'Import catalogo — in roadmap.', category: 'catalog', package: 'professional', status: 'in-development', module: 'Catalogo' },
  { id: 'collections', name: 'Collezioni e abbinamenti', description: 'Raggruppamento prodotti per collezione.', benefit: 'Collezioni — in sviluppo.', category: 'catalog', package: 'essential', status: 'in-development', module: 'Catalogo' },
  { id: 'product-layouts', name: 'Layout piastrelle, sanitari, rubinetteria', description: 'Schede specifiche per tipologia prodotto.', benefit: 'Campi pertinenti per ogni categoria.', category: 'catalog', package: 'essential', status: 'in-development', module: 'Catalogo' },

  // Inventario
  { id: 'inventory-search', name: 'Ricerca e raggruppamento', description: 'Ricerca avanzata per codice, formato, fornitore.', benefit: 'Trova materiale in secondi.', category: 'inventory', package: 'essential', status: 'available', module: 'Inventario' },
  { id: 'min-stock', name: 'Scorte minime', description: 'Soglie e alert scorte basse.', benefit: 'Mai senza materiale per ordini urgenti.', category: 'inventory', package: 'essential', status: 'available', module: 'Inventario' },
  { id: 'product-sets', name: 'Articoli composti', description: 'Set di prodotti venduti insieme.', benefit: 'Gestione kit bagno o pavimento completo.', category: 'inventory', package: 'essential', status: 'available', module: 'Inventario' },
  { id: 'ddt-manual', name: 'Ricezione DDT manuale', description: 'Inserimento righe DDT a mano.', benefit: 'Controllo totale su ogni entrata.', category: 'inventory', package: 'essential', status: 'available', module: 'Inventario' },
  { id: 'ddt-ai', name: 'Estrazione AI dei DDT', description: 'Lettura automatica da PDF e immagini.', benefit: 'Risparmio ore di digitazione manuale.', category: 'inventory', package: 'innovation', status: 'early-access', module: 'Inventario' },
  { id: 'doc-archive', name: 'Archivio documentale', description: 'Storage centralizzato documenti fornitore.', benefit: 'Tutti i DDT e fatture in un posto.', category: 'inventory', package: 'professional', status: 'available', module: 'Inventario' },
  { id: 'batch-processing', name: 'Elaborazione batch', description: 'Operazioni massive su selezioni.', benefit: 'Aggiornamenti rapidi su molti articoli.', category: 'inventory', package: 'professional', status: 'available', module: 'Inventario' },
  { id: 'audit-trail', name: 'Movimenti con audit trail', description: 'Storico completo ogni movimento.', benefit: 'Tracciabilità per controlli e verifiche.', category: 'inventory', package: 'professional', status: 'available', module: 'Inventario' },
  { id: 'mq-pieces', name: 'Materiali a mq o pezzi', description: 'Unità di misura flessibili per articolo.', benefit: 'Gestione corretta per piastrelle e sanitari.', category: 'inventory', package: 'essential', status: 'available', module: 'Inventario' },

  // Fornitori
  { id: 'supplier-dir', name: 'Rubrica fornitori', description: 'Anagrafica fornitori con contatti.', benefit: 'Tutti i rapporti commerciali centralizzati.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },
  { id: 'multi-pricelist', name: 'Listini multipli', description: 'Più listini per fornitore con date validità.', benefit: 'Prezzi sempre aggiornati e confrontabili.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },
  { id: 'pricelist-import', name: 'Importazione listini', description: 'Import CSV/Excel listini fornitore.', benefit: 'Aggiornamento listini in minuti.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },
  { id: 'supplier-invoices', name: 'Fatture fornitori', description: 'Registro fatture passive con scadenze.', benefit: 'Controllo pagamenti e insoluti.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },
  { id: 'payment-terms', name: 'Scadenze 30/60/90', description: 'Monitoraggio scadenze pagamento.', benefit: 'Cash flow sotto controllo.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },
  { id: 'overdue-monitor', name: 'Monitoraggio insoluti', description: 'Alert su pagamenti in ritardo.', benefit: 'Nessuna scadenza dimenticata.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },
  { id: 'payment-plans', name: 'Piani di pagamento', description: 'Rateizzazione pagamenti fornitore.', benefit: 'Gestione accordi commerciali complessi.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },
  { id: 'purchase-requests', name: 'Richieste di acquisto', description: 'Ordini a fornitore da scorte basse.', benefit: 'Riordino proattivo del materiale.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },
  { id: 'supplier-email', name: 'E-mail al fornitore', description: 'Generazione e-mail ordine precompilata.', benefit: 'Comunicazione rapida con fornitori.', category: 'suppliers', package: 'professional', status: 'available', module: 'Fornitori' },

  // WMS
  { id: 'wms-scanner', name: 'Scanner ricezione e picking', description: 'Flussi scanner per entrata e uscita merce.', benefit: 'Operazioni magazzino senza carta.', category: 'wms', package: 'professional', status: 'available', module: 'Magazzino' },
  { id: 'pallet-mgmt', name: 'Gestione pallet', description: 'Creazione, modifica e tracking pallet.', benefit: 'Tracciabilità fisica della merce.', category: 'wms', package: 'professional', status: 'available', module: 'Magazzino' },
  { id: 'bulk-pallets', name: 'Creazione massiva pallet vuoti', description: 'Genera pallet in batch per ricezione.', benefit: 'Preparazione rapida per arrivi grandi.', category: 'wms', package: 'professional', status: 'available', module: 'Magazzino' },
  { id: 'pallet-labels', name: 'Etichette PDF pallet', description: 'Stampa etichette identificative.', benefit: 'Identificazione immediata in magazzino.', category: 'wms', package: 'professional', status: 'available', module: 'Magazzino' },
  { id: 'phomemo', name: 'Stampa termica Phomemo BLE', description: 'Stampa Bluetooth su etichette termiche.', benefit: 'Etichette professionali senza cavo.', category: 'wms', package: 'professional', status: 'available', module: 'Magazzino' },
  { id: 'warehouse-map', name: 'Mappa multipiano', description: 'Visualizzazione zone, scaffali e slot.', benefit: 'Mappa magazzino — in sviluppo, anteprima su richiesta.', category: 'wms', package: 'professional', status: 'in-development', module: 'Magazzino' },
  { id: 'rack-wizard', name: 'Rack wizard', description: 'Configurazione scaffali guidata.', benefit: 'Setup magazzino senza competenze tecniche.', category: 'wms', package: 'professional', status: 'in-development', module: 'Magazzino' },
  { id: 'scale-calibrator', name: 'Calibratore di scala', description: 'Calibra proporzioni mappa su planimetria.', benefit: 'Calibrazione mappa — in sviluppo.', category: 'wms', package: 'professional', status: 'in-development', module: 'Magazzino' },
  { id: 'provisional-orders', name: 'Ordini provvisori da scansione', description: 'Ordini showroom rapidi da QR.', benefit: 'Cattura richieste cliente in tempo reale.', category: 'wms', package: 'professional', status: 'available', module: 'Magazzino' },
  { id: 'damage-reports', name: 'Segnalazioni danni con foto', description: 'Report danni con allegati fotografici.', benefit: 'Documentazione per contestazioni fornitore.', category: 'wms', package: 'professional', status: 'available', module: 'Magazzino' },

  // Logistica
  { id: 'delivery-schedule', name: 'Programmazione consegne', description: 'Calendario consegne con filtri e stati.', benefit: 'Pianificazione mezzi e personale.', category: 'logistics', package: 'essential', status: 'available', module: 'Logistica' },
  { id: 'delivery-filters', name: 'Filtri da consegnare/consegnate', description: 'Viste filtrate per stato consegna.', benefit: 'Focus sulle consegne del giorno.', category: 'logistics', package: 'essential', status: 'available', module: 'Logistica' },
  { id: 'delivery-confirm', name: 'Conferma consegna', description: 'Registrazione consegna completata.', benefit: 'Prova di avvenuta consegna.', category: 'logistics', package: 'essential', status: 'available', module: 'Logistica' },
  { id: 'pickup-delay', name: 'Rilevamento ritardo ritiro', description: 'Alert su ritardi ritiro merce.', benefit: 'Intervento proattivo su blocchi.', category: 'logistics', package: 'professional', status: 'available', module: 'Logistica' },
  { id: 'whatsapp-notify', name: 'Notifiche WhatsApp', description: 'Messaggi automatici stato consegna.', benefit: 'Cliente informato senza telefonate.', category: 'logistics', package: 'professional', status: 'available', module: 'Logistica' },

  // QR Studio
  { id: 'qr-labels', name: 'Etichette pallet, prodotto, catalogo, posizione, DDT', description: 'QR per ogni entità del sistema.', benefit: 'Identificazione universale in magazzino.', category: 'qr', package: 'professional', status: 'available', module: 'QR Studio' },
  { id: 'qr-editor', name: 'Editor visuale QR', description: 'Personalizza layout etichette QR.', benefit: 'Etichette professionali e leggibili.', category: 'qr', package: 'professional', status: 'available', module: 'QR Studio' },
  { id: 'qr-presets', name: 'Preset etichette', description: 'Modelli salvati per stampa rapida.', benefit: 'Coerenza visiva su tutte le etichette.', category: 'qr', package: 'professional', status: 'available', module: 'QR Studio' },
  { id: 'qr-multi-select', name: 'Selezione multipla', description: 'Stampa batch di etichette.', benefit: 'Etichette per intere ricevimenti.', category: 'qr', package: 'professional', status: 'available', module: 'QR Studio' },
  { id: 'qr-pdf-export', name: 'Esportazione PDF etichette', description: 'Export PDF per stampa o invio.', benefit: 'Condivisione etichette con stampatori.', category: 'qr', package: 'professional', status: 'available', module: 'QR Studio' },
  { id: 'qr-thermal', name: 'Stampa termica QR', description: 'Stampa diretta su termica.', benefit: 'Etichette immediate in magazzino.', category: 'qr', package: 'professional', status: 'available', module: 'QR Studio' },

  // E-mail
  { id: 'imap-sync', name: 'Sincronizzazione IMAP', description: 'Posta aziendale integrata nel gestionale.', benefit: 'E-mail operative nel flusso di lavoro.', category: 'email', package: 'professional', status: 'available', module: 'E-mail' },
  { id: 'email-folders', name: 'Cartelle e-mail', description: 'Organizzazione messaggi per cartella.', benefit: 'Inbox ordinata per tipologia.', category: 'email', package: 'professional', status: 'available', module: 'E-mail' },
  { id: 'email-compose', name: 'Composizione e risposta', description: 'Scrivi e rispondi dall\'interno di Flexius.', benefit: 'Comunicazioni tracciate nel CRM.', category: 'email', package: 'professional', status: 'available', module: 'E-mail' },
  { id: 'email-attachments', name: 'Allegati e-mail', description: 'Gestione allegati con preview.', benefit: 'DDT e fatture sempre a portata.', category: 'email', package: 'professional', status: 'available', module: 'E-mail' },
  { id: 'email-classify', name: 'Classificazione operativa', description: 'Tag e categorie su messaggi.', benefit: 'Prioritizzazione comunicazioni.', category: 'email', package: 'professional', status: 'available', module: 'E-mail' },
  { id: 'doc-extract', name: 'Estrazione documenti da e-mail', description: 'Parsing allegati DDT e fatture.', benefit: 'Automazione ingresso documenti.', category: 'email', package: 'innovation', status: 'early-access', module: 'E-mail' },
  { id: 'ddt-import-email', name: 'Importazione DDT da e-mail', description: 'Crea entrata magazzino da allegato.', benefit: 'Zero digitazione per ricevimenti.', category: 'email', package: 'innovation', status: 'early-access', module: 'E-mail' },
  { id: 'invoice-draft', name: 'Bozza fattura da allegato', description: 'Genera bozza fattura da documento.', benefit: 'Accelerazione ciclo amministrativo.', category: 'email', package: 'innovation', status: 'experimental', module: 'E-mail' },
  { id: 'email-tasks', name: 'Attività con scadenza e responsabile', description: 'Task collegati a e-mail con deadline.', benefit: 'Follow-up garantito su ogni messaggio.', category: 'email', package: 'professional', status: 'in-development', module: 'E-mail' },

  // Impostazioni
  { id: 'account-appearance', name: 'Account e aspetto', description: 'Profilo utente e tema interfaccia.', benefit: 'Esperienza personalizzata per operatore.', category: 'settings', package: 'essential', status: 'available', module: 'Impostazioni' },
  { id: 'app-behavior', name: 'Comportamento app', description: 'Preferenze navigazione e notifiche.', benefit: 'Sistema adattato al tuo modo di lavorare.', category: 'settings', package: 'essential', status: 'available', module: 'Impostazioni' },
  { id: 'email-signature', name: 'Firma e-mail', description: 'Firma HTML configurabile.', benefit: 'Comunicazioni professionali uniformi.', category: 'settings', package: 'professional', status: 'available', module: 'Impostazioni' },
  { id: 'company-profile', name: 'Profilo aziendale', description: 'Dati showroom, logo e footer documenti.', benefit: 'Brand coerente su ogni documento.', category: 'settings', package: 'essential', status: 'available', module: 'Impostazioni' },
  { id: 'pricing-settings', name: 'Ricarichi, IVA, tolleranze, prefisso ordini', description: 'Parametri commerciali globali.', benefit: 'Regole prezzo uniformi per tutto il team.', category: 'settings', package: 'essential', status: 'available', module: 'Impostazioni' },
  { id: 'integrations', name: 'SMTP, IMAP e Gemini', description: 'Configurazione servizi esterni.', benefit: 'Integrazioni controllate dall\'admin.', category: 'settings', package: 'professional', status: 'available', module: 'Impostazioni' },
  { id: 'team-roles', name: 'Utenti, team e ruoli', description: 'Gestione accessi e permessi team.', benefit: 'Sicurezza e organizzazione del personale.', category: 'settings', package: 'essential', status: 'available', module: 'Impostazioni' },

  // AI
  { id: 'ai-ddt-read', name: 'Lettura DDT da immagini e PDF', description: 'OCR e AI per estrazione dati DDT.', benefit: 'Elimina digitazione manuale documenti.', category: 'ai', package: 'innovation', status: 'early-access', module: 'AI' },
  { id: 'ai-format-suggest', name: 'Suggerimento formati', description: 'AI suggerisce formati da descrizione.', benefit: 'Catalogazione più rapida.', category: 'ai', package: 'innovation', status: 'experimental', module: 'AI' },
  { id: 'ai-address', name: 'Arricchimento indirizzi', description: 'Normalizzazione indirizzi clienti.', benefit: 'Dati anagrafici più puliti.', category: 'ai', package: 'innovation', status: 'experimental', module: 'AI' },
  { id: 'ai-parsing-modes', name: 'Parsing deterministico, ibrido e AI', description: 'Tre modalità parsing per documento.', benefit: 'Affidabilità configurabile per fornitore.', category: 'ai', package: 'innovation', status: 'early-access', module: 'AI' },
  { id: 'ai-supplier-profiles', name: 'Profili parsing per fornitore', description: 'Regole specifiche per ogni fornitore.', benefit: 'Accuratezza crescente nel tempo.', category: 'ai', package: 'innovation', status: 'early-access', module: 'AI' },
  { id: 'ai-line-memory', name: 'Memoria delle righe', description: 'Apprendimento da correzioni precedenti.', benefit: 'Meno correzioni ad ogni DDT.', category: 'ai', package: 'innovation', status: 'experimental', module: 'AI' },

  // Mobile
  { id: 'mobile-nav', name: 'Navigazione Home, Ordini, Scanner, Logistica', description: 'Bottom nav ottimizzata touch.', benefit: 'Operatività completa da smartphone.', category: 'mobile', package: 'essential', status: 'available', module: 'Mobile' },
  { id: 'mobile-more', name: 'Menu Altro', description: 'Accesso moduli secondari da sheet.', benefit: 'Tutte le funzioni accessibili su mobile.', category: 'mobile', package: 'essential', status: 'available', module: 'Mobile' },
  { id: 'mobile-flows', name: 'Flussi mobile dedicati', description: 'UX specifica per operazioni mobile.', benefit: 'Velocità in magazzino e consegne.', category: 'mobile', package: 'essential', status: 'available', module: 'Mobile' },
  { id: 'mobile-touch', name: 'Interfaccia touch', description: 'Target e gesture ottimizzati.', benefit: 'Utilizzo con guanti e in movimento.', category: 'mobile', package: 'essential', status: 'available', module: 'Mobile' },
  { id: 'mobile-safe-area', name: 'Safe-area handling', description: 'Supporto notch e barre sistema.', benefit: 'Layout corretto su ogni device.', category: 'mobile', package: 'essential', status: 'available', module: 'Mobile' },
  { id: 'mobile-desktop-switch', name: 'Cambio automatico desktop/mobile', description: 'Layout adattivo per viewport.', benefit: 'Un\'app, ogni dispositivo.', category: 'mobile', package: 'essential', status: 'available', module: 'Mobile' },

  // Enterprise (in sviluppo)
  { id: 'multi-site', name: 'Multi-sede', description: 'Gestione più punti vendita/magazzino.', benefit: 'Visione unificata su più location.', category: 'platform', package: 'enterprise', status: 'in-development', module: 'Piattaforma' },
  { id: 'custom-integrations', name: 'Integrazioni personalizzate', description: 'API e connettori su misura.', benefit: 'Flexius nel tuo ecosistema software.', category: 'platform', package: 'enterprise', status: 'in-development', module: 'Integrazioni' },
  { id: 'complex-migration', name: 'Migrazione dati complessa', description: 'Servizio migrazione da gestionali legacy.', benefit: 'Transizione senza perdita dati.', category: 'platform', package: 'enterprise', status: 'in-development', module: 'Onboarding' },
  { id: 'custom-workflows', name: 'Workflow su misura', description: 'Automazioni personalizzate per processo.', benefit: 'Sistema adattato al tuo metodo di lavoro.', category: 'platform', package: 'enterprise', status: 'in-development', module: 'Automazioni' },
  { id: 'dedicated-sla', name: 'SLA dedicato', description: 'Service level agreement personalizzato.', benefit: 'Garanzie di uptime e risposta.', category: 'platform', package: 'enterprise', status: 'in-development', module: 'Supporto' },
];

export function getFeaturesByPackage(tier: string): Feature[] {
  const order = ['essential', 'professional', 'innovation', 'enterprise'];
  const idx = order.indexOf(tier);
  if (idx === -1) return features;
  return features.filter((f) => order.indexOf(f.package) <= idx);
}
