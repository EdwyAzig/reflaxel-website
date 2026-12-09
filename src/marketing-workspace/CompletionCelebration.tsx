import { useWorkLanguage } from './language';
import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Send } from 'lucide-react';
import type { CompletionMoment } from './FocusTask';
export function CompletionCelebration({ result, done, total, nextTitle, proceed }: { result: CompletionMoment; done: number; total: number; nextTitle?: string; proceed: () => void }) {
 const {t:uiText}=useWorkLanguage();

  const reduced = useReducedMotion(), button = useRef<HTMLButtonElement>(null);
  useEffect(() => { button.current?.focus(); }, []);
  return <motion.div className="mw-celebration" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" aria-live="polite"><div className="mw-celebration-particles" aria-hidden="true">{!reduced && Array.from({length:16},(_,i)=><motion.i key={i} style={{background:['#d4edac','#c8b4e4','#ebc69e','#97c1a9'][i%4]}} initial={{x:0,y:0,opacity:0,rotate:0}} animate={{x:Math.cos(i*Math.PI/8)*(100+i%3*45),y:Math.sin(i*Math.PI/8)*(95+i%4*30),opacity:[0,1,1,0],rotate:i*43}} transition={{duration:1.3,delay:i%4*.045,ease:"easeOut"}}/>)}</div><motion.div className="mw-celebration-mark" initial={{scale:reduced?1:.4,rotate:reduced?0:-18}} animate={{scale:1,rotate:0}} transition={{type:'spring',stiffness:190,damping:13}}>{result.review?<Send size={38}/>:<Check size={43}/>}</motion.div><span className="mw-eyebrow">{result.review?uiText("IL LAVORO È PRONTO PER ESSERE RIVISTO."):uiText("UN ALTRO PEZZO, AL SUO POSTO.")}</span><h2>{result.review?uiText("Passaggio consegnato."):uiText("Questo l’hai fatto tu.")}</h2><p>{result.title}</p><div className="mw-celebration-progress"><motion.span initial={{width:0}} animate={{width:`${done/Math.max(1,total)*100}%`}} transition={{duration:reduced?0:.85,delay:.15}}/></div><strong>{done} {uiText("di")} {total} {uiText("attività completate")}</strong>{nextTitle&&<small>{uiText("Il prossimo passo:")}{nextTitle}</small>}<motion.button ref={button} className="mw-button mw-primary" onClick={proceed} whileHover={reduced?{}:{y:-3}} whileTap={reduced?{}:{scale:.97}}>{nextTitle?uiText("Andiamo avanti"):uiText("Torna al percorso")}<ArrowRight size={18}/></motion.button></motion.div>;
}
