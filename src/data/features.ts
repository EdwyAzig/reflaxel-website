// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import type { Feature } from './types';

/** All commercial features — edit here to update explorer and pricing comparison */
export const features: Feature[] = [
  // Piattaforma
  { id: 'pin-login', name: tr("Login PIN e password"), description: tr("Accesso sicuro con credenziali o PIN rapido."), benefit: tr("Accesso veloce in showroom senza compromettere la sicurezza."), category: 'platform', package: 'essential', status: 'available', module: tr("Autenticazione") },
  { id: 'jwt-sessions', name: tr("Sessioni JWT"), description: tr("Gestione sessioni con token e scadenza configurabile."), benefit: tr("Sessioni stabili su desktop e mobile."), category: 'platform', package: 'essential', status: 'available', module: tr("Autenticazione") },
  { id: 'roles', name: tr("Ruoli ADMIN, OFFICE, WORKER, TECH, CUSTOMER"), description: tr("Cinque ruoli con permessi granulari."), benefit: tr("Ogni persona vede solo ciò che serve al proprio lavoro."), category: 'platform', package: 'essential', status: 'available', module: tr("Autenticazione") },
  { id: 'role-nav', name: tr("Navigazione basata sul ruolo"), description: tr("Menu e moduli filtrati automaticamente per ruolo."), benefit: tr("Interfaccia pulita senza funzioni fuori contesto."), category: 'platform', package: 'essential', status: 'available', module: tr("Autenticazione") },
  { id: 'feature-flags', name: tr("Feature flag per organizzazione"), description: tr("Attiva o disattiva moduli per ogni azienda."), benefit: tr("Rollout controllato di nuove funzionalità."), category: 'platform', package: 'professional', status: 'available', module: tr("Configurazione") },
  { id: 'global-search', name: tr("Ricerca globale Ctrl+K"), description: tr("Command palette per ordini, clienti, prodotti e pallet."), benefit: tr("Trova qualsiasi dato in secondi dalla tastiera."), category: 'platform', package: 'professional', status: 'available', module: tr("Piattaforma") },
  { id: 'realtime', name: tr("Aggiornamenti real-time"), description: tr("Notifiche e sync via WebSocket."), benefit: tr("Ufficio e magazzino sempre allineati."), category: 'platform', package: 'professional', status: 'available', module: tr("Piattaforma") },
  { id: 'incremental-sync', name: tr("Sincronizzazione incrementale"), description: tr("Caricamento dati solo delle modifiche recenti."), benefit: tr("Prestazioni rapide anche con cataloghi grandi."), category: 'platform', package: 'professional', status: 'available', module: tr("Piattaforma") },
  { id: 'deep-link-qr', name: tr("Deep link QR"), description: tr("Scansione QR apre direttamente la scheda corretta."), benefit: tr("Zero ricerche manuali in magazzino."), category: 'platform', package: 'professional', status: 'available', module: 'QR' },
  { id: 'calculator', name: tr("Calcolatore mq, metri lineari e sfrido"), description: tr("Strumento integrato per calcoli piastrelle."), benefit: tr("Preventivi precisi senza fogli Excel."), category: 'platform', package: 'essential', status: 'available', module: tr("Utility") },

  // Dashboard
  { id: 'office-dashboard', name: tr("Dashboard ufficio"), description: tr("KPI vendite, ordini attivi, consegne e salute catalogo."), benefit: tr("Panoramica operativa al primo accesso."), category: 'dashboard', package: 'essential', status: 'available', module: tr("Dashboard") },
  { id: 'worker-dashboard', name: tr("Dashboard magazziniere"), description: tr("Ordini da preparare, pallet senza posizione, scorte basse."), benefit: tr("Priorità operative chiare per il magazzino."), category: 'dashboard', package: 'essential', status: 'available', module: tr("Dashboard") },
  { id: 'sales-chart', name: tr("Grafico vendite"), description: tr("Andamento fatturato e ordini nel tempo."), benefit: tr("Trend visibili per decisioni commerciali."), category: 'dashboard', package: 'essential', status: 'available', module: tr("Dashboard") },
  { id: 'action-queue', name: tr("Action queue"), description: tr("Coda attività prioritarie da completare."), benefit: tr("Nulla resta in sospeso senza tracciamento."), category: 'dashboard', package: 'professional', status: 'available', module: tr("Dashboard") },
  { id: 'catalog-health', name: tr("Salute del catalogo"), description: tr("Indicatori prodotti incompleti o senza foto."), benefit: tr("Obiettivo: showroom sempre curato (in sviluppo)."), category: 'dashboard', package: 'essential', status: 'in-development', module: tr("Dashboard") },

  // Vendite
  { id: 'order-mgmt', name: tr("Gestione ordini"), description: tr("Creazione, modifica e chiusura ordini cliente."), benefit: tr("Ciclo ordine completo in un unico flusso."), category: 'sales', package: 'essential', status: 'available', module: tr("Ordini") },
  { id: 'order-wizard', name: tr("Procedura guidata creazione ordine"), description: tr("Step-by-step per nuovi ordini."), benefit: tr("Meno errori per operatori nuovi."), category: 'sales', package: 'essential', status: 'available', module: tr("Ordini") },
  { id: 'order-lines', name: tr("Righe, pagamenti e documenti"), description: tr("Righe ordine con prezzi, acconti e allegati."), benefit: tr("Documentazione completa per ogni vendita."), category: 'sales', package: 'essential', status: 'available', module: tr("Ordini") },
  { id: 'order-logistics', name: tr("Logistica ordine integrata"), description: tr("Consegne collegate direttamente all'ordine."), benefit: tr("Coordinamento vendita-consegna senza passaggi extra."), category: 'sales', package: 'essential', status: 'available', module: tr("Ordini") },
  { id: 'stock-movements', name: tr("Movimenti di magazzino"), description: tr("Scarico automatico o manuale da ordine."), benefit: tr("Scorte sempre coerenti con le vendite."), category: 'sales', package: 'essential', status: 'available', module: tr("Ordini") },
  { id: 'e-invoice', name: tr("Fatturazione elettronica XML SDI/Aruba"), description: tr("Generazione XML conforme per invio SDI."), benefit: tr("Fatturazione integrata nel flusso ordine."), category: 'sales', package: 'professional', status: 'available', module: tr("Documenti") },
  { id: 'pdf-docs', name: tr("PDF, dichiarazioni vendita e WhatsApp"), description: tr("Modelli documenti e messaggi precompilati."), benefit: tr("Comunicazioni professionali in un click."), category: 'sales', package: 'essential', status: 'available', module: tr("Documenti") },
  { id: 'quick-order-scan', name: tr("Ordini rapidi da scansione"), description: tr("Crea ordine scansionando prodotti o pallet."), benefit: tr("Vendita veloce direttamente dal magazzino."), category: 'sales', package: 'professional', status: 'available', module: tr("Ordini") },
  { id: 'order-lifecycle', name: tr("Ciclo completo ordine"), description: tr("Da bozza a chiuso con timeline stati."), benefit: tr("Tracciabilità totale per ogni commessa."), category: 'sales', package: 'essential', status: 'available', module: tr("Ordini") },

  // CRM
  { id: 'clients-private', name: tr("Clienti privati e aziende"), description: tr("Anagrafica completa con dati fiscali."), benefit: tr("Scheda unica per ogni tipo di cliente."), category: 'crm', package: 'essential', status: 'available', module: tr("Clienti") },
  { id: 'vat-cf', name: tr("Partita IVA e codice fiscale"), description: tr("Validazione e archivio dati fiscali."), benefit: tr("Documenti sempre corretti."), category: 'crm', package: 'essential', status: 'available', module: tr("Clienti") },
  { id: 'client-search', name: tr("Ricerca e schede mobile"), description: tr("Ricerca rapida con scheda ottimizzata mobile."), benefit: tr("Consulta clienti anche in pavimento showroom."), category: 'crm', package: 'essential', status: 'available', module: tr("Clienti") },
  { id: 'showroom-access', name: tr("Accesso showroom cliente"), description: tr("Portale catalogo riservato per clienti."), benefit: tr("Portale cliente — in sviluppo."), category: 'crm', package: 'essential', status: 'in-development', module: tr("Showroom") },
  { id: 'whatsapp-compose', name: tr("Composizione WhatsApp"), description: tr("Messaggi precompilati con dati ordine."), benefit: tr("Comunicazioni rapide e coerenti."), category: 'crm', package: 'essential', status: 'available', module: tr("Clienti") },
  { id: 'price-history', name: tr("Storico prezzi cliente"), description: tr("Precedenti condizioni commerciali per cliente."), benefit: tr("Negoziazione informata e coerente."), category: 'crm', package: 'professional', status: 'available', module: tr("Clienti") },

  // Catalogo
  { id: 'catalog-curator', name: tr("Catalog curator"), description: tr("Editor completo prodotti e collezioni."), benefit: tr("Curatore catalogo — modulo in lavorazione."), category: 'catalog', package: 'essential', status: 'in-development', module: tr("Catalogo") },
  { id: 'product-photos', name: tr("Foto, schede PDF e specifiche"), description: tr("Galleria immagini e documenti tecnici."), benefit: tr("Vetrina digitale — in arrivo."), category: 'catalog', package: 'essential', status: 'in-development', module: tr("Catalogo") },
  { id: 'warehouse-showroom-mode', name: tr("Modalità Magazzino e Vetrina"), description: tr("Due viste dello stesso prodotto."), benefit: tr("Viste separate — in sviluppo."), category: 'catalog', package: 'essential', status: 'in-development', module: tr("Catalogo") },
  { id: 'customer-showroom', name: tr("Showroom riservato clienti"), description: tr("Vetrina filtrata per accesso cliente."), benefit: tr("Esperienza cliente — early access su richiesta."), category: 'catalog', package: 'essential', status: 'in-development', module: tr("Showroom") },
  { id: 'cat-scan', name: tr("Scansione CAT-*"), description: tr("QR catalogo apre scheda prodotto."), benefit: tr("QR catalogo — in beta."), category: 'catalog', package: 'professional', status: 'in-development', module: tr("Catalogo") },
  { id: 'catalog-import', name: tr("Import cataloghi Excel/METEL"), description: tr("Importazione massiva da file fornitore."), benefit: tr("Import catalogo — in roadmap."), category: 'catalog', package: 'professional', status: 'in-development', module: tr("Catalogo") },
  { id: 'collections', name: tr("Collezioni e abbinamenti"), description: tr("Raggruppamento prodotti per collezione."), benefit: tr("Collezioni — in sviluppo."), category: 'catalog', package: 'essential', status: 'in-development', module: tr("Catalogo") },
  { id: 'product-layouts', name: tr("Layout piastrelle, sanitari, rubinetteria"), description: tr("Schede specifiche per tipologia prodotto."), benefit: tr("Campi pertinenti per ogni categoria."), category: 'catalog', package: 'essential', status: 'in-development', module: tr("Catalogo") },

  // Inventario
  { id: 'inventory-search', name: tr("Ricerca e raggruppamento"), description: tr("Ricerca avanzata per codice, formato, fornitore."), benefit: tr("Trova materiale in secondi."), category: 'inventory', package: 'essential', status: 'available', module: tr("Inventario") },
  { id: 'min-stock', name: tr("Scorte minime"), description: tr("Soglie e alert scorte basse."), benefit: tr("Mai senza materiale per ordini urgenti."), category: 'inventory', package: 'essential', status: 'available', module: tr("Inventario") },
  { id: 'product-sets', name: tr("Articoli composti"), description: tr("Set di prodotti venduti insieme."), benefit: tr("Gestione kit bagno o pavimento completo."), category: 'inventory', package: 'essential', status: 'available', module: tr("Inventario") },
  { id: 'ddt-manual', name: tr("Ricezione DDT manuale"), description: tr("Inserimento righe DDT a mano."), benefit: tr("Controllo totale su ogni entrata."), category: 'inventory', package: 'essential', status: 'available', module: tr("Inventario") },
  { id: 'ddt-ai', name: tr("Estrazione AI dei DDT"), description: tr("Lettura automatica da PDF e immagini."), benefit: tr("Risparmio ore di digitazione manuale."), category: 'inventory', package: 'innovation', status: 'early-access', module: tr("Inventario") },
  { id: 'doc-archive', name: tr("Archivio documentale"), description: tr("Storage centralizzato documenti fornitore."), benefit: tr("Tutti i DDT e fatture in un posto."), category: 'inventory', package: 'professional', status: 'available', module: tr("Inventario") },
  { id: 'batch-processing', name: tr("Elaborazione batch"), description: tr("Operazioni massive su selezioni."), benefit: tr("Aggiornamenti rapidi su molti articoli."), category: 'inventory', package: 'professional', status: 'available', module: tr("Inventario") },
  { id: 'audit-trail', name: tr("Movimenti con audit trail"), description: tr("Storico completo ogni movimento."), benefit: tr("Tracciabilità per controlli e verifiche."), category: 'inventory', package: 'professional', status: 'available', module: tr("Inventario") },
  { id: 'mq-pieces', name: tr("Materiali a mq o pezzi"), description: tr("Unità di misura flessibili per articolo."), benefit: tr("Gestione corretta per piastrelle e sanitari."), category: 'inventory', package: 'essential', status: 'available', module: tr("Inventario") },

  // Fornitori
  { id: 'supplier-dir', name: tr("Rubrica fornitori"), description: tr("Anagrafica fornitori con contatti."), benefit: tr("Tutti i rapporti commerciali centralizzati."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },
  { id: 'multi-pricelist', name: tr("Listini multipli"), description: tr("Più listini per fornitore con date validità."), benefit: tr("Prezzi sempre aggiornati e confrontabili."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },
  { id: 'pricelist-import', name: tr("Importazione listini"), description: tr("Import CSV/Excel listini fornitore."), benefit: tr("Aggiornamento listini in minuti."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },
  { id: 'supplier-invoices', name: tr("Fatture fornitori"), description: tr("Registro fatture passive con scadenze."), benefit: tr("Controllo pagamenti e insoluti."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },
  { id: 'payment-terms', name: tr("Scadenze 30/60/90"), description: tr("Monitoraggio scadenze pagamento."), benefit: tr("Cash flow sotto controllo."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },
  { id: 'overdue-monitor', name: tr("Monitoraggio insoluti"), description: tr("Alert su pagamenti in ritardo."), benefit: tr("Nessuna scadenza dimenticata."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },
  { id: 'payment-plans', name: tr("Piani di pagamento"), description: tr("Rateizzazione pagamenti fornitore."), benefit: tr("Gestione accordi commerciali complessi."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },
  { id: 'purchase-requests', name: tr("Richieste di acquisto"), description: tr("Ordini a fornitore da scorte basse."), benefit: tr("Riordino proattivo del materiale."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },
  { id: 'supplier-email', name: tr("E-mail al fornitore"), description: tr("Generazione e-mail ordine precompilata."), benefit: tr("Comunicazione rapida con fornitori."), category: 'suppliers', package: 'professional', status: 'available', module: tr("Fornitori") },

  // WMS
  { id: 'wms-scanner', name: tr("Scanner ricezione e picking"), description: tr("Flussi scanner per entrata e uscita merce."), benefit: tr("Operazioni magazzino senza carta."), category: 'wms', package: 'professional', status: 'available', module: tr("Magazzino") },
  { id: 'pallet-mgmt', name: tr("Gestione pallet"), description: tr("Creazione, modifica e tracking pallet."), benefit: tr("Tracciabilità fisica della merce."), category: 'wms', package: 'professional', status: 'available', module: tr("Magazzino") },
  { id: 'bulk-pallets', name: tr("Creazione massiva pallet vuoti"), description: tr("Genera pallet in batch per ricezione."), benefit: tr("Preparazione rapida per arrivi grandi."), category: 'wms', package: 'professional', status: 'available', module: tr("Magazzino") },
  { id: 'pallet-labels', name: tr("Etichette PDF pallet"), description: tr("Stampa etichette identificative."), benefit: tr("Identificazione immediata in magazzino."), category: 'wms', package: 'professional', status: 'available', module: tr("Magazzino") },
  { id: 'phomemo', name: tr("Stampa termica Phomemo BLE"), description: tr("Stampa Bluetooth su etichette termiche."), benefit: tr("Etichette professionali senza cavo."), category: 'wms', package: 'professional', status: 'available', module: tr("Magazzino") },
  { id: 'warehouse-map', name: tr("Mappa multipiano"), description: tr("Visualizzazione zone, scaffali e slot."), benefit: tr("Mappa magazzino — in sviluppo, anteprima su richiesta."), category: 'wms', package: 'professional', status: 'in-development', module: tr("Magazzino") },
  { id: 'rack-wizard', name: tr("Rack wizard"), description: tr("Configurazione scaffali guidata."), benefit: tr("Setup magazzino senza competenze tecniche."), category: 'wms', package: 'professional', status: 'in-development', module: tr("Magazzino") },
  { id: 'scale-calibrator', name: tr("Calibratore di scala"), description: tr("Calibra proporzioni mappa su planimetria."), benefit: tr("Calibrazione mappa — in sviluppo."), category: 'wms', package: 'professional', status: 'in-development', module: tr("Magazzino") },
  { id: 'provisional-orders', name: tr("Ordini provvisori da scansione"), description: tr("Ordini showroom rapidi da QR."), benefit: tr("Cattura richieste cliente in tempo reale."), category: 'wms', package: 'professional', status: 'available', module: tr("Magazzino") },
  { id: 'damage-reports', name: tr("Segnalazioni danni con foto"), description: tr("Report danni con allegati fotografici."), benefit: tr("Documentazione per contestazioni fornitore."), category: 'wms', package: 'professional', status: 'available', module: tr("Magazzino") },

  // Logistica
  { id: 'delivery-schedule', name: tr("Programmazione consegne"), description: tr("Calendario consegne con filtri e stati."), benefit: tr("Pianificazione mezzi e personale."), category: 'logistics', package: 'essential', status: 'available', module: tr("Logistica") },
  { id: 'delivery-filters', name: tr("Filtri da consegnare/consegnate"), description: tr("Viste filtrate per stato consegna."), benefit: tr("Focus sulle consegne del giorno."), category: 'logistics', package: 'essential', status: 'available', module: tr("Logistica") },
  { id: 'delivery-confirm', name: tr("Conferma consegna"), description: tr("Registrazione consegna completata."), benefit: tr("Prova di avvenuta consegna."), category: 'logistics', package: 'essential', status: 'available', module: tr("Logistica") },
  { id: 'pickup-delay', name: tr("Rilevamento ritardo ritiro"), description: tr("Alert su ritardi ritiro merce."), benefit: tr("Intervento proattivo su blocchi."), category: 'logistics', package: 'professional', status: 'available', module: tr("Logistica") },
  { id: 'whatsapp-notify', name: tr("Notifiche WhatsApp"), description: tr("Messaggi automatici stato consegna."), benefit: tr("Cliente informato senza telefonate."), category: 'logistics', package: 'professional', status: 'available', module: tr("Logistica") },

  // QR Studio
  { id: 'qr-labels', name: tr("Etichette pallet, prodotto, catalogo, posizione, DDT"), description: tr("QR per ogni entità del sistema."), benefit: tr("Identificazione universale in magazzino."), category: 'qr', package: 'professional', status: 'available', module: tr("QR Studio") },
  { id: 'qr-editor', name: tr("Editor visuale QR"), description: tr("Personalizza layout etichette QR."), benefit: tr("Etichette professionali e leggibili."), category: 'qr', package: 'professional', status: 'available', module: tr("QR Studio") },
  { id: 'qr-presets', name: tr("Preset etichette"), description: tr("Modelli salvati per stampa rapida."), benefit: tr("Coerenza visiva su tutte le etichette."), category: 'qr', package: 'professional', status: 'available', module: tr("QR Studio") },
  { id: 'qr-multi-select', name: tr("Selezione multipla"), description: tr("Stampa batch di etichette."), benefit: tr("Etichette per intere ricevimenti."), category: 'qr', package: 'professional', status: 'available', module: tr("QR Studio") },
  { id: 'qr-pdf-export', name: tr("Esportazione PDF etichette"), description: tr("Export PDF per stampa o invio."), benefit: tr("Condivisione etichette con stampatori."), category: 'qr', package: 'professional', status: 'available', module: tr("QR Studio") },
  { id: 'qr-thermal', name: tr("Stampa termica QR"), description: tr("Stampa diretta su termica."), benefit: tr("Etichette immediate in magazzino."), category: 'qr', package: 'professional', status: 'available', module: tr("QR Studio") },

  // E-mail
  { id: 'imap-sync', name: tr("Sincronizzazione IMAP"), description: tr("Posta aziendale integrata nel gestionale."), benefit: tr("E-mail operative nel flusso di lavoro."), category: 'email', package: 'professional', status: 'available', module: tr("E-mail") },
  { id: 'email-folders', name: tr("Cartelle e-mail"), description: tr("Organizzazione messaggi per cartella."), benefit: tr("Inbox ordinata per tipologia."), category: 'email', package: 'professional', status: 'available', module: tr("E-mail") },
  { id: 'email-compose', name: tr("Composizione e risposta"), description: tr("Scrivi e rispondi dall'interno di Flexius."), benefit: tr("Comunicazioni tracciate nel CRM."), category: 'email', package: 'professional', status: 'available', module: tr("E-mail") },
  { id: 'email-attachments', name: tr("Allegati e-mail"), description: tr("Gestione allegati con preview."), benefit: tr("DDT e fatture sempre a portata."), category: 'email', package: 'professional', status: 'available', module: tr("E-mail") },
  { id: 'email-classify', name: tr("Classificazione operativa"), description: tr("Tag e categorie su messaggi."), benefit: tr("Prioritizzazione comunicazioni."), category: 'email', package: 'professional', status: 'available', module: tr("E-mail") },
  { id: 'doc-extract', name: tr("Estrazione documenti da e-mail"), description: tr("Parsing allegati DDT e fatture."), benefit: tr("Automazione ingresso documenti."), category: 'email', package: 'innovation', status: 'early-access', module: tr("E-mail") },
  { id: 'ddt-import-email', name: tr("Importazione DDT da e-mail"), description: tr("Crea entrata magazzino da allegato."), benefit: tr("Zero digitazione per ricevimenti."), category: 'email', package: 'innovation', status: 'early-access', module: tr("E-mail") },
  { id: 'invoice-draft', name: tr("Bozza fattura da allegato"), description: tr("Genera bozza fattura da documento."), benefit: tr("Accelerazione ciclo amministrativo."), category: 'email', package: 'innovation', status: 'experimental', module: tr("E-mail") },
  { id: 'email-tasks', name: tr("Attività con scadenza e responsabile"), description: tr("Task collegati a e-mail con deadline."), benefit: tr("Follow-up garantito su ogni messaggio."), category: 'email', package: 'professional', status: 'in-development', module: tr("E-mail") },

  // Impostazioni
  { id: 'account-appearance', name: tr("Account e aspetto"), description: tr("Profilo utente e tema interfaccia."), benefit: tr("Esperienza personalizzata per operatore."), category: 'settings', package: 'essential', status: 'available', module: tr("Impostazioni") },
  { id: 'app-behavior', name: tr("Comportamento app"), description: tr("Preferenze navigazione e notifiche."), benefit: tr("Sistema adattato al tuo modo di lavorare."), category: 'settings', package: 'essential', status: 'available', module: tr("Impostazioni") },
  { id: 'email-signature', name: tr("Firma e-mail"), description: tr("Firma HTML configurabile."), benefit: tr("Comunicazioni professionali uniformi."), category: 'settings', package: 'professional', status: 'available', module: tr("Impostazioni") },
  { id: 'company-profile', name: tr("Profilo aziendale"), description: tr("Dati showroom, logo e footer documenti."), benefit: tr("Brand coerente su ogni documento."), category: 'settings', package: 'essential', status: 'available', module: tr("Impostazioni") },
  { id: 'pricing-settings', name: tr("Ricarichi, IVA, tolleranze, prefisso ordini"), description: tr("Parametri commerciali globali."), benefit: tr("Regole prezzo uniformi per tutto il team."), category: 'settings', package: 'essential', status: 'available', module: tr("Impostazioni") },
  { id: 'integrations', name: tr("SMTP, IMAP e Gemini"), description: tr("Configurazione servizi esterni."), benefit: tr("Integrazioni controllate dall'admin."), category: 'settings', package: 'professional', status: 'available', module: tr("Impostazioni") },
  { id: 'team-roles', name: tr("Utenti, team e ruoli"), description: tr("Gestione accessi e permessi team."), benefit: tr("Sicurezza e organizzazione del personale."), category: 'settings', package: 'essential', status: 'available', module: tr("Impostazioni") },

  // AI
  { id: 'ai-ddt-read', name: tr("Lettura DDT da immagini e PDF"), description: tr("OCR e AI per estrazione dati DDT."), benefit: tr("Elimina digitazione manuale documenti."), category: 'ai', package: 'innovation', status: 'early-access', module: 'AI' },
  { id: 'ai-format-suggest', name: tr("Suggerimento formati"), description: tr("AI suggerisce formati da descrizione."), benefit: tr("Catalogazione più rapida."), category: 'ai', package: 'innovation', status: 'experimental', module: 'AI' },
  { id: 'ai-address', name: tr("Arricchimento indirizzi"), description: tr("Normalizzazione indirizzi clienti."), benefit: tr("Dati anagrafici più puliti."), category: 'ai', package: 'innovation', status: 'experimental', module: 'AI' },
  { id: 'ai-parsing-modes', name: tr("Parsing deterministico, ibrido e AI"), description: tr("Tre modalità parsing per documento."), benefit: tr("Affidabilità configurabile per fornitore."), category: 'ai', package: 'innovation', status: 'early-access', module: 'AI' },
  { id: 'ai-supplier-profiles', name: tr("Profili parsing per fornitore"), description: tr("Regole specifiche per ogni fornitore."), benefit: tr("Accuratezza crescente nel tempo."), category: 'ai', package: 'innovation', status: 'early-access', module: 'AI' },
  { id: 'ai-line-memory', name: tr("Memoria delle righe"), description: tr("Apprendimento da correzioni precedenti."), benefit: tr("Meno correzioni ad ogni DDT."), category: 'ai', package: 'innovation', status: 'experimental', module: 'AI' },

  // Mobile
  { id: 'mobile-nav', name: tr("Navigazione Home, Ordini, Scanner, Logistica"), description: tr("Bottom nav ottimizzata touch."), benefit: tr("Operatività completa da smartphone."), category: 'mobile', package: 'essential', status: 'available', module: tr("Mobile") },
  { id: 'mobile-more', name: tr("Menu Altro"), description: tr("Accesso moduli secondari da sheet."), benefit: tr("Tutte le funzioni accessibili su mobile."), category: 'mobile', package: 'essential', status: 'available', module: tr("Mobile") },
  { id: 'mobile-flows', name: tr("Flussi mobile dedicati"), description: tr("UX specifica per operazioni mobile."), benefit: tr("Velocità in magazzino e consegne."), category: 'mobile', package: 'essential', status: 'available', module: tr("Mobile") },
  { id: 'mobile-touch', name: tr("Interfaccia touch"), description: tr("Target e gesture ottimizzati."), benefit: tr("Utilizzo con guanti e in movimento."), category: 'mobile', package: 'essential', status: 'available', module: tr("Mobile") },
  { id: 'mobile-safe-area', name: tr("Safe-area handling"), description: tr("Supporto notch e barre sistema."), benefit: tr("Layout corretto su ogni device."), category: 'mobile', package: 'essential', status: 'available', module: tr("Mobile") },
  { id: 'mobile-desktop-switch', name: tr("Cambio automatico desktop/mobile"), description: tr("Layout adattivo per viewport."), benefit: tr("Un'app, ogni dispositivo."), category: 'mobile', package: 'essential', status: 'available', module: tr("Mobile") },

  // Enterprise (in sviluppo)
  { id: 'multi-site', name: tr("Multi-sede"), description: tr("Gestione più punti vendita/magazzino."), benefit: tr("Visione unificata su più location."), category: 'platform', package: 'enterprise', status: 'in-development', module: tr("Piattaforma") },
  { id: 'custom-integrations', name: tr("Integrazioni personalizzate"), description: tr("API e connettori su misura."), benefit: tr("Flexius nel tuo ecosistema software."), category: 'platform', package: 'enterprise', status: 'in-development', module: tr("Integrazioni") },
  { id: 'complex-migration', name: tr("Migrazione dati complessa"), description: tr("Servizio migrazione da gestionali legacy."), benefit: tr("Transizione senza perdita dati."), category: 'platform', package: 'enterprise', status: 'in-development', module: tr("Onboarding") },
  { id: 'custom-workflows', name: tr("Workflow su misura"), description: tr("Automazioni personalizzate per processo."), benefit: tr("Sistema adattato al tuo metodo di lavoro."), category: 'platform', package: 'enterprise', status: 'in-development', module: tr("Automazioni") },
  { id: 'dedicated-sla', name: tr("SLA dedicato"), description: tr("Service level agreement personalizzato."), benefit: tr("Garanzie di uptime e risposta."), category: 'platform', package: 'enterprise', status: 'in-development', module: tr("Supporto") },
];

export function getFeaturesByPackage(tier: string): Feature[] {
  const order = ['essential', 'professional', 'innovation', 'enterprise'];
  const idx = order.indexOf(tier);
  if (idx === -1) return features;
  return features.filter((f) => order.indexOf(f.package) <= idx);
}
