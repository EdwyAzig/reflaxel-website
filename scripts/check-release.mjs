import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root=path.resolve(import.meta.dirname,'..'),dist=path.join(root,'dist');
const release=JSON.parse(await fs.readFile(path.join(dist,'release-info.json'),'utf8'));
assert.ok(release.siteUrl.startsWith('https://'));
assert.deepEqual(release.languages,['it','en','ro']);
for(const route of release.indexableRoutes){
 const file=path.join(dist,route==='/'?'index.html':route.slice(1)+'/index.html');
 const html=await fs.readFile(file,'utf8');
 assert.equal((html.match(/<title>/g)||[]).length,1,route+' needs one title');
 for(const value of ['rel="canonical"','property="og:title"','property="og:image"','name="twitter:card"','application/ld+json'])assert.ok(html.includes(value),route+' missing '+value);
 assert.ok(html.includes(release.siteUrl),route+' missing canonical domain');
 const language=route.split('/')[1];
 assert.ok(html.includes('<html lang="'+language+'"'),route+' needs the correct HTML language');
 assert.ok(html.includes('rel="canonical" href="'+release.siteUrl+route+'"'),route+' needs its own canonical');
 for(const alternate of ['it','en','ro','x-default'])assert.ok(html.includes('hreflang="'+alternate+'"'),route+' missing alternate '+alternate);
 assert.ok(!html.includes('social-1200x630.svg'));
 assert.ok(!html.includes('https://flexius.it'));
}
const sitemap=await fs.readFile(path.join(dist,'sitemap.xml'),'utf8');
for(const hidden of ['/area-clienti','/gestionale','/ads-manager','/demo','/studio','/login','localhost','127.0.0.1'])assert.ok(!sitemap.includes(hidden),'Non-indexable URL in sitemap: '+hidden);
for(const route of ['/area-clienti','/demo','/studio'])assert.match(await fs.readFile(path.join(dist,route.slice(1),'index.html'),'utf8'),/noindex,nofollow/);
const html=await fs.readFile(path.join(dist,'index.html'),'utf8');
for(const language of release.languages){
 for(const route of ['area-clienti','demo','studio','gestionale','ads-manager','login']){
  const internal=await fs.readFile(path.join(dist,language,route,'index.html'),'utf8');
  assert.match(internal,/noindex,nofollow/);
  assert.doesNotMatch(internal,/hreflang=/);
 }
 const localized=await fs.readFile(path.join(dist,language,'marketing/index.html'),'utf8');
 assert.ok(localized.includes({it:'Contenuti social e campagne pubblicitarie',en:'Social content and advertising campaigns',ro:'Conținut social și campanii publicitare'}[language]));
}
for (const name of ['projects','siti-web','marketing','software','fabbriche','growth-hub','rebites']) {
 const form=html.match(new RegExp('<form name="reflaxel-'+name+'"[^>]*>.*?</form>'))?.[0];
 assert.ok(form, 'Form Netlify mancante: '+name);
 assert.match(form,/data-netlify="true"/);
 assert.match(form,/name="subject" data-remove-prefix value="\[RE: Flaxel\]/);
 for(const field of ['email','vatNumber','legalName','registeredOffice'])assert.ok(form.includes('name="'+field+'"'));
}
for(const field of ['locale','email','service','websiteSummary','marketingSummary','privacy','website'])assert.ok(html.includes('name="'+field+'"'),'Netlify form missing '+field);
const image=await sharp(path.join(dist,'social/reflaxel-lexy-1200x630.png')).metadata();
// The founders chose illustrated avatars: photographic portraits must not ship.
assert.deepEqual((await fs.readdir(path.join(dist,'images/team'))).sort(),['flavio-anime.webp','rachel-anime-hd.webp']);
for(const avatar of ['flavio-anime','rachel-anime-hd'])assert.equal((await sharp(path.join(dist,'images/team',avatar+'.webp')).metadata()).format,'webp');
assert.equal(image.width,1200);assert.equal(image.height,630);
assert.match(await fs.readFile(path.join(dist,'_redirects'),'utf8'),/\/\* \/404.html 404/);
console.log('PASS: static SEO for '+release.indexableRoutes.length+' indexable pages, correct canonical origin, no private/demo URLs in sitemap.');
console.log('PASS: real 1200 × 630 Lexy social image, Netlify form declaration and 404 routing.');
