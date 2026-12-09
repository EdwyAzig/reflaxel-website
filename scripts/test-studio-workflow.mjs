import assert from 'node:assert/strict';
import { loadSource } from './load-source.mjs';
const [engine, storage, workflow, pixels, fx, cloud] = await Promise.all(['engine', 'storage', 'workflow', 'imageProcessing', 'fx', 'cloud'].map(name => loadSource(`src/studio/${name}.ts`)));
const d = storage.seedData(), brand = d.brands[0], asset = { ...d.assets[0], scope: 'company', rights: 'owned' };
assert.equal(workflow.brandFingerprint(brand), workflow.brandFingerprint({ ...brand, email: 'qa@example.invalid', contact: 'Persona QA', copyBlocks: [] }), 'Administrative changes must not invalidate brand approval');
assert.notEqual(workflow.brandFingerprint(brand), workflow.brandFingerprint({ ...brand, accent: '#123abc' }));
let p = engine.createProject(brand, 'minimal', 'framed', 'portrait', asset); p.caption = 'Caption concordata.';
assert(workflow.deliveryChecks(p, [asset], brand).some(s => s.includes('riscontro')));
p = workflow.recordReview(p, 'Revisore QA', 'Verificato sul prodotto reale.', 'approved');
assert.equal(workflow.currentReview(p).decision, 'approved');
assert.equal(workflow.creativeFingerprint(p).length, 32);
assert.deepEqual(workflow.deliveryChecks(p, [asset], brand), []);
for (const patch of [{ caption: 'Caption cambiata' }, { layers: p.layers.map(l => l.role === 'title' ? { ...l, x: l.x + 8 } : l) }]) {
  const edited = workflow.reviseProject(p, { ...p, ...patch }); assert.equal(edited.status, 'draft'); assert.equal(workflow.currentReview(edited), undefined); assert.equal(edited.reviews.length, 1);
}
assert.equal(workflow.reviseProject(p, { ...p, scheduledFor: '2026-11-01T09:00' }).status, 'ready');
assert(Date.parse(workflow.reviseProject(p, p).updatedAt) > Date.parse(p.updatedAt), 'Each edit gets a distinct revision timestamp');
assert(workflow.deliveryChecks(p, [{ ...asset, rights: 'illustrative' }], brand).some(s => s.includes('Diritti')));
assert(workflow.deliveryChecks(p, [{ ...asset, rights: 'licensed', license: '' }], brand).some(s => s.includes('Diritti')));
assert.deepEqual(workflow.deliveryChecks(p, [{ ...asset, rights: 'licensed', license: 'Autorizzazione QA' }], brand), []);
const otherBrand = { ...brand, id: engine.uid(), name: 'Private client B' };
const otherAsset = { ...asset, id: engine.uid(), brandId: otherBrand.id }, global = { ...asset, id: engine.uid(), scope: 'global' };
const full = { ...d, brands: [brand, otherBrand], assets: [asset, otherAsset, global], projects: [p] };
const snapshot = cloud.companySnapshot(full, brand.id); assert.equal(snapshot.brands.length, 1); assert.equal(snapshot.assets.length, 2); assert(snapshot.assets.every(a => a.brandId === brand.id && a.scope === 'company'));
const fxProject = fx.applyFX(p, { preset: 'royal', light: .4, shadow: .5, pedestal: true, reflection: true }, brand, true);
assert(fxProject.layers.some(l => l.role === 'fx-pedestal')); assert(fxProject.layers.some(l => l.role === 'fx-reflection' && l.src === p.image));
assert.equal(fxProject.layers.find(l => l.role === 'halo').opacity, .4);
assert.equal(fxProject.layers.find(l => l.role === 'image').shadowOpacity, .5);
const tuned = fx.applyFX(fxProject, { ...fxProject.fx, light: .1, reflection: false, pedestal: false }, brand);
assert(!tuned.layers.some(l => ['fx-reflection', 'fx-pedestal'].includes(l.role))); assert.equal(tuned.layers.find(l => l.role === 'title').x, fxProject.layers.find(l => l.role === 'title').x);
const product = { ...asset, id: engine.uid(), name: 'Nuovo prodotto', src: d.assets[1].src, price: '€ 20' };
const batch = storage.productProjects({ ...d, projects: [fxProject] }, fxProject.id, [product, otherAsset]);
assert.equal(batch.length, 1, 'Private assets from another company must not enter a batch');
assert.equal(batch[0].fx.preset, 'royal'); assert.equal(batch[0].layers.find(l => l.role === 'fx-reflection').src, product.src);
storage.validateBackup({ ...d, assets: [asset], projects: [p, fxProject.id === p.id ? { ...fxProject, id: engine.uid() } : fxProject] });
for (const mutate of [x => x.assets[0].rights = 'anything', x => x.assets[0].scope = 'public', x => x.assets[0].tags = [42], x => x.projects[0].reviews[0].fingerprint = '<script>', x => x.projects[0].fx = { preset: 'royal', light: 7, shadow: 0, pedestal: true, reflection: true }]) { const broken = structuredClone({ ...d, assets: [asset], projects: [p] }); mutate(broken); assert.throws(() => storage.validateBackup(broken)); }

const width = 24, height = 24, data = new Uint8ClampedArray(width * height * 4).fill(255);
for (let y = 6; y <= 17; y++) for (let x = 6; x <= 17; x++) { const i = (y * width + x) * 4; data[i] = 200; data[i + 1] = 35; data[i + 2] = 45; }
// Enclosed white detail must survive a connected-background removal.
for (let y = 10; y < 13; y++) for (let x = 10; x < 13; x++) { const i = (y * width + x) * 4; data[i] = data[i + 1] = data[i + 2] = 255; }
const image = { width, height, data }, originalMask = new Uint8ClampedArray(width * height).fill(255);
const mask = pixels.magicRemove(image, originalMask, 0, 0, 20);
assert.equal(mask[0], 0); assert.equal(mask[8 * width + 8], 255); assert.equal(mask[11 * width + 11], 255); assert.equal(originalMask[0], 255);
pixels.paintMask(image, mask, 8, 8, 2, false); assert.equal(mask[8 * width + 8], 0); pixels.paintMask(image, mask, 8, 8, 2, true); assert.equal(mask[8 * width + 8], 255);
const feathered = pixels.featherMask(mask, width, height, 2); assert(feathered[6 * width + 6] > 0 && feathered[6 * width + 6] < 255);
data[3] = 0; const restored = pixels.renderMask(image, originalMask); assert.equal(restored.data[3], 0, 'Refinement must not restore originally transparent pixels');
const extracted = pixels.extractObject(image, { x: 4, y: 4, width: 16, height: 16 });
assert.equal(extracted[0], 0); assert.equal(extracted[8 * width + 8], 255, 'Graph cut must retain a contrasting subject');
assert.throws(() => pixels.extractObject(image, { x: 0, y: 0, width, height }), /rettangolo/);
const matches = workflow.rankBackgrounds('#123abc', [{ ...asset, kind: 'background', color: '#123abc' }, { ...asset, id: 'light', kind: 'background', color: '#ffffff' }]); assert.equal(matches.length, 1); assert.equal(matches[0].asset.id, 'light');
for (const purpose of workflow.purposes) { const result = workflow.applyPurpose(p, purpose.id); assert.equal(result.purpose, purpose.id); storage.validateBackup({ ...d, projects: [result] }); }
console.log('PASS: review revisions, delivery rights, tenant snapshots, reusable FX, batch isolation, native graph cut, connected removal, brushes, feathering, transparency and backup compatibility.');
