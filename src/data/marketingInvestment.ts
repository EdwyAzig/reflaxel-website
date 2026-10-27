// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
export const marketingMinimumMonths = 3 as const;
export const investmentGoals = [
 {id:'clients',label:tr("Trovare nuovi clienti"),description:tr("Far arrivare nuove richieste alla mia attività.")},
 {id:'social',label:tr("Migliorare i miei social"),description:tr("Raccontare meglio quello che faccio.")},
 {id:'both',label:tr("Tutte e due le cose"),description:tr("Contenuti curati e pubblicità nella mia zona.")},
 {id:'advice',label:tr("Non lo so, consigliatemi voi"),description:tr("Vorrei capire da dove partire.")},
] as const;
export const investmentSectors = [
 {id:'home',label:tr("Artigiani e lavori per la casa"),idea:tr("Foto dei lavori, dettagli della posa e prima e dopo: mostriamo come lavori e rendiamo semplice chiederti un preventivo.")},
 {id:'food',label:tr("Ristorazione e locali"),idea:tr("Piatti, persone e atmosfera: raccontiamo il tuo locale e accompagniamo chi ti scopre verso una prenotazione o una visita.")},
 {id:'beauty',label:tr("Beauty e benessere"),idea:tr("Trattamenti, dettagli e piccoli rituali: diamo spazio alla tua cura e rendiamo facile chiedere informazioni o un appuntamento.")},
 {id:'retail',label:tr("Negozio e commercio"),idea:tr("Novità, prodotti e consigli: raccontiamo cosa rende speciale il tuo negozio e invitiamo le persone a venirti a trovare.")},
 {id:'services',label:tr("Servizi professionali"),idea:tr("Competenze, persone e risposte utili: facciamo capire come puoi aiutare chi ti cerca e come contattarti.")},
 {id:'other',label:tr("Un’altra attività"),idea:tr("Partiamo dalle persone che vuoi raggiungere e da quello che fai meglio. Troviamo insieme i contenuti da cui cominciare.")},
] as const;
export const investmentBudgets = [
 {id:'350',label:tr("Circa 350 € al mese"),description:tr("Un primo passo, con un investimento contenuto.")},
 {id:'600',label:tr("Circa 600 € al mese"),description:tr("Un piano per contenuti e nuove richieste.")},
 {id:'900',label:tr("Circa 900 € al mese"),description:tr("Più continuità e spazio per i test.")},
 {id:'custom',label:tr("Oltre 900 € al mese"),description:tr("Costruiamo una proposta su misura.")},
 {id:'unsure',label:tr("Non lo so ancora"),description:tr("Mostratemi una possibilità per iniziare.")},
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
 {id:'inizia',name:tr("Inizia"),management:200,media:150,contents:'4',description:tr("Un piccolo test locale, per fare il primo passo."),
 includes:[tr("4 contenuti al mese per Facebook e Instagram."),tr("Testi e grafiche semplici, da materiali già pronti."),tr("Una campagna pubblicitaria locale su Facebook e Instagram."),tr("Controllo essenziale e riepilogo mensile.")],
 scope:tr("Pacchetto pilota con ambito ridotto: una campagna e un giro di revisioni. Materiali pronti forniti da te.")},
 {id:'cresci',name:tr("Cresci"),management:300,media:300,contents:'4–6',description:tr("La tua presenza social, insieme a una campagna per farti trovare."),
 includes:[tr("4–6 contenuti al mese per Facebook e Instagram."),tr("Una campagna locale, con fino a due varianti di annuncio."),tr("Un percorso per raccogliere richieste di informazioni."),tr("Ottimizzazione periodica e report su richieste e costi.")],
 scope:tr("Il mix da 4 a 6 contenuti viene concordato prima di partire. Un giro di revisioni; foto e video forniti da te.")},
 {id:'espandi',name:tr("Espandi"),management:400,media:450,contents:'8',description:tr("Più contenuti e più spazio per capire cosa funziona."),
 includes:[tr("8 contenuti al mese per Facebook e Instagram."),tr("Fino a 2 video brevi con montaggio semplice, inclusi negli 8 contenuti."),tr("Una campagna Meta con test e ottimizzazione delle creatività."),tr("Monitoraggio delle richieste e report mensile dettagliato.")],
 scope:tr("Un giro di revisioni. Foto e video forniti da te; riprese e montaggi complessi si valutano a parte.")},
];
export function recommendMarketing(goal:InvestmentGoal,budget:InvestmentBudget):{kind:'bundle';bundle:MarketingBundleId}|{kind:'social'}|{kind:'custom'}{
 if(goal==='social')return {kind:'social'};
 if(budget==='custom')return {kind:'custom'};
 return {kind:'bundle',bundle:budget==='900'?'espandi':budget==='600'?'cresci':'inizia'};
}
export const bundleTotal=(bundle:MarketingBundle)=>bundle.management+bundle.media;
