// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Lightbulb, Globe2, Megaphone, PanelsTopLeft, Workflow, CircleCheck } from 'lucide-react';

export const services = [
  { id: 'ideas', number: '01', label: tr("Idee & strategia"), short: tr("Idee"), href: '/idee-realta', icon: Lightbulb, description: tr("Mettiamo a fuoco la tua intuizione e disegniamo il percorso per realizzarla."), result: tr("Una direzione chiara. Un progetto concreto."), color: 'peach' },
  { id: 'sites', number: '02', label: tr("Siti web"), short: tr("Siti web"), href: '/siti-web', icon: Globe2, description: tr("Il tuo spazio digitale, progettato per raccontarti e trasformare visite in contatti."), result: tr("Il posto giusto in cui farti trovare."), color: 'lavender' },
  { id: 'marketing', number: '03', label: 'Marketing', short: 'Marketing', href: '/marketing', icon: Megaphone, description: tr("Colleghiamo contenuti, canali e campagne agli obiettivi della tua attività."), result: tr("Un motivo per scoprirti. E per sceglierti."), color: 'lime' },
  { id: 'software', number: '04', label: tr("Software & gestione"), short: 'Software', href: '/software', icon: PanelsTopLeft, description: tr("Contatti, ordini e magazzino: le informazioni al posto giusto, in un unico flusso."), result: tr("Meno passaggi. Più controllo sul lavoro."), color: 'lilac' },
] as const;

export const journey = [
  { title: tr("L’idea"), icon: Lightbulb, text: tr("Partiamo da quello che vuoi costruire, dalle persone a cui ti rivolgi e dal problema da risolvere."), output: tr("Obiettivi e priorità"), href: '/idee-realta', link: tr("Diamo forma all’idea") },
  { title: tr("Il sito"), icon: Globe2, text: tr("Diamo al progetto una casa: identità, contenuti e un sito che accompagna le persone al contatto."), output: tr("Una presenza riconoscibile"), href: '/siti-web', link: tr("Esplora i siti web") },
  { title: tr("Il marketing"), icon: Megaphone, text: tr("Facciamo incontrare la tua offerta con il suo pubblico, scegliendo messaggi e canali coerenti."), output: tr("Un percorso verso il contatto"), href: '/marketing', link: tr("Esplora il marketing") },
  { title: tr("La gestione"), icon: PanelsTopLeft, text: tr("Organizziamo richieste, clienti e ordini nel gestionale, così il contatto diventa lavoro da seguire."), output: tr("Informazioni connesse"), href: '/software', link: tr("Scopri il software") },
  { title: tr("L’operatività"), icon: Workflow, text: tr("Dall’ordine ai materiali, fino alla logistica: ogni fase ha informazioni e responsabilità chiare."), output: tr("Un flusso di lavoro ordinato"), href: '/software#operazioni', link: tr("Guarda le operazioni") },
  { title: tr("Il risultato"), icon: CircleCheck, text: tr("Arriviamo alla consegna e facciamo il punto su ciò che funziona e sui prossimi miglioramenti."), output: tr("Lavoro completato. Si riparte da qui."), href: '/#contatti', link: tr("Costruiamo il tuo percorso") },
] as const;
