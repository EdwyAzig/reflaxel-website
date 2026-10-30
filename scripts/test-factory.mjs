import assert from 'node:assert/strict';
import {loadSource} from './load-source.mjs';
const pricing=await loadSource('src/data/factoryPricing.ts');
const simulation=await loadSource('src/data/factorySimulation.ts');
const {factoryQuote:quote,parseFactorySelection:parse,factoryContactPath:path,factorySelectionSummary:summary,initialFactorySelection:initial,factoryActivationLabel:activationLabel}=pricing;
for(const [departments,monthly] of [[1,250],[2,350],[3,450],[4,550],[5,650],[6,750],[8,950],[10,1150],[12,1350]]){
 const selection={...initial(),departments,standard:4,fixed:2},result=quote(selection);
 assert.equal(result.monthly,monthly);assert.equal(result.coreMonthly,monthly);assert.equal(result.annual,monthly*12);assert.equal(result.hardware,1574);
 assert.equal(quote({...selection,standard:60,fixed:60}).monthly,result.monthly,'Tablets never raise monthly software');
 assert.deepEqual(parse(new URL(path(selection),'https://example.invalid').searchParams),selection);
 assert.equal(result.activation?.min,departments===4?1250:undefined);
}
assert.deepEqual(quote(initial()).initial,{min:2246,max:2246});
assert.ok(!activationLabel(initial()).includes('–'),'A fixed setup must not appear as a price range');
const pilot={...initial(),entry:'pilot',departments:2,standard:0,fixed:0};
assert.deepEqual(quote(initial()).paymentSchedule,{signing:625,acceptance:625});
assert.equal(quote(initial()).paymentSchedule.signing+quote(initial()).paymentSchedule.acceptance,1250);
assert.deepEqual(quote(pilot).pilotUpgrade,{credit:290,signing:335,acceptance:625,total:960});
assert.equal(quote(pilot).pilotUpgrade.credit+quote(pilot).pilotUpgrade.signing+quote(pilot).pilotUpgrade.acceptance,1250);
assert.equal(quote(pilot).monthly,350);assert.equal(quote(pilot).activation.min,290);assert.equal(quote(pilot).trial,990);
assert.equal(quote({...pilot,standard:2}).trial,1488,'Pilot must include selected hardware exactly once');
assert.equal(quote({...pilot,addons:['portal']}).trial,1148,'Pilot includes two recurring add-on payments');
assert.equal(quote({...initial(),addons:['portal']}).addonsMonthly,79);
assert.equal(quote({...initial(),addons:['portal']}).monthly,629);assert.equal(quote({...initial(),addons:['portal']}).from,true);
assert.equal(quote({...pilot,erp:true}).trial,990);assert.equal(quote({...pilot,erp:true}).integrations,true);
assert.deepEqual(parse(new URL(path({...pilot,addons:['portal'],erp:true}),'https://example.invalid').searchParams),{...pilot,addons:['portal'],erp:true});
const large=quote({...initial(),departments:13,addons:['portal']});assert.equal(large.monthly,null);assert.equal(large.annual,null);assert.equal(large.activation,null);
const valid=new URL(path(initial()),'https://example.invalid').searchParams;
for(const [key,value] of [['factoryPlan','other'],['factoryDepartments','0'],['factoryDepartments','25'],['factoryDepartments','1.5'],['factoryStandard','-1'],['factoryFixed','61'],['factoryEntry','other'],['factoryEntry','pilot'],['factoryAddons','portal,portal'],['factoryAddons','ai'],['factoryAddons','analytics'],['factoryAddons','maintenance'],['factoryAddons','priority'],['factoryPLC','1'],['factoryAddons','unrecognised'],['factoryERP','yes'],['service','software']]){const params=new URLSearchParams(valid);params.set(key,value);assert.equal(parse(params),undefined);}
for(const legacy of ['connect','flow']){const params=new URLSearchParams(valid);params.set('factoryPlan',legacy);params.delete('factoryEntry');params.delete('factoryAddons');assert.equal(parse(params).plan,'factory');}
const tampered=new URLSearchParams(valid);tampered.set('monthly','1');assert.equal(quote(parse(tampered)).monthly,550,'Caller prices are ignored');

const {factorySteps:steps,factoryStepReady:ready,factoryRework:rework,factoryDraftFromText:read,factoryDraftValid:validDraft}=simulation;
let state=steps(4);const checks=[true,true,true];
assert.ok(ready(state,0,'parallel',2,checks,false));assert.ok(ready(state,1,'parallel',2,checks,false));
assert.equal(ready(state,1,'serial',2,checks,false),false);assert.equal(ready(state,2,'parallel',2,checks,false),false);
state=state.map((item,i)=>i<2?{...item,done:true}:item);
assert.equal(ready(state,2,'parallel',2,[true,false,true],false),false);assert.equal(ready(state,2,'parallel',2,checks,true),false);
assert.ok(ready(state,2,'parallel',2,checks,false));state[2]={...state[2],done:true};assert.ok(ready(state,3,'parallel',2,checks,false));
const rejected=rework(state,2);assert.equal(rejected.target,1);assert.ok(rejected.steps[0].done);assert.ok(rejected.steps.slice(1).every(item=>!item.done));assert.equal(ready(rejected.steps,2,'parallel',2,checks,false),false);assert.ok(state[1].done,'Rework must not mutate prior history');
assert.ok(ready(steps(4),3,'serial',1,[false,false,false],true),'Connect has no automatic workflow gates');
for(const departments of [1,2,4,10,12]){let flow=steps(departments);for(let turn=0;turn<departments;turn++){const next=flow.findIndex((_,i)=>ready(flow,i,'parallel',2,checks,false));assert.ok(next>=0,'Every valid configuration must finish');flow=flow.map((item,i)=>i===next?{...item,done:true}:item);}assert.ok(flow.every(item=>item.done));}
for(const text of ['Prodotto: A; Quantità: 12; Consegna: 2026-11-06','Product: A\nQuantity: 12\nDelivery: 2026-11-06','Produs: A; Cantitate: 12; Livrare: 2026-11-06'])assert.deepEqual(read(text),{product:'A',quantity:12,due:'2026-11-06'});
assert.ok(validDraft(read('Product: A; Quantity: 12; Delivery: 2026-11-06')));
for(const due of ['', '2026-99-99','2026-02-31'])assert.equal(validDraft({product:'A',quantity:12,due}),false);
assert.equal(validDraft({product:'',quantity:12,due:'2026-11-06'}),false);assert.equal(validDraft({product:'A',quantity:0,due:'2026-11-06'}),false);
const {deliverContact}=await loadSource('src/services/contactDelivery.ts');
const message='Test configuration\n\n'+summary({...initial(),entry:'pilot',departments:2,standard:0,fixed:0,addons:['portal'],erp:true});
let request;
await deliverContact({name:'Test',email:'test@example.invalid',privacy:true,service:'factory',message},{production:true,delivery:'netlify',saveLocal:async()=>assert.fail('Public contact must not enter local CRM'),fetcher:async(_,init)=>{request=init;return new Response('',{status:200});}});
assert.equal(new URLSearchParams(request.body).get('message'),message);
console.log('PASS: all supplied prices, per-department billing, activation boundaries, custom quotes, validated contact selections, parallel workflows, quality/issue gates, rework, draft parsing and contact delivery.');
