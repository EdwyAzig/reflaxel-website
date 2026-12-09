import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { loadSource } from './load-source.mjs';
const e = await loadSource('src/marketing-workspace/engine.ts');
const { validateMarketing } = await loadSource('src/marketing-workspace/storage.ts');
const index = JSON.parse(await fs.readFile(new URL('../src/marketing-workspace/knowledge-index.json',import.meta.url),'utf8'));
const catalog = JSON.parse(await fs.readFile(new URL('../src/marketing-workspace/operations/catalog.json',import.meta.url),'utf8'));
assert.equal(index.length, 67); assert.ok(catalog.operations.length >= 100, 'The knowledge must be operationalized, not merely indexed');
for (const l of index) {
  const raw = await fs.readFile(new URL('../ReFlaxel Marketing/Marketing Knowledge/' + l.file, import.meta.url));
  assert.equal(createHash('sha256').update(raw).digest('hex'),l.version, l.id + ': original changed or index stale');
}
const input = service => ({ clientId: 'client-a', service, planId: service, name: 'QA ' + service, objective: 'Richieste qualificate verificate', owner: 'Operatore QA', level: 'beginner', start: '2026-10-31', end: '2026-11-30', mediaCents: 30000, feeCents: 20000 });
assert.equal(e.nextCampaignNumber([]),301);
assert.equal(e.nextCampaignNumber([{number:305},{},{number:301}]),306);
assert.throws(()=>e.nextCampaignNumber([{number:Number.MAX_SAFE_INTEGER}]),/Numero/);
const profile = { ...e.emptyProfile('client-a'), brandId: 'brand-qa' };
const fill = task => ({ responses: Object.fromEntries(task.definition.fields.map(f => [f.key, f.type === 'number' ? '10' : f.type === 'url' ? 'https://example.invalid/' : 'Risultato verificato sul caso QA.'])), checks: [...task.definition.checks], evidence: 'Verbale QA del 31/10/2026, nessuna operazione esterna.', operator: 'Operatore QA', selectedStrategy: task.definition.strategies?.[0]?.id || '' });
for (const service of ['social','meta','google','seo','tiktok','email']) {
  const d = e.emptyData(); d.profiles.push(profile); const c = e.createCampaign(input(service)); d.campaigns.push(c);
  assert.ok(c.tasks.some(t=>t.definition.operationId), service + ' must use analyzed operations');
  assert.throws(()=>e.completeTask(d,c,'brief',profile), /Completa/);
  let iterations=0;
  while (e.activeTasks(c,profile).some(t=>t.status!=='done')) {
    assert.ok(iterations++ < 150, 'No workflow deadlock');
    const available = e.activeTasks(c,profile).filter(t=>t.status!=='done'&&!e.blockedReason(c,t.definition.id,profile));
    assert.ok(available.length, service+' blocked forever');
    const task=available[0];
    if (task.status==='review') e.reviewTask(d,c,profile,'Revisore QA','Riscontro approvato nel verbale QA.',true);
    else {
      e.saveTask(d,c,task.definition.id,fill(task));
      if (task.definition.id==='report') e.addMetric(d,{campaignId:c.id,from:'2026-10-31',to:'2026-11-30',spendCents:30000,impressions:10000,clicks:200,leads:8,customers:2,revenueCents:100000,decision:'Report QA: dati dimostrativi per il test del motore.'});
      e.completeTask(d,c,task.definition.id,profile);
    }
  }
  assert.equal(e.campaignStatus(c,profile),'Completata'); validateMarketing(d);
  const access=c.tasks.find(t=>t.definition.id==='social-create');
  if(access){const independent=c.tasks.find(t=>t.definition.dependencies?.length===1&&t.definition.dependencies[0]==='brief'&&t.definition.id!==access.definition.id&&t.definition.operationId);if(independent){e.invalidateFrom(c,independent.definition.id);assert.equal(access.status,'done','Independent branch must stay verified');assert.notEqual(e.getTask(c,'approval').status,'done','Approval must be invalidated');}}
  const fresh=e.createCampaign(input(service));c.tasks[0].definition.instructions[0]='Modified execution';assert.notEqual(fresh.tasks[0].definition.instructions[0],'Modified execution');
}
const d=e.emptyData();d.profiles.push(profile);const c=e.createCampaign(input('meta'));d.campaigns.push(c);e.saveTask(d,c,'brief',fill(e.getTask(c,'brief')));e.completeTask(d,c,'brief',profile);
assert.ok(e.activeTasks(c,profile).filter(t=>t.status!=='done'&&!e.blockedReason(c,t.definition.id,profile)).length>1,'Work must support parallel tasks');
const m={campaignId:c.id,from:'2026-10-01',to:'2026-10-10',spendCents:30000,impressions:1000,clicks:200,leads:8,customers:2,revenueCents:90000,decision:'Fonte verificata e prossima azione documentata.'};e.addMetric(d,m);assert.throws(()=>e.addMetric(d,{...m,from:'2026-10-09',to:'2026-10-20'}),/periodo/);assert.equal(e.metricTotals(d.metrics).roas,3);assert.equal(e.metricTotals([]).roas,null);
assert.deepEqual(e.calculateScenario(30000,150,4,20000),{clicks:200,leads:8,cplCents:3750,totalCplCents:6250});assert.equal(e.calculateScenario(30000,0,4),null);assert.equal(e.calculateScenario(0,150,4).cplCents,null);
const bad=structuredClone(d);bad.campaigns[0].tasks[0].definition.links=[{label:'Unsafe',url:'javascript:alert(1)'}];assert.throws(()=>validateMarketing(bad),/non valido/);
const numbered=structuredClone(d);numbered.campaigns[0].number=301;numbered.campaigns[0].objectivePreset='requests';numbered.campaigns[0].contractMonths=3;validateMarketing(numbered);
const duplicate=e.createCampaign({...input('social'),number:301});numbered.campaigns.push(duplicate);assert.throws(()=>validateMarketing(numbered),/non valido/);
numbered.campaigns.pop();numbered.campaigns[0].objectivePreset='unknown';assert.throws(()=>validateMarketing(numbered),/non valido/);
numbered.campaigns[0].objectivePreset='requests';numbered.campaigns[0].contractMonths=5;assert.throws(()=>validateMarketing(numbered),/non valido/);
assert.equal(e.applicable({definition:{condition:'missingSocial'}},{...profile,facebook:'https://facebook.com/example',instagram:'https://instagram.com/example'}),false);
console.log('PASS: analyzed source integrity, six complete workflows, parallel dependencies, conditional tasks, frozen templates, approval invalidation, period accounting, planner and unsafe import rejection.');
