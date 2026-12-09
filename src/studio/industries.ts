import content from './industry-content.json';
import {translate as tr} from '@/i18n/core';
import { createProject, uid, wrapText } from './engine';
import { formats, type Asset, type Brand, type Format, type IndustryId, type Layer, type Project } from './types';
export type Structure = 'hero'|'split'|'before-after'|'grid'|'collage'|'specification'|'timeline'|'quote'|'comparison'|'dashboard'|'statistic'|'contact';
export const structureLabels:Record<Structure,string>={hero:tr('Protagonista'),split:tr('Divisa'), 'before-after':tr('Prima / dopo'),grid:tr('Griglia'),collage:tr('Collage'),specification:tr('Scheda tecnica'),timeline:tr('Sequenza'),quote:tr('Testimonianza'),comparison:tr('Confronto'),dashboard:tr('Dashboard'),statistic:tr('Dato in evidenza'),contact:tr('Contatto')};
export interface IndustryTemplate { id:string;name:string;postType:string;structure:Structure;headline:string;description:string;required:('two-images'|'evidence'|'validity'|'consent')[];hint:string }
export interface IndustryPack {id:IndustryId;name:string;description:string;templates:IndustryTemplate[]}
export const industryPacks = content as IndustryPack[];
export const industryTemplates = industryPacks.flatMap(pack=>pack.templates.map(t=>({...t,industry:pack.id})));
export function industryForBrand(b:Brand):IndustryId { if(b.industryPack)return b.industryPack;const s=b.industry.toLowerCase();return /edil|costru|renovat|construction/.test(s)?'construction':/showroom|retail|arred|piastrel/.test(s)?'showroom':/saas|software|tech/.test(s)?'saas':'beauty'; }
export function createIndustryProject(b:Brand,t:typeof industryTemplates[number],format:Format,assets:Asset[],existing?:Project):Project {
  const photos=assets.filter(a=>a.kind!=='background'&&(a.brandId===b.id||a.scope==='global')).sort((a,b)=>Number(a.scope==='global')-Number(b.scope==='global'));
  const main=photos.find(a=>a.src===existing?.image)??photos[0];
  let p=existing?{...existing}:createProject(b,b.preferredStyle??'editorial','framed',format,main);
  p.name=existing?.name??t.name;p.structureId=t.id;p.industryPack=t.industry;p.format=format;
  p.background=existing?.background??b.background;p.ink=existing?.ink??b.ink;p.accent=existing?.accent??b.accent;
  p.title=existing?.title??t.headline;p.description=existing?.description??t.description;p.image=main?.src??p.image;p.cta=existing?.cta??b.cta;
  const {width:w,height:h}=formats[format],u=Math.min(w,h)/1080,top=format==='story'?.12:.045,bottom=format==='story'?.86:.95;
  const layers:Layer[]=[];const add=(role:string,type:Layer['type'],x:number,y:number,width:number,height:number,extra:Partial<Layer>={})=>{const l:Layer={id:role,role,name:role,type,x:x*w,y:y*h,width:width*w,height:height*h,rotation:0,opacity:1,hidden:false,locked:false,fill:p.ink,...extra};layers.push(l);return l;};
  const text=(role:string,name:string,value:string,x:number,y:number,width:number,height:number,size:number,extra:Partial<Layer>={})=>add(role,'text',x,y,width,height,{name,text:value,fontSize:size*u,fontWeight:500,fontFamily:b.font,lineHeight:1.12,...extra});
  const photo=(index:number,x:number,y:number,width:number,height:number)=>{const a=index===0?main:photos.filter(a=>a.id!==main?.id)[index-1]??main;return add(index===0?'image':'industry-image-'+index,'image',x,y,width,height,{name:index===0?'Fotografia principale':'Fotografia '+(index+1),src:a?.src??p.image,fit:a?.kind==='product'?'contain':'cover',radius:20*u});};
  const card=(i:number,x:number,y:number,width:number,height:number)=>add('industry-card-'+i,'rect',x,y,width,height,{name:'Card '+(i+1),fill:p.accent,radius:24*u,opacity:.25});
  text('brand','Azienda',b.name.toUpperCase(),.06,top,.72,.04,25,{fontWeight:700});if(b.logo)add('logo','image',.83,top-.01,.1,.06,{src:b.logo,name:'Logo',fit:'contain'});
  const header=()=>text('title','Titolo',p.title,.06,top+.075,.88,.145,80,{fontWeight:700});
  const footer=()=>{text('description','Descrizione',p.description,.06,bottom-.135,.88,.075,28);text('cta','Invito all’azione',p.cta+' ↗',.06,bottom-.035,.88,.04,25,{fontWeight:700});};
  const y=top+.25, span=bottom-y-.19;
  switch(t.structure){
    case 'hero': photo(0,.06,top+.08,.88,bottom-top-.30);card(0,.06,bottom-.30,.88,.16);text('title','Titolo',p.title,.09,bottom-.28,.82,.13,76,{fontFamily:'Playfair Display'});footer();break;
    case 'split': photo(0,.49,top+.13,.45,bottom-top-.32);text('title','Titolo',p.title,.06,top+.14,.40,.27,82,{fontWeight:700});text('industry-detail','Dettaglio','[Dettaglio del progetto]',.06,top+.47,.37,.10,28);footer();break;
    case 'before-after':header();photo(0,.06,y,.425,span);photo(1,.515,y,.425,span);text('industry-before','Prima','PRIMA',.08,y+.02,.35,.04,25,{fill:'#ffffff',shadow:true});text('industry-after','Dopo','DOPO',.535,y+.02,.35,.04,25,{fill:'#ffffff',shadow:true});footer();break;
    case 'grid':header();for(let i=0;i<4;i++)photo(i,.06+(i%2)*.45,y+Math.floor(i/2)*(span/2+.015),.43,span/2-.015);footer();break;
    case 'collage':header();photo(0,.06,y,.54,span);photo(1,.62,y,.32,span*.48);photo(2,.62,y+span*.52,.32,span*.48);footer();break;
    case 'specification':header();photo(0,.06,y,.51,span);for(let i=0;i<3;i++){const cy=y+i*(span/3+.005);card(i,.61,cy,.33,span/3-.015);text('industry-card-text-'+i,'Specifica '+(i+1),['[Caratteristica]','[Materiale o funzione]','[Dettaglio verificato]'][i],.64,cy+.025,.27,span/3-.05,29);}footer();break;
    case 'timeline':header();for(let i=0;i<3;i++){const cy=y+i*(span/3+.01);photo(i,.06,cy,.25,span/3-.02);card(i,.34,cy,.60,span/3-.02);text('industry-card-text-'+i,'Passaggio '+(i+1),(i+1)+'. [Descrivi il passaggio]',.38,cy+.02,.52,span/3-.06,34);}footer();break;
    case 'quote':photo(0,.64,top+.14,.30,span+.17);text('industry-quote-mark','Virgolette','“',.06,top+.08,.18,.15,200,{fontFamily:'Georgia',fill:p.accent});text('title','Testimonianza',p.title,.06,top+.23,.54,.26,66,{fontFamily:'Cormorant Garamond',fontStyle:'italic'});text('industry-author','Autore','[Autore autorizzato]',.06,top+.52,.53,.07,27);footer();break;
    case 'comparison':header();for(let i=0;i<2;i++){const cx=.06+i*.45;card(i,cx,y,.43,span);photo(i,cx+.02,y+.02,.39,span*.53);text('industry-card-text-'+i,'Confronto '+(i+1),i===0?'[Soluzione A]':'[Soluzione B]',cx+.035,y+span*.61,.36,span*.24,36);}footer();break;
    case 'dashboard':header();add('industry-window','rect',.06,y,.88,span,{fill:p.accent,radius:24*u,opacity:.35});photo(0,.08,y+.055,.84,span-.075);for(let i=0;i<3;i++)add('industry-dot-'+i,'ellipse',.085+i*.025,y+.017,.009,.009,{fill:p.ink});footer();break;
    case 'statistic':photo(0,.58,top+.12,.36,span+.12);text('industry-metric','Dato principale','[Dato verificato]',.06,top+.12,.48,.19,110,{fontFamily:'Bebas Neue',fill:p.accent});text('title','Titolo',p.title,.06,top+.36,.48,.20,66);text('industry-source','Fonte','[Fonte e periodo]',.06,top+.59,.48,.06,23);footer();break;
    case 'contact':photo(0,.06,top+.10,.88,span*.75);card(0,.06,top+.14+span*.75,.88,.21);text('title','Titolo',p.title,.09,top+.16+span*.75,.82,.13,68,{fontWeight:700});text('industry-contact','Contatti',b.email||'[Contatto o URL]',.09,top+.29+span*.75,.80,.06,26);footer();break;
  }
  for(const l of layers)if(l.type==='text'){let size=l.fontSize??28;while(size>18&&wrapText(l.text??'',l.width,size,l.fontFamily==='Georgia').length*size*(l.lineHeight??1.12)>l.height)size--;l.fontSize=size;}
  p.layers=[...layers,...(existing?.layers.filter(l=>l.role==='custom')??[])];
  if(p.typography)p=applyTypography(p,p.typography);
  return p;
}
export function applyTypography(p:Project,style:NonNullable<Project['typography']>):Project {const {width:w,height:h}=formats[p.format];return{...p,typography:style,layers:p.layers.map(l=>l.role!=='title'||l.locked?l:{...l,fontFamily:style==='impact'?'Bebas Neue':style==='editorial'?'Playfair Display':'DM Sans',fontWeight:style==='impact'?400:style==='centered'?700:500,textAlign:style==='centered'?'center':'left',...(style==='vertical'?{rotation:-90,x:w*.03,y:h*.38,width:w*.6,height:h*.12}:{rotation:0})})};}
export function blankProject(b:Brand,format:Format='portrait'):Project {const p=createProject(b,b.preferredStyle??'minimal','framed',format);return{...p,id:uid(),name:'Progetto da zero',image:'',title:'',description:'',price:'',layers:[],background:b.background,ink:b.ink,accent:b.accent};}
