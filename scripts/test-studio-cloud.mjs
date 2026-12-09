import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { loadSource } from './load-source.mjs';
import sharp from 'sharp';
const loadCloud = async env => { const output = await build({ entryPoints: ['src/studio/cloud.ts'], bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) }, define: { 'import.meta.env': JSON.stringify(env) }, logLevel: 'silent' }); return import('data:text/javascript;base64,' + Buffer.from(output.outputFiles[0].contents).toString('base64')); };
const cloud = await loadCloud({ VITE_STUDIO_SUPABASE_URL: 'https://studio-test.supabase.co', VITE_STUDIO_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_only' });
assert(cloud.cloudConfigured);
const unsafe = await loadCloud({ VITE_STUDIO_SUPABASE_URL: 'https://studio-test.supabase.co', VITE_STUDIO_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_test_only' }); assert.equal(unsafe.cloudConfigured, false);
const { seedData } = await loadSource('src/studio/storage.ts'), { createProject } = await loadSource('src/studio/engine.ts');
const data = seedData(), brand = data.brands[0], photo = 'data:image/png;base64,' + (await sharp({ create: { width: 2, height: 2, channels: 4, background: '#1264cc' } }).png().toBuffer()).toString('base64');
const fontId=crypto.randomUUID();brand.fonts=[{id:fontId,family:'brand-font-'+fontId,name:'QA Inter',src:'data:font/woff2;base64,'+(await readFile('node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2')).toString('base64'),mime:'font/woff2',rights:'licensed',license:'SIL OFL'}];brand.font=brand.fonts[0].family;
data.inspiration=[{id:crypto.randomUUID(),brandId:brand.id,title:'Riferimento QA',url:'https://example.invalid/reference',note:'Solo cliente QA',industry:'construction',objective:'trust',createdAt:new Date().toISOString()}];
data.assets = [{ ...data.assets[0], src: photo, scope: 'company', rights: 'owned' }]; data.projects = [createProject(brand, 'minimal', 'framed', 'square', data.assets[0])];
const originalFetch = globalThis.fetch, files = new Map(), workspaces = new Map(), reviews = [];
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
globalThis.FileReader = class { readAsDataURL(blob) { blob.arrayBuffer().then(bytes => { this.result = `data:${blob.type};base64,${Buffer.from(bytes).toString('base64')}`; this.onload(); }).catch(e => this.onerror(e)); } };
let requestedCode = false, logout = false;
globalThis.fetch = async (url, init = {}) => {
  if (String(url).startsWith('data:')) return originalFetch(url, init);
  const parsed = new URL(url), headers = new Headers(init.headers), method = init.method ?? 'GET', body = typeof init.body === 'string' ? JSON.parse(init.body) : null;
  assert.equal(parsed.origin, 'https://studio-test.supabase.co'); assert.equal(headers.get('apikey'), 'sb_publishable_test_only');
  if (parsed.pathname === '/auth/v1/otp') { assert.equal(body.create_user, false); requestedCode = true; return json({}); }
  if (parsed.pathname === '/auth/v1/verify') return json({ access_token: 'access-test-only', refresh_token: 'refresh-test-only', expires_in: 3600, user: { id: '11111111-1111-4111-8111-111111111111', email: body.email } });
  assert.equal(headers.get('authorization'), 'Bearer access-test-only');
  if (parsed.pathname === '/auth/v1/logout') { logout = true; return json({}); }
  if (parsed.pathname.startsWith('/storage/v1/object/')) {
    const key = parsed.pathname.replace(/^\/storage\/v1\/object\/(authenticated\/)?studio-assets\//, '');
    if (method === 'POST') { assert(workspaces.has(key.split('/')[0]), 'Workspace ownership must exist before uploading assets'); if (files.has(key)) return json({ message: 'Asset already exists' }, 409); files.set(key, init.body); return json({}); }
    return files.has(key) ? new Response(files.get(key)) : json({ message: 'Missing object' }, 404);
  }
  if (parsed.pathname === '/rest/v1/studio_workspaces') {
    if (method === 'POST') { assert.equal(body.revision, 1); workspaces.set(body.id, { ...body, updated_at: new Date().toISOString() }); return json(null, 201); }
    const id = parsed.searchParams.get('id')?.slice(3);
    if (method === 'PATCH') { const current = workspaces.get(id); if (!current || current.revision !== Number(parsed.searchParams.get('revision')?.slice(3))) return json([]); const row = { ...current, ...body }; workspaces.set(id, row); return json([row]); }
    return json(id ? [workspaces.get(id)].filter(Boolean) : [...workspaces.values()]);
  }
  if (parsed.pathname === '/rest/v1/studio_reviews') { if (method === 'POST') reviews.push(body); return json(method === 'POST' ? null : reviews); }
  throw new Error('Unexpected API request: ' + parsed.pathname);
};
try {
  await assert.rejects(cloud.listCloudWorkspaces(), /Accedi/);
  await cloud.cloudAuth.requestCode('qa@example.invalid'); assert(requestedCode); await cloud.cloudAuth.verifyCode('qa@example.invalid', '123456');
  const saved = await cloud.pushCloudWorkspace(data, brand.id, null); assert.equal(saved.revision, 2); assert.equal(files.size, 2, 'Source image and font each upload once');
  assert(!JSON.stringify(saved.snapshot).includes('data:font/'),'Fonts belong in private Storage');
  assert(!JSON.stringify(saved.snapshot).includes('data:image/'), 'Images belong in private Storage, not inline database JSON');
  const hydrated = await cloud.hydrateCloudWorkspace(saved); assert.deepEqual(JSON.parse(JSON.stringify(hydrated)), cloud.companySnapshot(data, brand.id));
  const second = await cloud.pushCloudWorkspace(data, brand.id, 2); assert.equal(second.revision, 3); assert.equal(files.size, 2);
  await assert.rejects(cloud.pushCloudWorkspace(data, brand.id, 2), /versione cloud/); assert.equal(workspaces.get(brand.id).revision, 3, 'A stale client must not overwrite a newer version');
  await cloud.submitCloudReview(second, data.projects[0].id, 'approved', 'Riscontro verificato.'); assert.equal(reviews[0].revision, 3); assert.equal(reviews[0].actor_id, cloud.cloudAuth.user().id);
  await assert.rejects(cloud.hydrateCloudWorkspace({ ...saved, snapshot: { ...saved.snapshot, brands: [{ ...brand, logo: 'studio-asset:other-client/asset.png' }] } }), /Riferimento/);
  await cloud.cloudAuth.signOut(); assert(logout); assert.equal(cloud.cloudAuth.user(), null);
  console.log('PASS: mocked Supabase REST flow, account-only OTP, secret-key rejection, private image/font storage, tenant-scoped inspiration, deduplication, optimistic concurrency, authenticated review metadata and sign-out. Live RLS still requires the target project.');
} finally { globalThis.fetch = originalFetch; delete globalThis.FileReader; }
