// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { createStore, get, update } from 'idb-keyval';
import { emptyWorkspace, now, uid } from './engine';
import { validateWorkspace } from './validation';
import { projects } from '@/data/projects';
import type { Workspace, Lead } from './types';
const db=createStore('reflaxel-management-v1','workspace');
const KEY='workspace';
const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('reflaxel-management'):undefined;
const notify=()=>{window.dispatchEvent(new Event('reflaxel-management-changed'));channel?.postMessage('changed');};
channel?.addEventListener('message',()=>window.dispatchEvent(new Event('reflaxel-management-changed')));
function initial(){const d=emptyWorkspace();d.clients=projects.map(p=>({id:uid(),name:p.name,email:'',phone:'',website:p.url,notes:tr("Anagrafica dal portfolio. Contatti e accordi da completare; nessun prezzo storico importato."),createdAt:now(),origin:'portfolio'}));return d;}
export async function loadWorkspace(){let result:Workspace;await update<Workspace>(KEY,current=>{result=current===undefined?initial():validateWorkspace(current);return result;},db);return result!;}
export async function changeWorkspace(mutate:(data:Workspace)=>void){let result:Workspace;await update<Workspace>(KEY,current=>{const d=current===undefined?initial():validateWorkspace(current);mutate(d);d.revision++;d.updatedAt=now();result=validateWorkspace(d);return result;},db);notify();return result!;}
export async function importWorkspace(input:unknown){const restored=validateWorkspace(input);await update<Workspace>(KEY,current=>({...restored,revision:(current?.revision??0)+1,updatedAt:now()}),db);notify();return loadWorkspace();}
export function watchWorkspace(callback:()=>void){window.addEventListener('reflaxel-management-changed',callback);return()=>window.removeEventListener('reflaxel-management-changed',callback);}
export function downloadJson(data:unknown,name:string){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
export async function saveWebsiteContact(input:Record<string,unknown>){
 const str=(key:string,limit=20000)=>String(input[key]??'').trim().slice(0,limit);
 if(str('website'))return;
 const email=str('email',320).toLowerCase(),name=str('name',200);
 if(!email||!name||!input.privacy)throw new Error(tr("Nome, email e consenso sono richiesti."));
 const software=str('service')==='software'?[str('package')&&str('package')!=='undecided'?tr("Piano software richiesto: ")+str('package',100):'',str('operators')?tr("Operatori previsti: ")+str('operators',100):''].filter(Boolean).join(' · '):'';
 const business={vatNumber:str('vatNumber',40),legalName:str('legalName',200),registeredOffice:str('registeredOffice',300)};
 const payload={name,company:str('company',200),email,phone:str('phone',100),service:str('service',100),program:str('program',100),message:str('message'),summary:[str('websiteSummary'),str('marketingSummary'),software].filter(Boolean).join('\n'),business:Object.values(business).some(Boolean)?business:undefined};
 const raw=new TextEncoder().encode(JSON.stringify(payload)+new Date().toISOString().slice(0,10));
 const hash=await crypto.subtle.digest('SHA-256',raw);
 const fingerprint=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
 await changeWorkspace(d=>{if(d.leads.some(l=>l.fingerprint===fingerprint))return;const lead:Lead={...payload,id:uid(),fingerprint,createdAt:now(),status:'new'};d.leads.push(lead);});
}
export async function readMaterial(file:File){
 if(!['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type)||file.size>8*1024*1024)throw new Error(tr("Scegli PNG, JPG, WebP o PDF fino a 8 MB."));
 return await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error(tr("File non leggibile.")));reader.readAsDataURL(file);});
}
