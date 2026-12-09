import { useState } from 'react';
import { Check, Facebook, Instagram, CircleHelp, CircleOff, Layers3, Plus } from 'lucide-react';
import { useWorkLanguage } from './language';
import { OTHER_CHOICE, emptyAnswer, visibleDetails, withClientValues } from './fieldInputs';
import { Field } from './ui';
import type { FieldAnswer, FieldInputDefinition, Profile } from './types';
export function TaskFieldInput(p:{label:string;input?:FieldInputDefinition;answer?:FieldAnswer;value:string;profile:Profile;onAnswer:(answer:FieldAnswer)=>void;onText:(value:string)=>void;fieldKey:string;originalType?:string}){
 const {language,pick}=useWorkLanguage(),[showNote,setShowNote]=useState(false);
 const input=p.input,choices=input?.mode==='single'||input?.mode==='multiple';
 const answer=input?withClientValues(input,p.answer||emptyAnswer(),p.profile):emptyAnswer();
 const value=p.answer?.values.value??p.value;
 const changeValue=(key:string,value:string)=>p.onAnswer({...answer,values:{...answer.values,[key]:value}});
 const select=(id:string)=>{if(!input)return;const selected=input.mode==='single'?[id]:answer.selected.includes(id)?answer.selected.filter(v=>v!==id):[...answer.selected,id];p.onAnswer({...answer,selected});};
 const fact=(key:string,label:string,type:string,required=false)=><Field key={key} label={label}><input aria-label={label} type={type==='short'?'text':type} value={answer.values[key]||''} onChange={e=>changeValue(key,e.target.value)} required={required} pattern={type==='url'?'https?://.+':undefined} placeholder={type==='url'?'https://…':undefined} step={type==='number'?'any':undefined} maxLength={30000}/></Field>;
 const Icon=(id:string)=>id==='facebook'?Facebook:id==='instagram'?Instagram:id==='none'?CircleOff:id==='unknown'?CircleHelp:Layers3;
 return <div className="mw-task-input">
 {choices&&input?<><p className="mw-choice-hint">{input.mode==='multiple'?pick('Puoi scegliere più voci.','You can choose more than one.'):pick('Scegli la voce che corrisponde al cliente.','Choose what matches this client.')}</p>
 {p.value&&!p.answer&&<details className="mw-saved-answer"><summary>{pick('Hai già una risposta salvata','You already have a saved answer')}</summary><p>{p.value}</p><small>{pick('Puoi tenerla oppure aggiornarla con le scelte qui sotto.','Keep it, or update it using the choices below.')}</small></details>}
 <div className={'mw-input-options '+(input.mode==='single'?'is-single':'is-multiple')} role={input.mode==='single'?'radiogroup':'group'} aria-label={p.label}>
 {(input.options||[]).map(option=>{const selected=answer.selected.includes(option.id),Mark=Icon(option.id);return <label key={option.id} className={selected?'is-selected':''}><input type={input.mode==='single'?'radio':'checkbox'} name={'answer-'+p.fieldKey} value={option.id} checked={selected} onChange={()=>select(option.id)}/><span className="mw-input-option-icon"><Mark size={20}/></span><strong>{option.label[language]}</strong><span className="mw-input-option-check">{selected&&<Check size={15}/>}</span></label>;})}
 {input.other&&<label className={answer.selected.includes(OTHER_CHOICE)?'is-selected is-other':'is-other'}><input type={input.mode==='single'?'radio':'checkbox'} name={'answer-'+p.fieldKey} value={OTHER_CHOICE} checked={answer.selected.includes(OTHER_CHOICE)} onChange={()=>select(OTHER_CHOICE)}/><span className="mw-input-option-icon"><Plus size={20}/></span><strong>{pick('Altro','Something else')}</strong><span className="mw-input-option-check">{answer.selected.includes(OTHER_CHOICE)&&<Check size={15}/>}</span></label>}
 </div>{answer.selected.includes(OTHER_CHOICE)&&<Field label={pick('Quale altra voce vuoi aggiungere?','What else would you like to add?')}><input value={answer.other} onChange={e=>p.onAnswer({...answer,other:e.target.value})} required maxLength={30000}/></Field>}
 {answer.selected.some(id=>input.pending?.includes(id))&&<p className="mw-alert mw-neutral">{pick('Controlla quali profili ha il cliente, poi scegli la voce giusta. Puoi anche salvare e riprendere dopo.','Check which profiles the client has, then choose the matching option. You can also save and come back later.')}</p>}
 {visibleDetails(input,answer).map(detail=>fact(detail.key,detail.label[language],detail.type,detail.required))}
 </>:<input className="mw-task-fact" aria-label={p.label} type={input?.mode==='url'||p.originalType==='url'?'url':input?.mode==='number'||p.originalType==='number'?'number':'text'} value={value} onChange={e=>input?changeValue('value',e.target.value):p.onText(e.target.value)} placeholder={input?.mode==='url'?'https://…':pick('Inserisci questo dato del cliente','Enter this client detail')} maxLength={30000} step={input?.mode==='number'?'any':undefined}/ >}
 {input?.capture&&(!choices||answer.selected.length>0)&&<div className="mw-input-capture">{input.capture.required?fact('capture',input.capture.label[language],input.capture.type,true):<><button className="mw-text-button" type="button" aria-expanded={showNote} onClick={()=>setShowNote(v=>!v)}><Plus size={13}/>{pick('Aggiungi un dettaglio (facoltativo)','Add a detail (optional)')}</button>{(showNote||answer.values.capture)&&fact('capture',input.capture.label[language],input.capture.type)}</>}</div>}
 </div>;
}
