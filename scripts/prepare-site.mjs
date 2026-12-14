import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import {loadEnv} from 'vite';
const root=path.resolve(import.meta.dirname,'..');
const loadTs=async relative=>{const source=await fs.readFile(path.join(root,relative),'utf8');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));};
const [{seoPages,socialImage,socialImageAlt,siteDomains},{company},{pageStructuredData},{contactFields,contactFormName,contactKinds,contactSubject}]=await Promise.all([loadTs('src/data/seo.ts'),loadTs('src/data/company.ts'),loadTs('src/data/structuredData.ts'),loadTs('src/data/contactFields.ts')]);
const translations=JSON.parse(await fs.readFile(path.join(root,'src/i18n/catalog.json'),'utf8'));
const normal=text=>text.replace(/\s+/g,' ').trim().replace(/&apos;|&#39;/g,"'").replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&nbsp;/g,' ');
const dictionary=new Map(translations.map(row=>[normal(row[0]),row]));
const languages=['it','en','ro'];
const translate=(text,locale)=>!text||locale==='it'?text:dictionary.get(normal(text))?.[locale==='en'?1:2]??text;
const localized=(route,locale)=>'/'+locale+(route==='/'?'/':route);
const env=loadEnv('production',root,'VITE_');
const base=new URL(process.env.VITE_SITE_URL||env.VITE_SITE_URL||siteDomains.custom);
if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)throw new Error('VITE_SITE_URL deve essere un’origine HTTPS pubblica.');
const site=base.origin,preview=['deploy-preview','branch-deploy'].includes(process.env.CONTEXT??'');
const dist=path.join(root,'dist'),template=await fs.readFile(path.join(dist,'index.html'),'utf8');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const absolute=relative=>new URL(relative,site).href;
const formFields = contactFields.map(field => '<input name="' + field + '" type="' + (field === 'email' ? 'email' : 'text') + '">').join('');
const form = Object.entries(contactKinds).map(([kind, {form: formName}]) =>
 '<form name="' + formName + '" method="POST" data-netlify="true" netlify-honeypot="website" hidden>' +
 '<input type="hidden" name="form-name" value="' + formName + '">' +
 '<input type="hidden" name="subject" data-remove-prefix value="' + escape(contactSubject(kind)) + '">' +
 formFields + '</form>').join('\n');
function htmlFor(route,meta,locale){
 const page={...meta,title:translate(meta.title,locale),description:translate(meta.description,locale),service:translate(meta.service,locale)};
 const url=absolute(localized(route,locale)),image=absolute(page.image||socialImage),noindex=preview||page.noIndex;
 const tags=[['name','description',page.description],['name','robots',noindex?'noindex,nofollow':'index,follow,max-image-preview:large'],['property','og:type','website'],['property','og:locale',{it:'it_IT',en:'en_GB',ro:'ro_RO'}[locale]],['property','og:site_name',company.name],['property','og:title',page.title],['property','og:description',page.description],['property','og:url',url],['property','og:image',image],['property','og:image:type','image/png'],['property','og:image:width','1200'],['property','og:image:height','630'],['property','og:image:alt',translate(socialImageAlt,locale)],['name','twitter:card','summary_large_image'],['name','twitter:title',page.title],['name','twitter:description',page.description],['name','twitter:image',image],['name','twitter:image:alt',translate(socialImageAlt,locale)]];
 const structured=noindex?'':'<script type="application/ld+json" data-seo-jsonld="seo-0">'+JSON.stringify(pageStructuredData(site,localized(route,locale),page,company,locale)).replace(/</g,'\\u003c')+'</script>';
 let html=template.replace(/<title>[\s\S]*?<\/title>/i,'').replace(/<meta\b[^>]*(?:name|property)=["'](?:description|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi,'').replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'');
 html=html.replace(/(<html\b[^>]*lang=)["'][^"']+["']/i,'$1"'+locale+'"');
 const alternates=noindex?'':[...languages,'x-default'].map(language=>'<link rel="alternate" data-language-alternate="true" hreflang="'+language+'" href="'+escape(absolute(localized(route,language==='x-default'?'it':language)))+'">').join('\n');
 const head='<title>'+escape(page.title)+'</title>\n<link rel="canonical" href="'+escape(url)+'">\n'+alternates+'\n'+tags.map(([attr,name,value])=>'<meta '+attr+'="'+name+'" content="'+escape(value)+'">').join('\n')+'\n'+structured+'\n';
 return html.replace('</head>',head+'</head>').replace('</body>',(route==='/'?form+'\n':'')+'</body>');
}
async function write(file,html){await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,html);}
for(const [route,meta] of Object.entries(seoPages)){
 // Old links remain valid; their canonical points to the explicit Italian version.
 const oldFile=route==='/'?path.join(dist,'index.html'):route==='/404'?path.join(dist,'404.html'):path.join(dist,route.slice(1),'index.html');
 await write(oldFile,htmlFor(route,meta,'it'));
 for(const locale of languages){const file=route==='/404'?path.join(dist,locale,'404.html'):path.join(dist,locale,route==='/'?'':route.slice(1),'index.html');await write(file,htmlFor(route,meta,locale));}
}
const baseRoutes=Object.entries(seoPages).filter(([,meta])=>!meta.noIndex).map(([route])=>route);
const indexable=languages.flatMap(locale=>baseRoutes.map(route=>localized(route,locale)));
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+indexable.map(route=>'  <url><loc>'+escape(absolute(route))+'</loc></url>').join('\n')+'\n</urlset>\n';
await fs.writeFile(path.join(dist,'sitemap.xml'),sitemap);
await fs.writeFile(path.join(dist,'robots.txt'),preview?'User-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\n\nSitemap: '+absolute('/sitemap.xml')+'\n');
const indexRoutes=Object.keys(seoPages).filter(route=>route!=='/'&&route!=='/404');
const nestedRoutes=['/area-clienti','/gestionale','/studio','/ads-manager'];
const redirects=['/ /index.html 200',...indexRoutes.map(route=>route+' '+route+'/index.html 200'),...nestedRoutes.map(route=>route+'/* '+route+'/index.html 200')];
for(const locale of languages) {
 const prefix='/'+locale;
 redirects.push(prefix+' '+prefix+'/index.html 200',prefix+'/ '+prefix+'/index.html 200',
   ...indexRoutes.map(route=>prefix+route+' '+prefix+route+'/index.html 200'),
   ...nestedRoutes.map(route=>prefix+route+'/* '+prefix+route+'/index.html 200'),prefix+'/* '+prefix+'/404.html 404');
}
redirects.push('/* /404.html 404');
await fs.writeFile(path.join(dist,'_redirects'),redirects.join('\n')+'\n');
await fs.writeFile(path.join(dist,'release-info.json'),JSON.stringify({siteUrl:site,domains:siteDomains,preview,languages,indexableRoutes:indexable,contactForm:contactFormName},null,2));
console.log('Publication HTML: '+Object.keys(seoPages).length+' routes × '+languages.length+' languages; canonical origin '+site+'; '+indexable.length+' sitemap entries.');
