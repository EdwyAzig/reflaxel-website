import { createContext, useContext, useState, type ReactNode } from 'react';
import { getLocale, translate } from '@/i18n/core';
import english from './ui.en.json';
import extra from './ui-extra.en.json';
const everyday:Record<string,string>={'Brief & raccolta':'Informazioni da raccogliere','Ricerca & pubblico':'Conosci le persone','Posizionamento & offerta':'Perché scegliere il cliente','Account & accessi':'Account e accessi','Strategia & investimenti':'Scegli come lavorare e quanto spendere','Contenuti & produzione':'Crea testi, immagini e video','Lancio & distribuzione':'Prepara la pubblicazione','Misura & miglioramento':'Guarda i risultati e migliora','Contatti & vendite':'Segui richieste e vendite','Sviluppo dello studio':'Fai crescere lo studio','Fondamenta':'Prima di iniziare','Preparazione al lancio':'Prepara la pubblicazione','Risultati & miglioramento':'Guarda i risultati e migliora','Prova o riferimento verificabile':'Dove possiamo controllare il tuo lavoro?','Link o nota con data e riscontro. Mai password.':'Incolla un link, oppure scrivi cosa hai controllato e quando. Non inserire password.','Posizionamento':'Perché le persone dovrebbero scegliere il cliente','Audit':'Cosa va bene e cosa va sistemato','Diagnosi operativa':'Cosa serve fare','Riprendi il brief':'Completa le informazioni iniziali','Brief':'Informazioni iniziali'};
export type WorkLanguage = 'it' | 'en';
const Language = createContext({ language: 'it' as WorkLanguage, setLanguage: (_: WorkLanguage) => {} });
export function WorkLanguageProvider({ children }: { children: ReactNode }) {
  const [language, set] = useState<WorkLanguage>(() => { try { const saved = localStorage.getItem('reflaxel-marketing-language'); if (saved === 'it' || saved === 'en') return saved; } catch {} return getLocale() === 'en' ? 'en' : 'it'; });
  const setLanguage = (next: WorkLanguage) => { set(next); try { localStorage.setItem('reflaxel-marketing-language',next); } catch {} };
  return <Language.Provider value={{ language, setLanguage }}>{children}</Language.Provider>;
}
export function useWorkLanguage() { const context = useContext(Language); return { ...context, pick: (it: string, en: string) => context.language === 'en' ? en : it, t: (it: string) => context.language === 'en' ? (english as Record<string,string>)[it] ?? (extra as Record<string,string>)[it] ?? translate(it,'en') : everyday[it] ?? it }; }
export function WorkLanguageSwitch() { const { language, setLanguage } = useWorkLanguage(); return <div className="mw-language-switch" role="group" aria-label="Language / Lingua">{(['it','en'] as const).map(l => <button type="button" key={l} aria-pressed={language === l} onClick={() => setLanguage(l)}>{l === 'it' ? '🇮🇹 IT' : '🇬🇧 EN'}</button>)}</div>; }
