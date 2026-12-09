import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';

const source=await fs.readFile(new URL('../src/portal/connection.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {portalAuth,portalAvailability,PortalNotConnectedError}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
assert.equal(portalAvailability.canSignIn,false);
assert.equal(await portalAuth.getSession(),null);
await assert.rejects(portalAuth.signInWithPassword({email:'test@example.invalid',password:'not-a-real-password'}),PortalNotConnectedError);
await assert.rejects(portalAuth.requestPasswordReset('test@example.invalid'),PortalNotConnectedError);
await portalAuth.signOut();
assert.equal(await portalAuth.getSession(),null);

const assets=new URL('../dist/assets/',import.meta.url),files=await fs.readdir(assets);
assert.ok(files.some(f=>/^ClientAccessPage-.*\.js$/.test(f)),'The public entrance must be present in the build.');
assert.ok(!files.some(f=>/ManagementPage|MarketingWorkspacePage|marketing-workspace|knowledge-index|workspace-experience|^\d{3}-/.test(f)),'Local workspaces and original knowledge must not ship in the public build.');
for(const file of files.filter(f=>f.endsWith('.js'))){
 const content=await fs.readFile(new URL(file,assets),'utf8');
 assert.ok(!content.includes('rm-app rm-redesign'),'Local studio/client UI leaked into '+file);
 assert.ok(!content.includes('reflaxel-marketing-v1'),'Local marketing data adapter leaked into '+file);
 assert.ok(!content.includes('TANTA CONOSCENZA. UN’AZIONE ALLA VOLTA.'),'Local operational knowledge leaked into '+file);
}
assert.ok((await fs.readFile(new URL('../dist/_redirects',import.meta.url),'utf8')).includes('/index.html'),'Direct public URLs need the SPA fallback.');
console.log('PASS: dormant auth rejects sign-in/reset and never creates a session.');
console.log('PASS: public entrance is built; local workspace chunks and UI are excluded; SPA fallback is present.');
