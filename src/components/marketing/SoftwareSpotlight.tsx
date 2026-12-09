import {Link} from 'react-router-dom';
import {Factory,PanelsTopLeft,UtensilsCrossed} from 'lucide-react';
import {translate as tr} from '@/i18n/core';
import './software-spotlight.css';
const products=[
 {name:'REBITES',label:'Per locali e ristorazione',description:'Menù digitale, ordini d’asporto e comande in cucina. Tutto collegato.',href:'/rebites',action:'Scopri REBITES',icon:UtensilsCrossed,tone:'orange'},
 {name:'RE: Showroom',label:'Per showroom e punti vendita',description:'Clienti, preventivi, prodotti e magazzino in un unico spazio.',href:'/software',action:'Scopri Showroom',icon:PanelsTopLeft,tone:'blue'},
 {name:'RE: Fabbriche',label:'Per chi produce',description:'Commesse, reparti e avanzamento della produzione sotto controllo.',href:'/fabbriche',action:'Scopri Fabbriche',icon:Factory,tone:'green'},
];
export function SoftwareSpotlight(){return <section className="rf-software-spotlight" id="i-nostri-software" aria-labelledby="rf-software-heading"><div className="rf-wrap"><header><p>{tr('I NOSTRI SOFTWARE')}</p><h2 id="rf-software-heading">{tr('Il software giusto, a portata di mano.')}</h2><span>{tr('Per il tuo locale, lo showroom o la produzione. Scegli da dove partire.')}</span></header><div className="rf-software-cards">{products.map(product=>{const content=<><span className="rf-software-icon"><product.icon size={29}/></span><span className="rf-software-label">{tr(product.label)}</span><h3>{product.name}</h3><p>{tr(product.description)}</p><span className="rf-software-action">{tr(product.action)}</span></>;return product.href==='/rebites'?<a className={'rf-software-card rf-software-card--'+product.tone} href="/rebites" key={product.href}>{content}</a>:<Link className={'rf-software-card rf-software-card--'+product.tone} to={product.href} key={product.href}>{content}</Link>;})}</div></div></section>;}
