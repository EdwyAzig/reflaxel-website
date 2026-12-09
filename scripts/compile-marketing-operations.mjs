import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const root = new URL('../src/marketing-workspace/', import.meta.url);
const index = JSON.parse(await fs.readFile(new URL('knowledge-index.json', root), 'utf8'));
const batches = await Promise.all(['strategy', 'content', 'paid'].map(async name => JSON.parse(await fs.readFile(new URL(`operations/${name}.json`, root), 'utf8'))));
let operations = batches.flatMap(b => b.operations);
const coverage = batches.flatMap(b => b.coverage), aliases = new Map();
const consolidations = [];
for (const file of ['paid-consolidation.json', 'content-consolidation.json']) {
  let group; try { group = JSON.parse(await fs.readFile(new URL('operations/' + file, root), 'utf8')); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
  for (const merge of group.overrides) {
    assert.equal(merge.operation.id, merge.canonicalId);
    const combined = new Set([merge.canonicalId, ...merge.mergedIds]);
    const originals = operations.filter(o => combined.has(o.id)); assert.equal(originals.length, combined.size, 'Missing operation in consolidation ' + merge.canonicalId);
    for (const original of originals) for (const ref of original.sourceRefs) assert.ok(merge.operation.sourceRefs.some(r => r.lessonId === ref.lessonId && r.sectionId === ref.sectionId), merge.canonicalId + ' lost source provenance');
    operations = operations.filter(o => !combined.has(o.id)); operations.push(merge.operation);
    for (const id of combined) aliases.set(id, merge.canonicalId);
    consolidations.push({ canonicalId: merge.canonicalId, mergedIds: merge.mergedIds, rationale: merge.rationale });
  }
}
for (const c of coverage) for (const s of c.sections) s.operationIds = [...new Set(s.operationIds.map(id => aliases.get(id) ?? id))];
const ids = new Set(operations.map(o => o.id)); assert.equal(ids.size, operations.length, 'Duplicate operation IDs');
assert.equal(new Set(coverage.map(c => c.lessonId)).size, index.length, 'Every original lesson needs analysis coverage');
for (const o of operations) {
  assert.ok(o.id && o.title && o.summary && o.when, o.id + ' needs context');
  assert.ok(['client','agency'].includes(o.scope), o.id + ' scope');
  assert.ok(o.services.length && o.services.every(s => ['social','meta','google','seo','tiktok','email'].includes(s)), o.id + ' services');
  for (const l of ['beginner', 'intermediate', 'advanced']) assert.ok(Array.isArray(o.levels[l]) && o.levels[l].length >= 2 && o.levels[l].every(s => typeof s === 'string' && s.length > 15), o.id + ' guide ' + l);
  assert.notDeepEqual(o.levels.beginner, o.levels.advanced, o.id + ' needs genuinely different guidance');
  assert.ok(o.inputs.length && o.inputs.every(f => f.key && f.label && f.help && ['text','textarea','number','url'].includes(f.type) && typeof f.required === 'boolean'), o.id + ' inputs');
  assert.equal(new Set(o.inputs.map(f => f.key)).size, o.inputs.length, o.id + ' duplicate fields');
  assert.ok(o.checks.length && o.sourceRefs.length, o.id + ' evidence and provenance');
  for (const r of o.sourceRefs) assert.ok(index.find(l => l.id === r.lessonId)?.sections.some(s => s.id === r.sectionId), o.id + ' invalid source ' + JSON.stringify(r));
  for (const s of o.strategies) assert.ok(s.id && s.name && s.when && s.steps.length >= 2, o.id + ' incomplete strategy');
  assert.equal(new Set(o.strategies.map(s => s.id)).size,o.strategies.length,o.id+' duplicate strategy IDs');
  for (const link of o.links) assert.match(link.url, /^https:\/\//, o.id + ' unsafe link');
}
let sections = 0;
for (const l of index) {
  const c = coverage.find(c => c.lessonId === l.id); assert.ok(c, l.id + ' missing');
  assert.equal(new Set(c.sections.map(s => s.sectionId)).size, c.sections.length, l.id + ' duplicate covered section');
  assert.deepEqual(c.sections.map(s => s.sectionId).sort(), l.sections.map(s => s.id).sort(), l.id + ' incomplete analysis coverage');
  for (const s of c.sections) {
    assert.ok(['operational','supporting','example','reference','out_of_scope'].includes(s.disposition) && s.note, l.id + '/' + s.sectionId);
    assert.ok(s.operationIds.every(id => ids.has(id)), l.id + ' unknown action');
    if (s.disposition === 'operational') assert.ok(s.operationIds.length, l.id + ' unlinked operational section');
  }
  sections += c.sections.length;
}
const output = { analysisVersion: '2026-10-31.2', sourceVersions: index.map(l => ({ lessonId: l.id, sha256: l.version })), stats: { lessons: index.length, sections, operations: operations.length }, consolidations, operations };
await fs.writeFile(new URL('operations/catalog.json', root), JSON.stringify(output, null, 2) + '\n');
await fs.writeFile(new URL('operations/coverage.json', root), JSON.stringify(coverage, null, 2) + '\n');
console.log(`PASS: ${index.length} lessons, ${sections} sections, ${operations.length} operations, ${operations.reduce((n,o)=>n+o.strategies.length,0)} strategic choices. Complete provenance and coverage.`);
console.log('Recommended operations by service:', Object.fromEntries(['social','meta','google','seo','tiktok','email'].map(s => [s, operations.filter(o=>o.recommendedFor?.includes(s)).length])));
