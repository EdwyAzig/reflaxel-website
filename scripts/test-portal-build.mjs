import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
import { createRebitesManagementHandler, passwordHash } from '../server/rebites-management.mjs';

async function loadTs(path) {
 const source=await fs.readFile(new URL(path,import.meta.url),'utf8');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
}

const {portalAuth,portalAvailability,PortalNotConnectedError}=await loadTs('../src/portal/connection.ts');
assert.equal(portalAvailability.canSignIn,false);
assert.equal(await portalAuth.getSession(),null);
await assert.rejects(portalAuth.signInWithPassword({email:'test@example.invalid',password:'not-a-real-password'}),PortalNotConnectedError);
await assert.rejects(portalAuth.requestPasswordReset('test@example.invalid'),PortalNotConnectedError);

const output=new URL('../dist/',import.meta.url);
const publicFiles=await fs.readdir(new URL('assets/',output));
const privateFiles=await fs.readdir(new URL('workspace-assets/',output));
assert.ok(publicFiles.some(name=>/^ClientAccessPage-.*\.js$/.test(name)));
assert.ok(publicFiles.some(name=>/^ManagementAccess-.*\.js$/.test(name)),'The sign-in screen must load before authentication.');
for(const app of ['ManagementPage','StudioPage','MarketingWorkspacePage']){
 assert.ok(privateFiles.some(name=>name.startsWith(app+'-')),app+' must be deployed in the protected path.');
 assert.ok(!publicFiles.some(name=>name.startsWith(app+'-')&&name.endsWith('.js')),app+' must not be deployed as a public JS chunk.');
}
for(const file of publicFiles.filter(name=>name.endsWith('.js'))){
 const content=await fs.readFile(new URL('assets/'+file,output),'utf8');
 assert.ok(!content.includes('rm-app rm-redesign'),'Studio UI leaked into '+file);
 assert.ok(!content.includes('reflaxel-marketing-v1'),'Local Ads Manager adapter leaked into '+file);
 assert.ok(!content.includes('TANTA CONOSCENZA. UN’AZIONE ALLA VOLTA.'),'Internal knowledge leaked into '+file);
}
const redirects=await fs.readFile(new URL('_redirects',output),'utf8');
for(const route of ['gestionale','studio','ads-manager','area-clienti']){
 for(const prefix of ['', '/it','/en','/ro']){
  assert(redirects.includes(prefix+'/'+route+'/* '+prefix+'/'+route+'/index.html 200'),prefix+'/'+route+' requires its own shell.');
  const html=await fs.readFile(new URL(prefix.slice(1)+(prefix?'/':'')+route+'/index.html',output),'utf8');
  assert.match(html,/noindex,nofollow/);
  assert(!html.includes('/workspace-assets/'),'Protected chunks must not be in unauthenticated HTML.');
 }
}

const {default: guard}=await loadTs('../netlify/edge-functions/studio-assets.ts');
const origin='https://reflaxel.com';
const email='test@example.invalid',password='test-workspace-password';
const clock={now:Date.now()};
const api=createRebitesManagementHandler({clock:()=>clock.now,environment:()=>({
 REFLAXEL_MANAGEMENT_EMAIL:email,REFLAXEL_MANAGEMENT_PASSWORD_HASH:passwordHash(password,'test-release-salt'),
 REFLAXEL_MANAGEMENT_SESSION_SECRET:'test-release-session-key-only-4567890123456789',REFLAXEL_MANAGEMENT_ORIGINS:origin,
})});
const originalFetch=globalThis.fetch;
globalThis.fetch=(url,options)=>api(new Request(url,options));
let served=0;
const next=async()=>{served++;return new Response('protected fixture');};
const asset=origin+'/workspace-assets/StudioPage-test-fixture.js';
try{
 assert.equal((await guard(new Request(asset),{next})).status,401);
 const login=await api(new Request(origin+'/api/management/rebites/login',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({email,password}),
 }));
 assert.equal(login.status,200);
 const cookie=login.headers.get('set-cookie');
 assert.match(cookie,/Path=\/; HttpOnly; SameSite=Strict; Max-Age=7200; Secure/);
 const request=new Request(asset,{headers:{Cookie:cookie.split(';')[0]}});
 const allowed=await guard(request,{next});
 assert.equal(allowed.status,200);
 assert.equal(allowed.headers.get('cache-control'),'private, no-store');
 assert.equal(await allowed.text(),'protected fixture');
 clock.now+=2*60*60*1000+1000;
 assert.equal((await guard(request,{next})).status,401);
 assert.equal(served,1);
}finally{globalThis.fetch=originalFetch;}
console.log('PASS: protected production bundles and direct routes, public login, no private workspace markup, unconfigured client portal fails closed, validated session and expiry at the asset guard.');
