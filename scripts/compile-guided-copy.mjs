import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { loadSource } from './load-source.mjs';
const root=new URL('../src/marketing-workspace/',import.meta.url);
const source=JSON.parse(await fs.readFile(new URL('operations/catalog.json',root),'utf8'));
const a=JSON.parse(await fs.readFile(new URL('guided-copy-a.json',root),'utf8')),b=JSON.parse(await fs.readFile(new URL('guided-copy-b.json',root),'utf8'));
assert.ok(Object.keys(a).every(id=>!b[id]),'Duplicate rewritten action');
const copy={...a,...b};
assert.deepEqual(Object.keys(copy).sort(),source.operations.map(o=>o.id).sort(),'Every action must be available in both languages');
for(const o of source.operations)for(const language of ['it','en']){
 const s=copy[o.id]?.[language];assert.ok(s&&s.title&&s.goal,o.id+' missing '+language);
 assert.ok(s.when?.trim(),o.id+' must explain when to use it');
 assert.ok(s.details?.length>=o.levels.beginner.length&&s.details.every(v=>v.trim()),o.id+' needs every original step in everyday language');
 assert.ok(s.steps.length>=3&&s.steps.length<=5,o.id+' needs short practical steps');
 assert.deepEqual(s.fields.map(f=>f.key),o.inputs.map(f=>f.key),o.id+' field keys or order changed');
 assert.ok(s.fields.every(f=>f.label&&f.hint&&f.example),o.id+' needs examples');
 assert.equal(s.checks.length,o.checks.length,o.id+' missing checks');
 assert.deepEqual(s.strategies.map(s=>s.id),o.strategies.map(s=>s.id),o.id+' missing strategy');
 assert.ok(s.strategies.every(s=>s.name&&s.when&&s.steps.length>=2),o.id+' incomplete strategy');
}
const core=JSON.parse(await fs.readFile(new URL('guided-core.json',root),'utf8'));
const {playbook}=await loadSource('src/marketing-workspace/playbooks.ts');
for(const service of ['social','meta','google','seo','email','tiktok'])for(const step of playbook(service))for(const language of ['it','en']){
 const s=core[step.id]?.[language];assert.ok(s?.title&&s.goal&&s.steps.length>=3,step.id+' missing core action');
 assert.deepEqual(s.fields.map(f=>f.key),step.fields.map(f=>f.key));assert.equal(s.checks.length,step.checks.length);
 assert.ok(s.fields.every(f=>f.label&&f.hint&&f.example),step.id+' missing core example');
}
const json=JSON.stringify(copy,null,2)+'\n';
if(process.argv.includes('--check'))assert.equal(await fs.readFile(new URL('guided-copy.json',root),'utf8'),json,'Run npm run compile:guided');
else await fs.writeFile(new URL('guided-copy.json',root),json);
console.log(`PASS: ${source.operations.length} actions in simple Italian and English, all fields, examples, checks and ${source.operations.reduce((n,o)=>n+o.strategies.length,0)} choices preserved.`);
