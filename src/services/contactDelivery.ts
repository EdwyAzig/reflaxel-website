import { contactKind, contactKinds, contactFields } from '@/data/contactFields';
type ContactInput=Record<string,unknown>;
interface DeliveryOptions {production:boolean;apiUrl?:string;delivery?:string;fetcher:typeof fetch;saveLocal:(data:ContactInput)=>Promise<unknown>}
/** A successful public submission requires a successful remote response. */
export async function deliverContact(data:ContactInput,options:DeliveryOptions):Promise<{mode:'local'|'sent'}>{
 if(String(data.website??'').trim())return {mode:options.production?'sent':'local'};
 if(!String(data.name??'').trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email??'').trim())||data.privacy!==true)throw new Error('Nome, email e consenso sono richiesti.');
 if(options.apiUrl){
  const response=await options.fetcher(options.apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  if(!response.ok)throw new Error('Invio non riuscito. Scrivici a info.reflaxel@gmail.com.');
  return {mode:'sent'};
 }
 if(options.production){
  if(options.delivery!=='netlify')throw new Error('Invio non disponibile. Scrivici a info.reflaxel@gmail.com.');
  const encoded=new URLSearchParams({'form-name':contactKinds[contactKind(data)].form});
  for(const field of contactFields)if(data[field]!==undefined)encoded.set(field,String(data[field]));
  const response=await options.fetcher('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:encoded.toString()});
  if(!response.ok)throw new Error('Non siamo riusciti a inviare la richiesta. Scrivici a info.reflaxel@gmail.com.');
  return {mode:'sent'};
 }
 await options.saveLocal(data);
 return {mode:'local'};
}
