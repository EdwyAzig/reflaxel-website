import { Lightbulb, Globe2, Megaphone, PanelsTopLeft, Workflow, CircleCheck } from 'lucide-react';

export const services = [
  { id: 'ideas', number: '01', label: 'Idee & strategia', short: 'Idee', href: '/idee-realta', icon: Lightbulb, description: 'Mettiamo a fuoco la tua intuizione e disegniamo il percorso per realizzarla.', result: 'Una direzione chiara. Un progetto concreto.', color: 'peach' },
  { id: 'sites', number: '02', label: 'Siti web', short: 'Siti web', href: '/siti-web', icon: Globe2, description: 'Il tuo spazio digitale, progettato per raccontarti e trasformare visite in contatti.', result: 'Il posto giusto in cui farti trovare.', color: 'lavender' },
  { id: 'marketing', number: '03', label: 'Marketing', short: 'Marketing', href: '/marketing', icon: Megaphone, description: 'Colleghiamo contenuti, canali e campagne agli obiettivi della tua attività.', result: 'Un motivo per scoprirti. E per sceglierti.', color: 'lime' },
  { id: 'software', number: '04', label: 'Software & gestione', short: 'Software', href: '/software', icon: PanelsTopLeft, description: 'Contatti, ordini e magazzino: le informazioni al posto giusto, in un unico flusso.', result: 'Meno passaggi. Più controllo sul lavoro.', color: 'lilac' },
] as const;

export const journey = [
  { title: 'L’idea', icon: Lightbulb, text: 'Partiamo da quello che vuoi costruire, dalle persone a cui ti rivolgi e dal problema da risolvere.', output: 'Obiettivi e priorità', href: '/idee-realta', link: 'Diamo forma all’idea' },
  { title: 'Il sito', icon: Globe2, text: 'Diamo al progetto una casa: identità, contenuti e un sito che accompagna le persone al contatto.', output: 'Una presenza riconoscibile', href: '/siti-web', link: 'Esplora i siti web' },
  { title: 'Il marketing', icon: Megaphone, text: 'Facciamo incontrare la tua offerta con il suo pubblico, scegliendo messaggi e canali coerenti.', output: 'Un percorso verso il contatto', href: '/marketing', link: 'Esplora il marketing' },
  { title: 'La gestione', icon: PanelsTopLeft, text: 'Organizziamo richieste, clienti e ordini nel gestionale, così il contatto diventa lavoro da seguire.', output: 'Informazioni connesse', href: '/software', link: 'Scopri il software' },
  { title: 'L’operatività', icon: Workflow, text: 'Dall’ordine ai materiali, fino alla logistica: ogni fase ha informazioni e responsabilità chiare.', output: 'Un flusso di lavoro ordinato', href: '/software#operazioni', link: 'Guarda le operazioni' },
  { title: 'Il risultato', icon: CircleCheck, text: 'Arriviamo alla consegna e facciamo il punto su ciò che funziona e sui prossimi miglioramenti.', output: 'Lavoro completato. Si riparte da qui.', href: '/#contatti', link: 'Costruiamo il tuo percorso' },
] as const;
