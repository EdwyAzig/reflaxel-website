import type { SeoPage } from './seo';
export function pageStructuredData(base:string,path:string,page:SeoPage,brand:{name:string;parent:string;contact:{email:string;phone:string};social:Record<string,string>},locale='it'){
 const url=new URL(path,base).href,org=new URL('/#organization',base).href,website=new URL('/#website',base).href;
 const graph:Record<string,unknown>[]=[
  {'@type':'Organization','@id':org,name:brand.name,alternateName:brand.parent,url:base,logo:new URL('/brand/reflaxel-full-light.png',base).href,email:brand.contact.email,telephone:'+39'+brand.contact.phone.replace(/\D/g,''),sameAs:Object.values(brand.social)},
  {'@type':'WebSite','@id':website,url:base,name:brand.name,inLanguage:['it-IT','en-GB','ro-RO'],publisher:{'@id':org}},
  {'@type':'WebPage','@id':url+'#webpage',url,name:page.title,description:page.description,inLanguage:locale==='en'?'en-GB':locale==='ro'?'ro-RO':'it-IT',isPartOf:{'@id':website}},
 ];
 if(page.service)graph.push({'@type':'Service',name:page.service,description:page.description,url,provider:{'@id':org}});
 return {'@context':'https://schema.org','@graph':graph};
}
