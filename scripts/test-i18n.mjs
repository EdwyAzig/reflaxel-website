import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {loadSource} from './load-source.mjs';
const stored=new Map();
globalThis.localStorage={getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)};
globalThis.document={documentElement:{lang:''}};
globalThis.window={location:new URL('https://example.invalid/'),history:{state:null,replaceState(_state,_unused,url){window.location=new URL(url,window.location);}}};
const i18n=await loadSource('src/i18n/core.ts');
assert.equal(i18n.initializeLanguage(),'it');assert.equal(window.location.pathname,'/it/');
i18n.rememberLocale('ro');window.location=new URL('https://example.invalid/marketing?service=marketing#contenuti');
assert.equal(i18n.initializeLanguage(),'ro');assert.equal(window.location.href,'https://example.invalid/ro/marketing?service=marketing#contenuti');
window.location=new URL('https://example.invalid/en/siti-web');assert.equal(i18n.getLocale(),'en');
assert.equal(i18n.localizedPath('/ro/siti-web','it'),'/it/siti-web');
assert.equal(i18n.localizeHref('/?service=sites&website_plan=commerce#contatti'),'/en/?service=sites&website_plan=commerce#contatti');
for(const href of ['#contatti','mailto:info.reflaxel@gmail.com','https://external.invalid/en','//external.invalid/path','/images/photo.webp','/document.pdf'])assert.equal(i18n.localizeHref(href),href);
assert.equal(i18n.translate('  Siti web  ','en'),'  Websites  ');
assert.equal(i18n.translate('Siti web','ro'),'Site-uri web');
assert.equal(i18n.translate('VYRA','ro'),'VYRA');
assert.equal(i18n.translate('all&apos;area','it'),"all'area");
const content=await loadSource('src/data/index.ts');
for(const locale of ['it','en','ro']){
 window.location=new URL('https://example.invalid/'+locale+'/siti-web');
 const offers=await loadSource('src/data/websiteOffers.ts',locale),marketing=await loadSource('src/data/marketing.ts',locale);
 assert.deepEqual(offers.websitePlans.map(plan=>plan.id),['portfolio','business','commerce']);
 assert.deepEqual(offers.websitePlans.map(plan=>offers.websitePlanPrice(plan).setup),[550,750,950]);
 assert.equal(offers.websiteCare.editorial,79);assert.equal(offers.websiteCare.commerce,99);
 const selection={plan:'commerce',goal:'commerce',style:'studio'};
 assert.deepEqual(offers.parseWebsiteSelection(new URLSearchParams(offers.websiteRequestUrl(selection).split('?')[1].split('#')[0])),selection);
 const name='Cliente «Nome personale» & sons';
 const result=marketing.marketingSelectionSummary({months:6,plan:marketing.contentPlans[0].id,creative:{scene:'cafe',palette:'fragola',style:'soft',format:'post',action:'scopri',brand:name,title:'Testo scritto da me'}});
 assert.ok(result.includes(name));assert.ok(result.includes('Testo scritto da me'));
 assert.ok(!result.includes('/mese')||locale==='it');
 const copy=content.getContent(locale);
 assert.equal(copy.contact.submit,{it:'Invia richiesta',en:'Send enquiry',ro:'Trimite solicitarea'}[locale]);
}
const catalog=JSON.parse(await fs.readFile(new URL('../src/i18n/catalog.json',import.meta.url),'utf8'));
for(const [source,en,ro] of catalog){assert.ok(source&&en&&ro);assert.ok(!/TODO|TRANSLATE_ME/.test(en+ro));}
delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;
console.log('PASS: IT/EN/RO routing, saved preference, explicit URL precedence, external/asset URLs, full copy and unchanged prices/IDs/customer text.');
