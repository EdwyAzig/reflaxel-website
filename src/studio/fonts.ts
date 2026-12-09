import type { Brand, BrandFont, Project } from './types';
import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff2?url';
import inter700 from '@fontsource/inter/files/inter-latin-700-normal.woff2?url';
import dm400 from '@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2?url';
import dm700 from '@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2?url';
import play400 from '@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff2?url';
import play700 from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2?url';
import playItalic from '@fontsource/playfair-display/files/playfair-display-latin-400-italic.woff2?url';
import space400 from '@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff2?url';
import space700 from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2?url';
import bebas from '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2?url';
import corm400 from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-normal.woff2?url';
import corm700 from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-700-normal.woff2?url';
import cormItalic from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2?url';
import inter400Ext from "@fontsource/inter/files/inter-latin-ext-400-normal.woff2?url";
import inter700Ext from "@fontsource/inter/files/inter-latin-ext-700-normal.woff2?url";
import dm400Ext from "@fontsource/dm-sans/files/dm-sans-latin-ext-400-normal.woff2?url";
import dm700Ext from "@fontsource/dm-sans/files/dm-sans-latin-ext-700-normal.woff2?url";
import play400Ext from "@fontsource/playfair-display/files/playfair-display-latin-ext-400-normal.woff2?url";
import play700Ext from "@fontsource/playfair-display/files/playfair-display-latin-ext-700-normal.woff2?url";
import playItalicExt from "@fontsource/playfair-display/files/playfair-display-latin-ext-400-italic.woff2?url";
import space400Ext from "@fontsource/space-grotesk/files/space-grotesk-latin-ext-400-normal.woff2?url";
import space700Ext from "@fontsource/space-grotesk/files/space-grotesk-latin-ext-700-normal.woff2?url";
import bebasExt from "@fontsource/bebas-neue/files/bebas-neue-latin-ext-400-normal.woff2?url";
import corm400Ext from "@fontsource/cormorant-garamond/files/cormorant-garamond-latin-ext-400-normal.woff2?url";
import corm700Ext from "@fontsource/cormorant-garamond/files/cormorant-garamond-latin-ext-700-normal.woff2?url";
import cormItalicExt from "@fontsource/cormorant-garamond/files/cormorant-garamond-latin-ext-400-italic.woff2?url";
const faces: [string,string,number,string,string?][] = [ ['Inter',inter400,400,'normal'],['Inter',inter700,700,'normal'],['DM Sans',dm400,400,'normal'],['DM Sans',dm700,700,'normal'],['Playfair Display',play400,400,'normal'],['Playfair Display',play700,700,'normal'],['Playfair Display',playItalic,400,'italic'],['Space Grotesk',space400,400,'normal'],['Space Grotesk',space700,700,'normal'],['Bebas Neue',bebas,400,'normal'],['Cormorant Garamond',corm400,400,'normal'],['Cormorant Garamond',corm700,700,'normal'],['Cormorant Garamond',cormItalic,400,'italic'] ];
const extended=[inter400Ext,inter700Ext,dm400Ext,dm700Ext,play400Ext,play700Ext,playItalicExt,space400Ext,space700Ext,bebasExt,corm400Ext,corm700Ext,cormItalicExt];
faces.push(...faces.slice().map(([family,,weight,style],i):[string,string,number,string,string]=>[family,extended[i],weight,style,'U+0100-02FF, U+1E00-1EFF']));
const loadedSources=new Map<string,string>();
const registeredFaces=new Map<string,FontFace>();
const loaded = new Map<string,Promise<void>>();
const customFonts = new Map<string,BrandFont>();
export function registerBrandFonts(brand: Brand) { for(const font of brand.fonts??[])customFonts.set(font.family,font); }
export async function preloadStudioFonts(){await Promise.all(faces.map(([family,src,weight,style,range])=>load(family,src,String(weight),style,range)));}
export async function ensureFonts(project?: Project, brand?: Brand) {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') return;
  const required = new Set([brand?.font, ...(project?.layers.map(l => l.fontFamily) ?? [])]);
  if(brand)registerBrandFonts(brand);
  await Promise.all(faces.filter(([family]) => required.has(family)).map(([family,src,weight,style,range]) => load(family,src,String(weight),style,range)));
  for (const font of customFonts.values()) if (required.has(font.family)) await load(font.family,font.src,'100 900','normal');
  await document.fonts.ready;
}
async function load(family: string, src: string, weight: string, style: string, range?:string) {
  const key = family + weight + style+(range??'');
  if(loadedSources.get(key)!==src){const old=registeredFaces.get(key);if(old)document.fonts.delete(old);loaded.delete(key);loadedSources.set(key,src);}
  if (!loaded.has(key)) loaded.set(key,(async () => { const face = new FontFace(family, `url("${src}")`, {weight,style,...(range?{unicodeRange:range}:{})}); await face.load(); document.fonts.add(face);registeredFaces.set(key,face); })().catch(e => { loaded.delete(key); throw e; }));
  return loaded.get(key);
}
export async function readBrandFont(file: File, name: string, rights: BrandFont['rights'], license: string): Promise<BrandFont> {
  if (file.size > 2*1024*1024 || !name.trim() || !license.trim()) throw new Error('Indica nome e licenza; massimo 2 MB per font.');
  const bytes = new Uint8Array(await file.arrayBuffer()); const signature = String.fromCharCode(...bytes.slice(0,4));
  const mime = signature === 'wOF2' ? 'font/woff2' : signature === 'OTTO' ? 'font/otf' : bytes[0]===0 && bytes[1]===1 && bytes[2]===0 && bytes[3]===0 ? 'font/ttf' : null;
  if (!mime) throw new Error('Scegli un font WOFF2, TTF o OTF valido.');
  const id = crypto.randomUUID(), family = 'brand-font-' + id;
  const face = new FontFace(family, bytes); await face.load(); document.fonts.add(face);
  const src = await new Promise<string>((resolve,reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(new Blob([bytes],{type:mime})); });
  return {id,family,name:name.trim().slice(0,100),src,mime,rights,license:license.trim().slice(0,2000)};
}
