import catalog from './field-options.json';
import overrides from './field-options-core.json';
import type { FieldAnswer, FieldInputDefinition, Profile, StepDefinition, Task } from './types';
export const OTHER_CHOICE='__other__';
const entries=catalog as Record<string,Record<string,FieldInputDefinition>>;
const core=overrides as Record<string,Record<string,FieldInputDefinition>>;
export function fieldInput(s:StepDefinition,key:string,task?:Task):FieldInputDefinition|undefined {
 const id=s.operationId||s.id;
 return task?.inputDefinitions?.[key]||core[id]?.[key]||entries[id]?.[key]||core[s.id]?.[key];
}
export function inputSnapshot(s:StepDefinition,task?:Task){return Object.fromEntries(s.fields.flatMap(f=>{const input=fieldInput(s,f.key,task);return input?[[f.key,structuredClone(input)]]:[];}));}
export function emptyAnswer():FieldAnswer{return {selected:[],other:'',values:{}};}
export function withClientValues(input:FieldInputDefinition,answer:FieldAnswer,profile:Profile):FieldAnswer{
 const values={...answer.values};for(const detail of input.details||[])if(detail.profileKey&&values[detail.key]===undefined)values[detail.key]=profile[detail.profileKey];return {...answer,values};
}
export function visibleDetails(input:FieldInputDefinition,answer:FieldAnswer){return (input.details||[]).filter(f=>!f.showFor||f.showFor.some(id=>answer.selected.includes(id)));}
const realValue=(value:string,type:string)=>{if(!value.trim())return false;if(type==='number')return Number.isFinite(Number(value.replace(',','.')));if(type==='url'){try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname;}catch{return false;}}return true;};
export function answerReady(input:FieldInputDefinition,answer:FieldAnswer){
 const choices=input.mode==='single'||input.mode==='multiple';
 if(choices){if(!answer.selected.length||input.mode==='single'&&answer.selected.length!==1)return false;
  if(answer.selected.some(id=>id===OTHER_CHOICE?!input.other:!input.options?.some(o=>o.id===id)))return false;
  if(answer.selected.some(id=>input.pending?.includes(id)))return false;
  if(answer.selected.includes(OTHER_CHOICE)&&!answer.other.trim())return false;
 }else if(!realValue(answer.values.value||'',input.mode))return false;
 if(input.capture?.required&&!realValue(answer.values.capture||'',input.capture.type))return false;
 return visibleDetails(input,answer).every(f=>!f.required||realValue(answer.values[f.key]||'',f.type));
}
export function answerSummary(input:FieldInputDefinition,answer:FieldAnswer,language:'it'|'en'='it'){
 const pieces=(input.options||[]).filter(o=>answer.selected.includes(o.id)).map(o=>o.label[language]);
 if(answer.selected.includes(OTHER_CHOICE)&&answer.other.trim())pieces.push(answer.other.trim());
 if(!['single','multiple'].includes(input.mode)&&answer.values.value?.trim())pieces.push(answer.values.value.trim());
 for(const detail of visibleDetails(input,answer))if(answer.values[detail.key]?.trim())pieces.push(detail.label[language]+': '+answer.values[detail.key].trim());
 if(input.capture&&answer.values.capture?.trim())pieces.push(input.capture.label[language]+': '+answer.values.capture.trim());
 return pieces.join('\n');
}
export function storedAnswerReady(task:Task,key:string){const answer=task.answers?.[key],input=task.inputDefinitions?.[key];return answer&&input?answerReady(input,answer):!!task.responses[key]?.trim();}
export function socialProfileLinks(answers:Task['answers']){
 const first=answers?.field1,second=answers?.field2,selected=first?.selected[0];if(!selected||selected==='unknown')return null;
 const facebook=second?.selected.includes('create-facebook')?second.values.createdFacebook||'':['facebook','both'].includes(selected)?first?.values.facebook||'':'';
 const instagram=second?.selected.includes('create-instagram')?second.values.createdInstagram||'':['instagram','both'].includes(selected)?first?.values.instagram||'':'';
 return {facebook,instagram};
}
export function validInputDefinition(input:unknown):input is FieldInputDefinition {
 if(!input||typeof input!=='object')return false;const s=input as FieldInputDefinition;
 const label=(v:unknown)=>!!v&&typeof v==='object'&&['it','en'].every(l=>typeof (v as Record<string,unknown>)[l]==='string'&&((v as Record<string,string>)[l].length||0)>0&&(v as Record<string,string>)[l].length<=2000);
 if(!['single','multiple','short','url','number'].includes(s.mode)||(s.other!==undefined&&typeof s.other!=='boolean'))return false;
 if(['single','multiple'].includes(s.mode)&&(!Array.isArray(s.options)||!s.options.length||s.options.length>20||s.options.some(o=>!o||typeof o.id!=='string'||!o.id||o.id===OTHER_CHOICE||o.id.length>100||!label(o.label))||new Set(s.options.map(o=>o.id)).size!==s.options.length))return false;
 if(s.capture&&(!label(s.capture.label)||!['short','url','number'].includes(s.capture.type)||typeof s.capture.required!=='boolean'))return false;
 if(s.pending&&(!Array.isArray(s.pending)||s.pending.some(id=>!s.options?.some(o=>o.id===id))))return false;
 if(s.details&&(!Array.isArray(s.details)||s.details.length>10||s.details.some(f=>!f||typeof f.key!=='string'||!f.key||f.key.length>100||!label(f.label)||!['short','url','number'].includes(f.type)||(f.required!==undefined&&typeof f.required!=='boolean')||(f.profileKey!==undefined&&!['facebook','instagram'].includes(f.profileKey))||(f.showFor!==undefined&&(!Array.isArray(f.showFor)||f.showFor.some(id=>!s.options?.some(o=>o.id===id)))))||new Set(s.details.map(f=>f.key)).size!==s.details.length))return false;
 return true;
}
export function validAnswer(answer:unknown,input:FieldInputDefinition):answer is FieldAnswer{
 if(!answer||typeof answer!=='object')return false;const a=answer as FieldAnswer;
 return Array.isArray(a.selected)&&a.selected.length<=20&&new Set(a.selected).size===a.selected.length&&a.selected.every(id=>typeof id==='string'&&(id===OTHER_CHOICE?input.other:input.options?.some(o=>o.id===id)))&&(input.mode!=='single'||a.selected.length<=1)&&typeof a.other==='string'&&a.other.length<=30000&&!!a.values&&typeof a.values==='object'&&!Array.isArray(a.values)&&Object.keys(a.values).length<=20&&Object.values(a.values).every(v=>typeof v==='string'&&v.length<=30000);
}
