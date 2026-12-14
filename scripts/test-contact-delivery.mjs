import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
const transpile=source=>ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const asUrl=js=>'data:text/javascript;base64,'+Buffer.from(js).toString('base64');
const fields=asUrl(transpile(await fs.readFile(new URL('../src/data/contactFields.ts',import.meta.url),'utf8')));
const source=(await fs.readFile(new URL('../src/services/contactDelivery.ts',import.meta.url),'utf8')).replace("@/data/contactFields",fields);
const {deliverContact}=await import(asUrl(transpile(source)));
const sample={name:'Test',email:'test@example.invalid',privacy:true,service:'marketing',marketingSummary:'Presenza 6 mesi · 180 €/mese',website:''};
let local=0,requests=[];
const settings={production:false,saveLocal:async()=>{local++;},fetcher:async(url,init)=>{requests.push({url,init});return new Response('',{status:200});}};
assert.deepEqual(await deliverContact(sample,settings),{mode:'local'});assert.equal(local,1);assert.equal(requests.length,0);
assert.deepEqual(await deliverContact(sample,{...settings,production:true,delivery:'netlify'}),{mode:'sent'});
assert.equal(local,1,'Public visitors must not initialize the local CRM.');
let body=new URLSearchParams(requests[0].init.body);assert.equal(body.get('form-name'),'reflaxel-marketing');assert.equal(body.get('marketingSummary'),sample.marketingSummary);assert.equal(body.get('privacy'),'true');
for (const [service, source, formName] of [
 ['sites', undefined, 'reflaxel-siti-web'],
 ['software', 'rebites-trial', 'reflaxel-rebites'],
 ['factory', undefined, 'reflaxel-fabbriche'],
 ['growth', undefined, 'reflaxel-growth-hub'],
 ['software', undefined, 'reflaxel-software'],
 ['custom', undefined, 'reflaxel-projects'],
]) {
  const request = {...sample, service, source, vatNumber: 'IT01234567897', legalName: 'Azienda di prova', registeredOffice: 'Via di prova'};
  await deliverContact(request,{...settings,production:true,delivery:'netlify'});
  const data = new URLSearchParams(requests.at(-1).init.body);
  assert.equal(data.get('form-name'),formName);
  for (const key of ['vatNumber','legalName','registeredOffice']) assert.equal(data.get(key),request[key]);
}
await assert.rejects(deliverContact(sample,{...settings,production:true}),/Invio non disponibile/);
await assert.rejects(deliverContact(sample,{...settings,production:true,delivery:'netlify',fetcher:async()=>new Response('',{status:404})}),/inviare/);
await deliverContact(sample,{...settings,production:true,apiUrl:'/custom-contact'});assert.equal(requests.at(-1).url,'/custom-contact');assert.equal(JSON.parse(requests.at(-1).init.body).email,sample.email);
const before=requests.length;await deliverContact({...sample,website:'spam'},{...settings,production:true,delivery:'netlify'});assert.equal(requests.length,before);
await assert.rejects(deliverContact({...sample,privacy:false},settings),/consenso/);
console.log('PASS: local capture, Netlify encoding and selected offer, optional API, honeypot and consent, no fake success on delivery failure; no external requests sent.');
