export const marketingMinimumMonths = 3 as const;
export const investmentGoals = [
 {id:'clients',label:'Trovare nuovi clienti',description:'Far arrivare nuove richieste alla mia attività.'},
 {id:'social',label:'Migliorare i miei social',description:'Raccontare meglio quello che faccio.'},
 {id:'both',label:'Tutte e due le cose',description:'Contenuti curati e pubblicità nella mia zona.'},
 {id:'advice',label:'Non lo so, consigliatemi voi',description:'Vorrei capire da dove partire.'},
] as const;
export const investmentSectors = [
 {id:'home',label:'Artigiani e lavori per la casa',idea:'Foto dei lavori, dettagli della posa e prima e dopo: mostriamo come lavori e rendiamo semplice chiederti un preventivo.'},
 {id:'food',label:'Ristorazione e locali',idea:'Piatti, persone e atmosfera: raccontiamo il tuo locale e accompagniamo chi ti scopre verso una prenotazione o una visita.'},
 {id:'beauty',label:'Beauty e benessere',idea:'Trattamenti, dettagli e piccoli rituali: diamo spazio alla tua cura e rendiamo facile chiedere informazioni o un appuntamento.'},
 {id:'retail',label:'Negozio e commercio',idea:'Novità, prodotti e consigli: raccontiamo cosa rende speciale il tuo negozio e invitiamo le persone a venirti a trovare.'},
 {id:'services',label:'Servizi professionali',idea:'Competenze, persone e risposte utili: facciamo capire come puoi aiutare chi ti cerca e come contattarti.'},
 {id:'other',label:'Un’altra attività',idea:'Partiamo dalle persone che vuoi raggiungere e da quello che fai meglio. Troviamo insieme i contenuti da cui cominciare.'},
] as const;
export const investmentBudgets = [
 {id:'350',label:'Circa 350 € al mese',description:'Un primo passo, con un investimento contenuto.'},
 {id:'600',label:'Circa 600 € al mese',description:'Un piano per contenuti e nuove richieste.'},
 {id:'900',label:'Circa 900 € al mese',description:'Più continuità e spazio per i test.'},
 {id:'custom',label:'Oltre 900 € al mese',description:'Costruiamo una proposta su misura.'},
 {id:'unsure',label:'Non lo so ancora',description:'Mostratemi una possibilità per iniziare.'},
] as const;
export type InvestmentGoal = typeof investmentGoals[number]['id'];
export type InvestmentSector = typeof investmentSectors[number]['id'];
export type InvestmentBudget = typeof investmentBudgets[number]['id'];
export type MarketingBundleId = 'inizia' | 'cresci' | 'espandi';
export interface MarketingBundle {
 id:MarketingBundleId; name:string; management:number; media:number; contents:string; description:string;
 includes:readonly string[]; scope:string;
}
export const marketingBundles:readonly MarketingBundle[]=[
 {id:'inizia',name:'Inizia',management:200,media:150,contents:'4',description:'Un piccolo test locale, per fare il primo passo.',
 includes:['4 contenuti al mese per Facebook e Instagram.','Testi e grafiche semplici, da materiali già pronti.','Una campagna pubblicitaria locale su Facebook e Instagram.','Controllo essenziale e riepilogo mensile.'],
 scope:'Pacchetto pilota con ambito ridotto: una campagna e un giro di revisioni. Materiali pronti forniti da te.'},
 {id:'cresci',name:'Cresci',management:300,media:300,contents:'4–6',description:'La tua presenza social, insieme a una campagna per farti trovare.',
 includes:['4–6 contenuti al mese per Facebook e Instagram.','Una campagna locale, con fino a due varianti di annuncio.','Un percorso per raccogliere richieste di informazioni.','Ottimizzazione periodica e report su richieste e costi.'],
 scope:'Il mix da 4 a 6 contenuti viene concordato prima di partire. Un giro di revisioni; foto e video forniti da te.'},
 {id:'espandi',name:'Espandi',management:400,media:450,contents:'8',description:'Più contenuti e più spazio per capire cosa funziona.',
 includes:['8 contenuti al mese per Facebook e Instagram.','Fino a 2 video brevi con montaggio semplice, inclusi negli 8 contenuti.','Una campagna Meta con test e ottimizzazione delle creatività.','Monitoraggio delle richieste e report mensile dettagliato.'],
 scope:'Un giro di revisioni. Foto e video forniti da te; riprese e montaggi complessi si valutano a parte.'},
];
export function recommendMarketing(goal:InvestmentGoal,budget:InvestmentBudget):{kind:'bundle';bundle:MarketingBundleId}|{kind:'social'}|{kind:'custom'}{
 if(goal==='social')return {kind:'social'};
 if(budget==='custom')return {kind:'custom'};
 return {kind:'bundle',bundle:budget==='900'?'espandi':budget==='600'?'cresci':'inizia'};
}
export const bundleTotal=(bundle:MarketingBundle)=>bundle.management+bundle.media;
