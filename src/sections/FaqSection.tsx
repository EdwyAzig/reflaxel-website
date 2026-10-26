import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Compass, Layers3, Database, Boxes, Plus, MessageCircle } from 'lucide-react';
import { faqItems } from '@/data/faq';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const groups=[
 {id:'start',label:'Prima di iniziare',icon:Compass,items:['availability','demo','install']},
 {id:'work',label:'Il lavoro quotidiano',icon:Boxes,items:['mobile','users','qr']},
 {id:'data',label:'Dati e collegamenti',icon:Database,items:['import','invoicing']},
 {id:'plans',label:'Piani e funzioni AI',icon:Layers3,items:['ai-required','enterprise']},
] as const;
export function FaqSection({motionEnabled=true}:{motionEnabled?:boolean}){
 const reduced=useReducedMotion();const animate=motionEnabled&&!reduced;
 const [group,setGroup]=useState<string>('start');
 const [open,setOpen]=useState<string|null>('availability');
 const category=groups.find(item=>item.id===group)??groups[0];
 const items=faqItems.filter(item=>(category.items as readonly string[]).includes(item.id));
 return <section className="sx-faq" id="faq" aria-labelledby="software-faq-title"><div className="rf-wrap sx-faq-layout">
  <div className="sx-faq-intro"><p className="rf-eyebrow">04 / LE RISPOSTE, CON CALMA.</p><h2 id="software-faq-title">Prima di scegliere,<br/><em>facciamo chiarezza.</em></h2><p>Da dove iniziare, come lavorare, cosa è già disponibile. Trova la risposta che ti serve.</p>
   <div className="sx-faq-categories" role="group" aria-label="Argomenti delle domande frequenti">{groups.map(item=><button key={item.id} type="button" aria-pressed={group===item.id} onClick={()=>{setGroup(item.id);setOpen(item.items[0]);}}><item.icon size={19} strokeWidth={1.4}/><span>{item.label}</span><small>{item.items.length}</small></button>)}</div>
   <Link className="sx-faq-help" to="/?service=software#contatti"><MessageCircle size={19}/><span>Hai un caso diverso?<strong>Parliamone insieme <ArrowUpRight size={14}/></strong></span></Link>
  </div>
  <div className="sx-faq-answers"><div className="sx-faq-section-label"><span>{category.label}</span><span>{items.length} risposte</span></div>
   {items.map((item,i)=>{const expanded=open===item.id;return <article className={'sx-faq-item '+(expanded?'is-open':'')} key={item.id}><h3><button id={'software-faq-question-'+item.id} type="button" aria-expanded={expanded} aria-controls={'software-faq-answer-'+item.id} onClick={()=>setOpen(expanded?null:item.id)}><span className="sx-faq-number">0{i+1}</span><span>{item.question}</span><span className="sx-faq-toggle"><Plus size={18}/></span></button></h3>
    <motion.div id={'software-faq-answer-'+item.id} role="region" aria-labelledby={'software-faq-question-'+item.id} aria-hidden={!expanded} initial={false} animate={{height:expanded?'auto':0,opacity:expanded?1:0}} transition={{duration:animate?.26:0,ease:'easeInOut'}} className="sx-faq-answer"><p>{item.answer}</p>{item.id==='demo'&&<Link to="/demo">Entra nella demo<ArrowUpRight size={15}/></Link>}</motion.div>
   </article>;})}
   <div className="sx-faq-bottom"><span>Prima capire. Poi decidere.</span><Link to="/demo">Provalo con dati di esempio <ArrowUpRight size={15}/></Link></div>
  </div>
 </div></section>;
}
