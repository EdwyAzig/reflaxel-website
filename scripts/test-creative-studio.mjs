import assert from 'node:assert/strict';
import ts from 'typescript';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

// Transpile the actual engine, without a browser, server, test framework or extra dependencies.
const root = path.resolve(import.meta.dirname, '..');
const directory = path.join(root, 'artifacts', 'studio-check');
await mkdir(directory, { recursive: true });
for (const name of ['types', 'engine', 'storage']) {
  const source = await readFile(path.join(root, 'src', 'studio', name + '.ts'), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText
    .replaceAll("'./types'", "'./types.mjs'").replaceAll("'./engine'", "'./engine.mjs'");
  await writeFile(path.join(directory, name + '.mjs'), compiled);
}
const engine = await import(pathToFileURL(path.join(directory, 'engine.mjs')));
const storage = await import(pathToFileURL(path.join(directory, 'storage.mjs')));
const { formats } = await import(pathToFileURL(path.join(directory, 'types.mjs')));
const data = storage.seedData(), brand = data.brands[0];
assert.deepEqual(storage.validateBackup(JSON.parse(JSON.stringify(data))), data);
let count = 0;
for (const style of engine.styles) for (const layout of engine.layouts) for (const card of engine.cards) for (const format of Object.keys(formats)) {
  const p = engine.createProject(brand, style.id, layout.id, format, data.assets[0], card.id);
  assert.equal(p.brandId, brand.id);
  assert.equal(new Set(p.layers.map(l => l.id)).size, p.layers.length);
  assert(p.layers.some(l => l.role === 'image' && l.src === data.assets[0].src));
  assert.equal(engine.guardian(p).filter(i => i.fix === 'type').length, 0, `Template text clips: ${style.id}/${layout.id}/${format}`);
  storage.validateBackup({ ...data, projects: [p] }); count++;
}
const project = engine.createProject(brand, 'minimal', 'framed', 'portrait', data.assets[0]);
const title = project.layers.find(l => l.role === 'title');
title.fill = project.background; title.x = -100; title.text = 'Un titolo molto lungo '.repeat(30);
let issues = engine.guardian(project);
assert(issues.some(i => i.fix === 'contrast'));
assert(issues.some(i => i.fix === 'bounds'));
assert(issues.some(i => i.fix === 'type'));
let repaired = project;
for (const kind of ['bounds', 'type', 'contrast']) {
  const issue = engine.guardian(repaired).find(i => i.fix === kind);
  assert(issue, 'Expected issue: ' + kind);
  repaired = engine.fixIssue(repaired, issue);
}
assert(!engine.guardian(repaired).some(i => ['bounds', 'contrast'].includes(i.fix)));
assert(engine.contrast('#000000', '#ffffff') > 20);
assert.equal(engine.readableInk('#ffffff'), '#24262b');
assert.equal(engine.colourMatches('#123abc').length, 4);
for (const c of engine.colourMatches('#123abc')) assert.match(c.color, /^#[\da-f]{6}$/);
assert(engine.wrapText('Supercalifragilistichespiralidoso', 50, 20).every(s => s.length <= 4));
const product = { ...data.assets[1], id: 'test-product', kind: 'product', name: 'Prodotto A', description: 'Descrizione verificata', price: '€ 24,90' };
const template = { ...engine.createProject(brand, 'royal', 'floating', 'square', data.assets[0]), template: true };
template.layers.find(l => l.role === 'title').x = 123;
const generated = storage.productProjects({ ...data, projects: [template] }, template.id, [product]);
assert.equal(generated.length, 1);
assert.equal(generated[0].layers.find(l => l.role === 'title').x, 123, 'Batch must retain custom placement');
assert.equal(generated[0].layers.find(l => l.role === 'title').text, product.name);
assert.equal(generated[0].layers.find(l => l.role === 'image').src, product.src);
assert.equal(generated[0].layers.find(l => l.role === 'price').text, product.price, 'Batch adds a missing price layer');
for (const mutate of [d => d.version = 999, d => d.assets[0].src = 'https://untrusted.example/image.png', d => d.brands[0].accent = 'red', d => d.activeBrandId = 'missing', d => d.projects[0].layers[0].x = 'NaN', d => d.projects[0].layers.push({ ...d.projects[0].layers[0] })]) {
  const malformed = JSON.parse(JSON.stringify({ ...data, projects: [template] })); mutate(malformed);
  assert.throws(() => storage.validateBackup(malformed), /Backup non valido/);
}
console.log(`Creative Studio: ${count} scene combinations checked; Guardian fixes, batch fidelity and backup validation passed.`);
