import { translate as tr } from '@/i18n/core';

export type FactoryStep={name:string;done:boolean;minutes:number;customName?:boolean};
export type FactoryDraft={product:string;quantity:number;due:string};
export function factoryDepartmentName(index:number,count:number){
 if(count===1)return tr('Produzione');
 if(index===count-1)return tr('Logistica');
 if(index===count-2)return tr('Controllo qualità');
 return [tr('Preparazione'),tr('Lavorazione'),tr('Assemblaggio'),tr('Finitura')][index]??tr('Reparto')+' '+(index+1);
}
export function factorySteps(count:number,previous:FactoryStep[]=[]):FactoryStep[]{return Array.from({length:count},(_,i)=>({name:previous[i]?.customName?previous[i].name:factoryDepartmentName(i,count),customName:previous[i]?.customName,done:false,minutes:0}));}
/** Two illustrative production lanes converge at quality, then logistics. */
export function factoryPrerequisites(index:number,count:number,pattern:'serial'|'parallel'){
 if(pattern==='serial')return index===0?[]:[index-1];
 if(count<=2)return index===0?[]:[index-1];
 if(index===count-1)return [count-2];
 if(index===count-2)return Array.from({length:count-2},(_,i)=>i);
 return index<2?[]:[index-2];
}
export function factoryStepReady(steps:FactoryStep[],index:number,pattern:'serial'|'parallel',level:number,quality:boolean[],issueOpen:boolean){
 if(!steps[index]||steps[index].done)return false;
 if(level===1)return true;
 const qualityIndex=Math.max(0,steps.length-2);
 return !issueOpen&&factoryPrerequisites(index,steps.length,pattern).every(i=>steps[i].done)&&(index!==qualityIndex||quality.every(Boolean));
}
export function factoryRework(steps:FactoryStep[],qualityIndex:number){
 const target=Math.max(0,qualityIndex-1);
 return {target,steps:steps.map((step,i)=>i>=target?{...step,done:false}:step)};
}
export function factoryDraftFromText(text:string):FactoryDraft{
 const product=text.match(/(?:prodotto|product|produs)\s*:\s*([^\n;]+)/i)?.[1]?.trim()??'';
 const quantity=Number(text.match(/(?:quantità|quantita|quantity|cantitate)\s*:\s*(\d+)/i)?.[1]??0);
 const due=text.match(/(?:consegna|delivery|livrare)\s*:\s*(\d{4}-\d{2}-\d{2})/i)?.[1]??'';
 return {product,quantity,due};
}
export function factoryDraftValid(draft:FactoryDraft){const timestamp=Date.parse(draft.due+'T12:00:00Z');return !!draft.product.trim()&&Number.isSafeInteger(draft.quantity)&&draft.quantity>0&&draft.quantity<=1000000&&/^\d{4}-\d{2}-\d{2}$/.test(draft.due)&&Number.isFinite(timestamp)&&new Date(timestamp).toISOString().slice(0,10)===draft.due;}
