import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {loadSource} from './load-source.mjs';
const root=new URL('../src/marketing-workspace/',import.meta.url);
const read=async p=>JSON.parse(await fs.readFile(new URL(p,root),'utf8'));
const {operations}=await read('operations/catalog.json'),a=await read('field-options-a.json'),b=await read('field-options-b.json'),core=await read('field-options-core.json');
assert.ok(Object.keys(a).every(id=>!b[id]),'Duplicate field menu');
const all={...a,...b};assert.deepEqual(Object.keys(all).sort(),operations.map(o=>o.id).sort(),'Every action needs a field classification');
const f=await loadSource('src/marketing-workspace/fieldInputs.ts');
let choices=0,facts=0,options=0;
for(const o of operations){assert.deepEqual(Object.keys(all[o.id]).sort(),o.inputs.map(v=>v.key).sort(),o.id+' missing field');for(const field of o.inputs){const input=all[o.id][field.key];assert.ok(f.validInputDefinition(input),o.id+'/'+field.key+' invalid input');
 if(['single','multiple'].includes(input.mode)){choices++;options+=input.options.length;assert.ok(input.options.length>=3&&input.options.length<=6);}
 else facts++;
 if(field.type==='url'||field.type==='number')assert.equal(input.mode,field.type,o.id+' lost a real value');
}}
const base=await read('guided-core.json');for(const[id,v]of Object.entries(base)){assert.deepEqual(Object.keys(core[id]).sort(),v.it.fields.map(v=>v.key).sort());}
for(const fields of Object.values(core))for(const input of Object.values(fields))assert.ok(f.validInputDefinition(input));
const json=JSON.stringify(all,null,2)+'\n';if(process.argv.includes('--check'))assert.equal(await fs.readFile(new URL('field-options.json',root),'utf8'),json,'Run npm run compile:field-options');else await fs.writeFile(new URL('field-options.json',root),json);
console.log(`PASS: ${operations.length} actions, ${choices} choice fields, ${facts} client-specific fields, ${options} bilingual options; all original field keys preserved.`);
