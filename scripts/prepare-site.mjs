import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import {loadEnv} from 'vite';
const root=path.resolve(import.meta.dirname,'..');
const loadTs=async relative=>{const source=await fs.readFile(path.join(root,relative),'utf8');const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;return import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));};
const [{seoPages,socialImage,socialImageAlt,siteDomains},{company},{pageStructuredData},{contactFields,contactFormName}]=await Promise.all([loadTs('src/data/seo.ts'),loadTs('src/data/company.ts'),loadTs('src/data/structuredData.ts'),loadTs('src/data/contactFields.ts')]);
const env=loadEnv('production',root,'VITE_');
const base=new URL(process.env.VITE_SITE_URL||env.VITE_SITE_URL||process.env.URL||siteDomains.initial);
if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash)throw new Error('VITE_SITE_URL deve essere un’origine HTTPS pubblica.');
const site=base.origin,preview=['deploy-preview','branch-deploy'].includes(process.env.CONTEXT??'');
const dist=path.join(root,'dist'),template=await fs.readFile(path.join(dist,'index.html'),'utf8');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const absolute=relative=>new URL(relative,site).href;
const form='<form name="'+contactFormName+'" method="POST" data-netlify="true" netlify-honeypot="website" hidden><input type="hidden" name="form-name" value="'+contactFormName+'">'+contactFields.map(field=>'<input name="'+field+'" type="'+(field==='email'?'email':'text')+'">').join('')+'</form>';
function htmlFor(route,meta){
 const url=absolute(route),image=absolute(meta.image||socialImage),noindex=preview||meta.noIndex;
 const tags=[['name','description',meta.description],['name','robots',noindex?'noindex,nofollow':'index,follow,max-image-preview:large'],['property','og:type','website'],['property','og:locale','it_IT'],['property','og:site_name',company.name],['property','og:title',meta.title],['property','og:description',meta.description],['property','og:url',url],['property','og:image',image],['property','og:image:type','image/png'],['property','og:image:width','1200'],['property','og:image:height','630'],['property','og:image:alt',socialImageAlt],['name','twitter:card','summary_large_image'],['name','twitter:title',meta.title],['name','twitter:description',meta.description],['name','twitter:image',image],['name','twitter:image:alt',socialImageAlt]];
 const structured=noindex?'':'<script type="application/ld+json" data-seo-jsonld="seo-0">'+JSON.stringify(pageStructuredData(site,route,meta,company)).replace(/</g,'\\u003c')+'</script>';
 let html=template.replace(/<title>[\s\S]*?<\/title>/i,'').replace(/<meta\b[^>]*(?:name|property)=["'](?:description|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi,'').replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'');
 const head='<title>'+escape(meta.title)+'</title>\n<link rel="canonical" href="'+escape(url)+'">\n'+tags.map(([attr,name,value])=>'<meta '+attr+'="'+name+'" content="'+escape(value)+'">').join('\n')+'\n'+structured+'\n';
 html=html.replace('</head>',head+'</head>');
 return html.replace('</body>',(route==='/'?form+'\n':'')+'</body>');
}
for(const [route,meta] of Object.entries(seoPages)){
 const file=route==='/'?path.join(dist,'index.html'):route==='/404'?path.join(dist,'404.html'):path.join(dist,route.slice(1),'index.html');
 await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,htmlFor(route,meta));
}
const indexable=Object.entries(seoPages).filter(([,meta])=>!meta.noIndex).map(([route])=>route);
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+indexable.map(route=>'  <url><loc>'+escape(absolute(route))+'</loc></url>').join('\n')+'\n</urlset>\n';
await fs.writeFile(path.join(dist,'sitemap.xml'),sitemap);
await fs.writeFile(path.join(dist,'robots.txt'),preview?'User-agent: *\nDisallow: /\n':'User-agent: *\nAllow: /\n\nSitemap: '+absolute('/sitemap.xml')+'\n');
const redirects=['/ /index.html 200',...Object.keys(seoPages).filter(r=>r!=='/'&&r!=='/404').map(route=>route+' '+route+'/index.html 200'),'/area-clienti/* /area-clienti/index.html 200','/gestionale /area-clienti 302','/gestionale/* /area-clienti 302','/studio/* /studio/index.html 200','/* /404.html 404'];
await fs.writeFile(path.join(dist,'_redirects'),redirects.join('\n')+'\n');
await fs.writeFile(path.join(dist,'release-info.json'),JSON.stringify({siteUrl:site,domains:siteDomains,preview,indexableRoutes:indexable,contactForm:contactFormName},null,2));
console.log('Publication HTML: '+Object.keys(seoPages).length+' routes; canonical origin '+site+'; '+indexable.length+' sitemap entries.');
