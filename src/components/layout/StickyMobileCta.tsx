import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
export function StickyMobileCta(){
 const {pathname}=useLocation();const software=['/software','/features','/pricing'].includes(pathname);const growth=pathname==='/partners';const marketing=pathname==='/marketing';const websites=pathname==='/siti-web';
 return <div className="rf-mobile-cta" aria-label="Azioni rapide"><Link to={growth?'/partners#programmi':marketing?'/marketing#simula-investimento':websites?'/siti-web#prezzi-siti':software?'/demo':pathname==='/'?'/partners':'/#servizi'}>{growth?'I programmi':marketing?'Simula il tuo piano':websites?'Scegli il tuo sito':software?'Prova la demo':pathname==='/'?'Growth Hub':'Esplora i servizi'}<ArrowUpRight size={16}/></Link><Link to={growth?'/partners#candidatura':marketing?'/?service=marketing#contatti':websites?'/?service=sites#contatti':'/#contatti'}>{growth?'Candidati':'Parliamone'}<ArrowUpRight size={16}/></Link></div>;
}
