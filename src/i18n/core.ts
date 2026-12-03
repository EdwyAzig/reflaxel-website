import entries from './catalog.json';
export const locales=['it','en','ro'] as const;
export type Locale=typeof locales[number];
export const localeNames={it:'Italiano',en:'English',ro:'Română'} as const;
export const intlLocales={it:'it-IT',en:'en-GB',ro:'ro-RO'} as const;
const decodeSource=(text:string)=>text.replace(/&apos;|&#39;/g,"'").replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
export const normalize=(text:string)=>decodeSource(text).replace(/\s+/g,' ').trim();
const catalog=new Map<string,readonly string[]>((entries as string[][]).map(row=>[normalize(row[0]),row]));
export function localeFromPath(path:string):Locale|undefined {const first=path.split('/')[1];return locales.find(locale=>locale===first);}
export function getLocale():Locale {
 if(typeof window==='undefined')return 'it';
 const explicit=localeFromPath(window.location.pathname);if(explicit)return explicit;
 try {const saved=localStorage.getItem('reflaxel.language');if(locales.includes(saved as Locale))return saved as Locale;}catch{/* Storage is optional. */}
 return 'it';
}
export function getIntlLocale(){return intlLocales[getLocale()];}
export function rememberLocale(locale:Locale){try{localStorage.setItem('reflaxel.language',locale);}catch{/* Navigation works without storage. */}}
export function stripLocale(path:string){return path.replace(/^\/(it|en|ro)(?=\/|[?#]|$)/,'')||'/';}
export function localizedPath(path:string,locale:Locale=getLocale()){
 if(!path.startsWith('/')||path.startsWith('//'))return path;
 const clean=stripLocale(path);return '/'+locale+(clean==='/'?'/':clean);
}
/** Only navigation URLs are localized; assets, downloads and external URLs are untouched. */
export function localizeHref(href:string|undefined):string|undefined {
 if(!href?.startsWith('/')||href.startsWith('//'))return href;
 const pathname=href.split(/[?#]/)[0];
 if(/\.[a-z0-9]{2,6}$/i.test(pathname)||/^\/(assets|brand|images|projects|animations|social)\//.test(pathname))return href;
 return localizedPath(href);
}
export function initializeLanguage(){
 const locale=getLocale();rememberLocale(locale);
 document.documentElement.lang=locale;
 if(!localeFromPath(window.location.pathname)&&!/^\/rebites(?:\/|$)/.test(window.location.pathname))window.history.replaceState(window.history.state,'',localizedPath(window.location.pathname,locale)+window.location.search+window.location.hash);
 return locale;
}
/** Italian source text is the stable key. User input is never passed through this function. */
export function translate(text:string,locale:Locale=getLocale()):string {
 if(locale==='it')return decodeSource(text);
 const key=normalize(text),row=catalog.get(key);if(!row)return decodeSource(text);
 const value=row[locale==='en'?1:2];if(!value)return text;
 const start=text.match(/^\s*/)?.[0]??'',end=text.match(/\s*$/)?.[0]??'';
 return start+value+end;
}
export function translateContent<T>(value:T,locale:Locale):T {
 if(typeof value==='string')return translate(value,locale) as T;
 if(Array.isArray(value))return value.map(item=>translateContent(item,locale)) as T;
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,translateContent(item,locale)])) as T;
 return value;
}
