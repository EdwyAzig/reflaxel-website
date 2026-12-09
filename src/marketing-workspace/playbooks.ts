import index from './knowledge-index.json';
import { adChannels, contentPlans } from '@/data/marketing';
import type { Lesson, ServiceId, StepDefinition, SourceRef } from './types';
export const lessons = index as Lesson[];
export const templateVersion = '2026-10-31.2';
export const services: { id: ServiceId; name: string; detail: string; code: string; fee: number; offered: boolean }[] = [
  { id: 'social', name: 'Social Media', detail: 'Facebook & Instagram · piano editoriale', code: 'SOC', fee: contentPlans[0].price6 * 100, offered: true },
  ...adChannels.map(c => ({ id: c.id, name: c.short, detail: c.name, code: c.id === 'meta' ? 'META' : c.id === 'google' ? 'GOOG' : 'TIK', fee: c.management * 100, offered: true })),
  { id: 'seo', name: 'SEO & Local', detail: 'Ricerca organica e Google Business Profile', code: 'SEO', fee: 0, offered: false },
  { id: 'email', name: 'Email Marketing', detail: 'Newsletter e percorsi di follow-up', code: 'MAIL', fee: 0, offered: false },
];
function ref(lessonId: string, match: string): SourceRef {
  const lesson = lessons.find(l => l.id === lessonId);
  if (!lesson) throw new Error('Lezione mancante: ' + lessonId);
  const section = lesson.sections.find(s => s.title.toLowerCase().includes(match.toLowerCase())) ?? lesson.sections[0];
  return { lessonId, sectionId: section.id, version: lesson.version };
}
const step = (id: string, phase: string, title: string, goal: string, instructions: string[], fields: string[], checks: string[], sources: [string, string][], extra: Partial<StepDefinition> = {}): StepDefinition => ({
  id, phase, title, goal, instructions, fields: fields.map((label, i) => ({ key: 'answer' + i, label })), checks, sources: sources.map(([id, match]) => ref(id, match)), ...extra,
});
const common = () => [
  step('brief', '01 · Fondamenta', 'Un obiettivo, prima di tutto.', 'Concordare un risultato misurabile e capire cosa rende utile l’offerta del cliente.', [
    'Apri il profilo del cliente: leggi prodotti, servizi, zona e materiali già disponibili. Chiedi ciò che manca, senza riutilizzare ipotesi di altri clienti.',
    'Scegli una sola priorità: richieste qualificate, prenotazioni, vendite o presenza. Scrivi il valore attuale e il risultato desiderato con una scadenza.',
    'Concorda cosa conta come conversione, come verrà registrata e chi risponderà ai contatti. Separa compenso, budget media e attività fuori accordo.',
  ], ['Risultato atteso, misura e scadenza', 'Offerta, margine e gestione dei contatti'], ['Obiettivo confermato dal cliente', 'Perimetro del servizio e materiali necessari verificati'], [['l-002', 'core concepts'], ['l-003', 'target']]),
  step('brand', '01 · Fondamenta', 'Metti a fuoco il brand.', 'Rendere riconoscibili e coerenti i materiali del cliente.', [
    'Nel Brand Hub inserisci logo, palette, font, tono e messaggio principale. Raccogli un esempio approvato e ciò che il cliente vuole evitare.',
    'Controlla leggibilità, contatti e diritti di utilizzo dei materiali. Non segnare il brand come verificato finché manca il riscontro del cliente.',
  ], ['Direzione creativa concordata'], ['Brand e utilizzo dei materiali verificati'], [['l-038', 'core concepts'], ['l-039', 'core concepts']], { condition: 'missingBrand' }),
];
const socialSetup = () => [
  step('social-create', '02 · Accessi', 'Prepara i profili mancanti.', 'Avere gli asset del cliente pronti prima di produrre o promuovere contenuti.', [
    'Chiedi se esistono già una Pagina Facebook e un profilo Instagram professionale. Cerca e verifica i profili per evitare duplicati.',
    'Se mancano, accompagna il titolare nella creazione tramite la piattaforma ufficiale. Completa nome, categoria, logo, bio, sito e contatti.',
    'Chiedi al titolare di assegnare accessi nominativi tramite gli strumenti aziendali disponibili. Registra URL e riscontro, mai password o codici.',
  ], ['Profili predisposti e accessi verificati'], ['Proprietà del cliente e accessi nominativi controllati'], [['l-024', 'core concepts'], ['l-025', 'core concepts']], { condition: 'missingSocial' }),
  step('social-access', '02 · Accessi', 'Verifica gli account esistenti.', 'Lavorare sui profili corretti con permessi appropriati.', [
    'Apri i link salvati nel Brand Hub e confrontali con quelli confermati dal cliente. Verifica che la Pagina e il profilo professionale appartengano alla stessa attività.',
    'Con il titolare verifica collegamenti e permessi nel portfolio aziendale. Prova l’accesso agli strumenti necessari senza pubblicare contenuti di prova.',
  ], ['Asset e permessi controllati'], ['Accesso operativo verificato senza condivisione di password'], [['l-024', 'core concepts'], ['l-025', 'core concepts']], { condition: 'socialReady' }),
];
const strategy = (paid: boolean) => step('strategy', '03 · Strategia', 'Scegli chi vuoi raggiungere.', 'Tradurre il brief in pubblico, messaggio e ipotesi da verificare.', [
  'Leggi pubblico, area, offerta e concorrenti nel profilo. Descrivi il segmento prioritario, il problema concreto e il motivo per scegliere questa attività.',
  paid ? 'Distingui pubblico nuovo e persone già interessate. Definisci offerta, messaggio, destinazione e variabile da testare; documenta le ipotesi di costo nel planner.' : 'Scegli rubriche e formati in base al piano concordato. Distribuisci contenuti utili, prove del lavoro e proposte commerciali senza superare il mix incluso.',
], ['Pubblico, area e messaggio principale', paid ? 'Ipotesi di test, destinazione e budget' : 'Rubriche, formati e quantità concordate'], ['Messaggio coerente con l’offerta', 'Pubblico e piano verificati'], [['l-003', 'core concepts'], [paid ? 'l-048' : 'l-008', 'framework']]);
const creative = (video = false) => step('creative', '04 · Produzione', video ? 'Prepara le varianti video.' : 'Dai forma al messaggio.', 'Produrre i contenuti usando il brand e i materiali autorizzati del cliente.', [
  'Apri lo Studio da questa campagna. Il Brand Kit e la libreria restano quelli del cliente; scegli una direzione e personalizza titoli, immagini e CTA.',
  video ? 'Per i video usa i file del cliente e gli strumenti di montaggio esterni: documenta apertura, dimostrazione, CTA, formato e sottotitoli. Lo Studio attuale gestisce grafiche statiche.' : 'Crea varianti coerenti e cambia una variabile alla volta. Controlla leggibilità, ritaglio, contatti e destinazione nel formato finale.',
  'Collega le creazioni alla campagna con il pulsante nello Studio. Per materiali esterni registra un link accessibile come prova. Indica eventuali revisioni richieste.',
], ['Contenuti, varianti e destinazione della CTA'], ['Materiali autorizzati e dati corretti', 'Controllo visivo nel formato finale completato'], [['l-032', 'core concepts'], [video ? 'l-036' : 'l-039', 'core concepts']], { creative: true });
const tracking = () => step('tracking', '02 · Accessi', 'Misura le azioni che contano.', 'Verificare conversioni e destinazione prima di spendere.', [
  'Conferma l’account pubblicitario del cliente e il metodo di fatturazione direttamente in piattaforma; registra solo l’URL o l’identificativo operativo.',
  'Definisci l’evento utile: invio form, prenotazione o vendita. Verifica con gli strumenti della piattaforma che un’azione di prova venga rilevata una sola volta e documenta l’esito.',
  'Controlla destinazione, contatti, disponibilità dell’offerta e requisiti di consenso applicabili. Prepara URL con una convenzione UTM e indica dove verranno letti i risultati.',
], ['Account, evento di conversione e risultato del test'], ['Conversione di prova controllata', 'Destinazione e misurazione pronte'], [['l-063', 'tracking'], ['l-054', 'landing']]);
const approval = () => step('approval', '05 · Revisione', 'Un ultimo controllo, insieme.', 'Ottenere una verifica esplicita prima della pubblicazione.', [
  'Raccogli contenuti, caption, destinazione, calendario e budget. Confrontali con brief, piano e brand del cliente.',
  'Registra chi ha approvato, quando e con quale riscontro. Se serve una revisione, annotala e correggi il materiale prima di richiedere una nuova approvazione.',
], ['Riepilogo sottoposto a verifica'], ['Copy, materiali e destinazioni controllati', 'Calendario e budget confermati'], [['l-007', 'core concepts']], { approval: true });
const publish = () => step('publish', '06 · Pubblicazione', 'Pianifica. Poi verifica online.', 'Registrare la pubblicazione effettiva sui canali concordati.', [
  'Imposta la data nel calendario e pianifica dalla piattaforma ufficiale solo dopo l’approvazione. Questa applicazione non invia contenuti e non attiva spese.',
  'Quando il contenuto o la campagna è realmente online, verifica visualizzazione, link, zona, spesa e contatti. Incolla l’URL pubblico o il riferimento della campagna come prova.',
], ['Data effettiva, canali e controlli dopo la pubblicazione'], ['Pubblicazione effettiva verificata sulla piattaforma'], [['l-048', 'framework'], ['l-008', 'implementation']]);
const report = () => step('report', '07 · Risultati', 'Capisci cosa tenere. E cosa cambiare.', 'Usare dati del periodo per decidere il lavoro successivo.', [
  'Registra una rilevazione nella sezione Risultati con date, spesa e KPI effettivi. Se un dato manca, recuperalo prima di trarre conclusioni.',
  'Confronta il risultato con l’obiettivo. Valuta qualità dei contatti, margini e tempi di risposta, oltre a impression e click.',
  'Scrivi una decisione concreta: mantenere, correggere o testare una nuova ipotesi. Duplica il brief per il prossimo ciclo, conservando lo storico precedente.',
], ['Risultati principali e decisione per il prossimo ciclo'], ['Periodo e origine dei dati verificati', 'Prossima azione documentata'], [['l-063', 'review']]);
export function playbook(service: ServiceId): StepDefinition[] {
  let specific: StepDefinition[];
  if (service === 'social' || service === 'meta') specific = [...socialSetup(), ...(service === 'meta' ? [tracking()] : []), strategy(service === 'meta'), creative()];
  else if (service === 'google') specific = [tracking(), step('keywords', '03 · Strategia', 'Trova le ricerche giuste.', 'Raggruppare parole chiave commerciali coerenti con servizio e zona.', [
    'Nel Keyword Planner dell’account verifica termini, località, lingua, volumi e intervalli storici di offerta. Annota fonte e data; non usare i numeri dei libri come stime attuali.',
    'Raggruppa le ricerche per intento e pagina di destinazione. Prepara esclusioni per le richieste fuori servizio o fuori zona.',
    'Nel planner inserisci CPC e conversione ipotizzati e confronta scenari. L’asta e la qualità influenzano la visibilità; nessun importo garantisce il primo posto.',
  ], ['Gruppi di keyword, intento e destinazione', 'Esclusioni, stime e data del Keyword Planner'], ['Zona e intenti controllati', 'Budget confermato senza garanzie di ranking'], [['l-049', 'keyword']]), creative()];
  else if (service === 'seo') specific = [step('seo-audit', '02 · Analisi', 'Controlla sito e presenza locale.', 'Definire interventi organici sulla base di problemi verificati.', [
    'Verifica proprietà e accessi di Search Console e Google Business Profile con il titolare. Controlla indirizzo, orari, categoria, sito e contatti.',
    'Controlla indicizzazione, titoli, contenuti utili, prestazioni e coerenza delle informazioni locali. Prioritizza un intervento misurabile e documenta il prima e dopo.',
    'SEO e Maps non acquistano posizioni: definisci obiettivi osservabili senza promettere il primo posto.',
  ], ['Audit, priorità e verifica degli accessi', 'Interventi, responsabile e misura iniziale'], ['Proprietà e informazioni locali verificate'], [['l-042', 'implementation'], ['l-044', 'core concepts']]), strategy(false), creative()];
  else if (service === 'email') specific = [step('email-setup', '02 · Accessi', 'Prepara lista e percorso.', 'Inviare comunicazioni pertinenti a destinatari utilizzabili per lo scopo.', [
    'Verifica account di invio, mittente, provenienza della lista e presupposti per il contatto. Non importare elenchi di provenienza incerta.',
    'Definisci segmento, messaggi e intervalli del follow-up. Controlla disiscrizione, contatti e invio di prova nei client più utilizzati.',
  ], ['Segmento, provenienza della lista e percorso', 'Esito dell’invio di prova e disiscrizione'], ['Lista e mittente verificati', 'Link e disiscrizione testati'], [['l-034', 'core concepts'], ['l-058', 'framework']]), strategy(false), creative()];
  else specific = [tracking(), strategy(true), creative(true)];
  return [...common(), ...specific, approval(), publish(), report()];
}
