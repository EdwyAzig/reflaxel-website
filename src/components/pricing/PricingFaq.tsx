// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const ITEMS = [
  {
    q: tr("Il prezzo è per azienda, sede o utente?"),
    a: tr("Dipende dal setup. La quotazione finale specifica se il canone è per azienda, per sede o in base al numero utenti (e quanti utenti sono inclusi)."),
  },
  {
    q: tr("Quanti utenti sono inclusi?"),
    a: tr("Lo definiamo in modo esplicito in offerta. In ogni caso è sempre possibile aggiungere utenti aggiuntivi con una tariffazione chiara."),
  },
  {
    q: tr("L’IVA è esclusa?"),
    a: tr("Salvo diversa indicazione, i prezzi si intendono IVA esclusa."),
  },
  {
    q: tr("Hosting, aggiornamenti e backup sono inclusi?"),
    a: tr("Lo specifichiamo in offerta. Tipicamente includiamo hosting e aggiornamenti; per i backup indichiamo frequenza e modalità."),
  },
  {
    q: tr("Quanto dura il contratto? È possibile disdire?"),
    a: tr("Durata, rinnovo e disdetta vengono chiariti prima dell’attivazione e riportati in modo trasparente nella proposta commerciale."),
  },
  {
    q: tr("Quanto supporto e quanta formazione sono inclusi?"),
    a: tr("Dipende dal piano: per ogni attivazione definiamo supporto, canali e ore di formazione incluse, oltre a eventuali pacchetti extra."),
  },
  {
    q: tr("L’importazione dati ha limiti?"),
    a: tr("Dipende dalla qualità dei dati di partenza e dal formato. Indichiamo cosa è incluso e cosa richiede una migrazione su misura."),
  },
  {
    q: tr("Esistono costi AI o a consumo?"),
    a: tr("Se un modulo AI usa servizi esterni con costi a consumo, lo comunichiamo in modo esplicito prima di attivarlo."),
  },
  {
    q: tr("Cosa comprende precisamente l’attivazione?"),
    a: tr("In genere: setup iniziale, configurazione, import concordato, avvio guidato e check di stabilizzazione. La checklist esatta viene definita prima dell’acquisto."),
  },
];

export function PricingFaq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="card-light rounded-xl p-6 sm:p-8">
      <h3 className="text-lg font-bold text-slate-900 mb-4">{tr("Domande frequenti sui prezzi")}</h3>
      <div className="divide-y divide-slate-200">
        {ITEMS.map((it, idx) => {
          const isOpen = open === idx;
          return (
            <button
              key={it.q}
              type="button"
              className="w-full text-left py-4"
              onClick={() => setOpen(isOpen ? null : idx)}
              aria-expanded={isOpen}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="font-semibold text-slate-900">{it.q}</span>
                <ChevronDown
                  size={18}
                  className={`text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </div>
              {isOpen && <p className="mt-3 text-sm text-slate-600 leading-relaxed">{it.a}</p>}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-500 mt-4">
         {tr("Le condizioni definitive (unità di prezzo, utenti inclusi, IVA, durata, inclusioni) vengono sempre riportate in proposta prima dell’attivazione.")} </p>
    </div>
  );
}

